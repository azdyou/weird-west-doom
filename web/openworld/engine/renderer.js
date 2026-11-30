// Hand-Rolled WebGL2 GLSL 300 es Renderer for THE WEIRD WEST Continuous Open World
// Inspired by daggerfall-js-source/src/render/renderer.js, worldClock.js, weather.js & frustum.js:
//   - Procedural Sky Dome + 24-hour Hermite Daylight Curve + Weather/Fog system
//   - Continuous Multi-Biome Terrain Shader with subtle retro grain & distance haze
//   - Nearest-Neighbor Retro Textured Architecture Shader (night-emissive warm windows)
//   - Animated Translucent River/Lake Water Shader
//   - Batched Y-Cylindrical Alpha-Cutout Billboard Sprite Pass
//   - Gribb/Hartmann Frustum Culling + Explicit GPU Buffer Disposal Telemetry

import {
  clamp, lerp, mat4Identity, mat4Perspective, mat4LookDir, mat4Multiply,
  mat4Translation, frustumPlanes, aabbOutside,
} from './math.js';

export const WEATHER_MODES = Object.freeze([
  { id: 'sunny',     name: 'Clear Frontier',  sunScale: 1.00, fogDensity: 0.0028, skyDim: 1.00, hazeCol: [0.85, 0.67, 0.49], wind: 0.15 },
  { id: 'overcast',  name: 'Highland Clouds', sunScale: 0.65, fogDensity: 0.0042, skyDim: 0.72, hazeCol: [0.64, 0.61, 0.57], wind: 0.35 },
  { id: 'duststorm', name: 'Red Dust Storm',  sunScale: 0.52, fogDensity: 0.0115, skyDim: 0.78, hazeCol: [0.76, 0.43, 0.25], wind: 0.92 },
  { id: 'rain',      name: 'Frontier Rain',   sunScale: 0.48, fogDensity: 0.0068, skyDim: 0.58, hazeCol: [0.42, 0.46, 0.50], wind: 0.65 },
  { id: 'eclipse',   name: 'Occult Eclipse',  sunScale: 0.30, fogDensity: 0.0085, skyDim: 0.40, hazeCol: [0.42, 0.16, 0.22], wind: 0.55 },
]);

// Daggerfall Unity SunlightRig LightCurve approximation (Dawn 6:00 -> Noon 12:00 -> Dusk 18:00)
export function evaluateDaylight(minuteOfDay) {
  const m = ((minuteOfDay % 1440) + 1440) % 1440;
  const hour = m / 60;
  const isNight = hour < 6 || hour >= 18;
  const isCityLightsOn = hour >= 17 || hour < 8;
  const t = clamp((m - 360) / 720, 0, 1);
  // Smooth arch peaking at noon (t=0.5), glowing dawn/dusk at t=0.08 / t=0.92
  const sunElev = Math.sin(t * Math.PI);
  const daylight = isNight ? 0.0 : clamp(Math.pow(sunElev, 0.65), 0, 1);
  const sunAngle = t * Math.PI;
  const sunDir = [Math.cos(sunAngle), Math.max(0.08, Math.sin(sunAngle)), -0.28];
  const inv = 1 / Math.hypot(sunDir[0], sunDir[1], sunDir[2]);
  sunDir[0] *= inv; sunDir[1] *= inv; sunDir[2] *= inv;
  // Golden warm tint near dawn/dusk, crisp pale sunlight at noon
  const warmth = isNight ? 0 : Math.pow(1 - sunElev, 1.8);
  const sunColor = [
    lerp(1.0, 1.0, warmth),
    lerp(0.95, 0.62, warmth),
    lerp(0.84, 0.34, warmth),
  ];
  return { hour, isNight, isCityLightsOn, t, daylight, sunDir, sunColor, warmth };
}

// ---- GLSL 300 ES Shaders ----
const SKY_VS = `#version 300 es
layout(location=0) in vec2 aQuad;
out vec2 vNdc;
void main() {
  vNdc = aQuad;
  gl_Position = vec4(aQuad, 0.999, 1.0);
}`;

const SKY_FS = `#version 300 es
precision highp float;
in vec2 vNdc;
uniform mat4 uInvVP;
uniform vec3 uZenith;
uniform vec3 uHorizon;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uNightFactor;
uniform float uTime;
out vec4 fragColor;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float ridge1D(float a) {
  float s = sin(a * 3.0) * 0.45 + sin(a * 7.0 + 1.3) * 0.28 + sin(a * 13.0 + 2.7) * 0.16 + sin(a * 23.0 + 0.6) * 0.11;
  return clamp(s * 0.5 + 0.5, 0.0, 1.0);
}

float mesaProfile(float a) {
  float w1 = sin(a * 4.0 + 0.9) * 0.5 + 0.5;
  float w2 = sin(a * 9.0 + 2.1) * 0.5 + 0.5;
  float spire = pow(max(0.0, sin(a * 14.0 + 0.4)), 6.0) * 0.48;
  // Flat-topped Monument Valley mesa step function!
  float plateau = smoothstep(0.46, 0.56, w1) * (0.45 + 0.35 * smoothstep(0.35, 0.65, w2));
  return clamp(max(plateau, spire), 0.0, 1.0);
}

void main() {
  vec4 farP = uInvVP * vec4(vNdc, 1.0, 1.0);
  vec3 dir = normalize(farP.xyz / farP.w);
  float h = clamp(dir.y, -0.15, 1.0);
  float grad = pow(clamp(h, 0.0, 1.0), 0.52);
  vec3 col = mix(uHorizon, uZenith, grad);

  // Warm Western desert horizon band
  float band = exp(-abs(h - 0.03) * 12.0);
  col += uSunColor * band * (0.28 * (1.0 - uNightFactor));

  // Sun disc & glow
  float sd = max(dot(dir, normalize(uSunDir)), 0.0);
  if (uNightFactor < 0.95) {
    col += uSunColor * pow(sd, 24.0) * 0.45 * (1.0 - uNightFactor);
    col += vec3(1.0, 0.96, 0.82) * smoothstep(0.9985, 0.9994, sd) * (1.0 - uNightFactor);
  }

  // Soft stylized frontier clouds
  if (dir.y > 0.04) {
    vec2 uv = dir.xz / (dir.y + 0.16) * 0.42 + vec2(uTime * 0.004, 0.0);
    float c1 = sin(uv.x * 3.1 + sin(uv.y * 2.3)) * 0.5 + 0.5;
    float c2 = sin(uv.y * 4.7 - cos(uv.x * 2.9)) * 0.5 + 0.5;
    float cloud = smoothstep(0.56, 0.86, c1 * c2) * smoothstep(0.04, 0.24, dir.y);
    vec3 cloudCol = mix(uHorizon * 1.12, uSunColor * 0.95, 0.35 * (1.0 - uNightFactor));
    col = mix(col, cloudCol, cloud * 0.34);
  }

  // Starfield at night
  if (uNightFactor > 0.15 && dir.y > 0.08) {
    vec2 sc = floor(dir.xz / (dir.y + 0.25) * 140.0);
    float st = hash2(sc);
    if (st > 0.994) {
      col += vec3(0.88, 0.92, 1.0) * uNightFactor * smoothstep(0.08, 0.3, dir.y) * 0.85;
    }
  }

  // ---- 3-LAYER LAYERED WESTERN HORIZON SILHOUETTES (Sierra Peaks + Redrock Mesas + Foothills!) ----
  float az = atan(dir.z, dir.x);
  float sunRim = pow(max(dot(normalize(vec3(dir.x, 0.0, dir.z)), normalize(vec3(uSunDir.x, 0.0, uSunDir.z))), 0.0), 3.0) * (1.0 - uNightFactor);

  // Layer 1 (Far): High Sierra mountain range silhouette (hazy blue-violet distance)
  float farH = 0.015 + ridge1D(az * 1.0 + 0.5) * 0.095 + pow(ridge1D(az * 2.0 + 1.8), 2.0) * 0.045;
  if (dir.y < farH) {
    vec3 farCol = mix(vec3(0.46, 0.42, 0.48), uHorizon, 0.52) * mix(1.0, 0.32, uNightFactor);
    farCol += uSunColor * sunRim * 0.14;
    float edge = smoothstep(farH, farH - 0.005, dir.y);
    col = mix(col, farCol, edge);
  }

  // Layer 2 (Mid): Iconic Monument Valley Flat-Topped Redrock Mesas & Buttes!
  float mesaH = 0.004 + mesaProfile(az + 0.35) * 0.072;
  if (dir.y < mesaH) {
    float strata = sin(dir.y * 260.0) * 0.03;
    vec3 midCol = mix(vec3(0.50, 0.31, 0.22) + strata, uHorizon, 0.36) * mix(1.0, 0.26, uNightFactor);
    midCol += uSunColor * sunRim * 0.12;
    float edge = smoothstep(mesaH, mesaH - 0.004, dir.y);
    col = mix(col, midCol, edge);
  }

  // Layer 3 (Near): Rolling Frontier Foothill Ridges grounding distant terrain haze
  float nearH = -0.005 + ridge1D(az * 1.7 + 3.1) * 0.036;
  if (dir.y < nearH) {
    vec3 nearCol = mix(vec3(0.42, 0.28, 0.18), uHorizon, 0.42) * mix(1.0, 0.24, uNightFactor);
    float edge = smoothstep(nearH, nearH - 0.004, dir.y);
    col = mix(col, nearCol, edge);
  }

  fragColor = vec4(col, 1.0);
}`;

const TERRAIN_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 aColor;
uniform mat4 uProjView;
uniform vec3 uOffset;
out vec3 vNormal;
out vec3 vColor;
out vec3 vScenePos;
out float vDist;
void main() {
  vec3 sp = aPos + uOffset;
  vScenePos = sp;
  vNormal = aNormal;
  vColor = aColor;
  vec4 clip = uProjView * vec4(sp, 1.0);
  vDist = clip.w;
  gl_Position = clip;
}`;

const TERRAIN_FS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vColor;
in vec3 vScenePos;
in float vDist;
uniform vec3 uWorldOrigin;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunScale;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform int uPointCount;
uniform vec4 uPointLights[12];
uniform vec3 uPointColors[12];
uniform sampler2D uTexDirt;
uniform sampler2D uTexGrass;
uniform sampler2D uTexRock;
uniform sampler2D uTexMud;
uniform sampler2D uTexBadlands;
out vec4 fragColor;

float hash2(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

void main() {
  vec3 n = normalize(vNormal);
  vec2 wpos = vScenePos.xz + uWorldOrigin.xz;
  float slopeMask = clamp(1.0 - n.y, 0.0, 1.0);
  float distFade = 1.0 - smoothstep(28.0, 135.0, vDist);

  // Crisp retro DOOM/Daggerfall multi-biome texture splatting (sampled with GL_NEAREST!)
  // World-space UV scale ~3.2m per 128px tile -> crisp ~2.5cm retro texels!
  vec2 uvGround = wpos * 0.3125;
  // Subtle low-frequency organic domain offset breaks obvious distant tiling without blurring pixels
  float macroVar = vnoise(wpos * 0.045);

  vec3 texDirt     = texture(uTexDirt, uvGround).rgb;
  vec3 texGrass    = texture(uTexGrass, uvGround * 1.08).rgb;
  vec3 texMud      = texture(uTexMud, uvGround * 0.96).rgb;
  vec3 texBadlands = texture(uTexBadlands, uvGround * 0.88).rgb;

  // Tri-planar cliff rock UVs so canyon & hillside slopes never stretch vertically!
  vec2 uvCliff = (abs(n.x) > abs(n.z))
    ? vec2(wpos.y * 0.28, vScenePos.y * 0.34)
    : vec2(wpos.x * 0.28, vScenePos.y * 0.34);
  vec3 texRock = texture(uTexRock, uvCliff).rgb;

  // Derive biome texture blend weights directly from vertex biome color & slope:
  //   Green dominance -> Prairie Grass / Pine Moss
  //   Warm red/ochre -> Badlands cracked clay / Desert dirt
  //   Dark cool/low -> Swamp mud / Bayou floor
  //   Steep slope -> Cracked Canyon Mesa Rock
  float greenScore = clamp((vColor.g - max(vColor.r, vColor.b) * 0.90) * 5.2, 0.0, 1.0);
  float redScore   = clamp((vColor.r - vColor.b) * 2.6 - greenScore * 0.8, 0.0, 1.0);
  float darkScore  = clamp((0.36 - (vColor.r + vColor.g + vColor.b) * 0.333) * 3.8, 0.0, 1.0);
  float cliffWeight = smoothstep(0.11, 0.34, slopeMask);

  // Compose ground surface texture from authentic DBP30 + Fistful flats
  vec3 flatTex = mix(texDirt, texBadlands, clamp(redScore * 0.62 + macroVar * 0.22, 0.0, 0.85));
  flatTex = mix(flatTex, texGrass, greenScore);
  flatTex = mix(flatTex, texMud, darkScore * (1.0 - greenScore * 0.5));
  vec3 surfaceTex = mix(flatTex, texRock, cliffWeight);

  // Extract crisp pixel-art luminance/detail contrast from the authentic mod texture
  // and harmonize with the biome vertex tint so every region retains rich palette identity!
  float texLuma = dot(surfaceTex, vec3(0.299, 0.587, 0.114));
  vec3 detailTex = surfaceTex * (0.86 + 0.24 * macroVar);
  // Preserve authentic mod texture color at 62% weight + biome vertex tint modulation at 38%
  vec3 harmonized = mix(
    vColor * clamp(texLuma * 1.85, 0.45, 1.55),
    detailTex * mix(vec3(1.0), clamp(vColor * 1.75, 0.45, 1.35), 0.52),
    0.58 + 0.18 * distFade
  );
  vec3 base = clamp(harmonized, 0.04, 1.0);

  float ndl = max(dot(n, normalize(uSunDir)), 0.0);
  float slopeAO = 1.0 - slopeMask * 0.16;
  vec3 amb = mix(uAmbientGround, uAmbientSky, clamp(n.y * 0.5 + 0.5, 0.0, 1.0)) * slopeAO;
  vec3 lit = base * (amb + uSunColor * (ndl * uSunScale));

  // Warm frontier point lights (campfires, porch lanterns, mine portals)
  for (int i = 0; i < 12; i++) {
    if (i >= uPointCount) break;
    vec3 d = uPointLights[i].xyz - vScenePos;
    float dist = length(d);
    float r = uPointLights[i].w;
    if (dist < r) {
      float att = pow(1.0 - dist / r, 1.7);
      float pndl = max(dot(n, d / max(dist, 0.01)), 0.25);
      lit += base * uPointColors[i] * (att * pndl * 1.15);
    }
  }

  float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
  vec3 finalCol = mix(lit, uFogColor, clamp(fog, 0.0, 1.0));
  fragColor = vec4(finalCol, 1.0);
}`;

const BLDG_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;
layout(location=3) in float aEmissive;
uniform mat4 uProjView;
uniform vec3 uOffset;
out vec3 vNormal;
out vec2 vUV;
out float vEmissive;
out vec3 vScenePos;
out float vDist;
void main() {
  vec3 sp = aPos + uOffset;
  vScenePos = sp;
  vNormal = aNormal;
  vUV = aUV;
  vEmissive = aEmissive;
  vec4 clip = uProjView * vec4(sp, 1.0);
  vDist = clip.w;
  gl_Position = clip;
}`;

const BLDG_FS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec2 vUV;
in float vEmissive;
in vec3 vScenePos;
in float vDist;
uniform sampler2D uTex;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform float uSunScale;
uniform vec3 uAmbientSky;
uniform vec3 uAmbientGround;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform float uNightGlow;
uniform int uPointCount;
uniform vec4 uPointLights[12];
uniform vec3 uPointColors[12];
uniform vec4 uGhostTint;
out vec4 fragColor;

void main() {
  vec4 texel = texture(uTex, vUV);
  if (texel.a < 0.2) discard;
  vec3 n = normalize(vNormal);
  float ndl = max(dot(n, normalize(uSunDir)), 0.0);
  vec3 amb = mix(uAmbientGround, uAmbientSky, clamp(n.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 lit = texel.rgb * (amb + uSunColor * (ndl * uSunScale));

  for (int i = 0; i < 12; i++) {
    if (i >= uPointCount) break;
    vec3 d = uPointLights[i].xyz - vScenePos;
    float dist = length(d);
    float r = uPointLights[i].w;
    if (dist < r) {
      float att = pow(1.0 - dist / r, 1.6);
      lit += texel.rgb * uPointColors[i] * (att * 1.1);
    }
  }

  // Physically grounded warm self-illumination (preserves real texture detail — ZERO cyan/blue glitch boxes!)
  if (vEmissive > 0.02) {
    if (vEmissive <= 0.30) {
      // Crisp lit storefront sign / trim preserving full original artwork
      lit += texel.rgb * (vEmissive * 0.85);
    } else if (vEmissive <= 0.78) {
      // Warm amber saloon windows, furnace hearths & lantern doors
      float wGlow = clamp(vEmissive, 0.25, 0.78) * (0.45 + 0.55 * uNightGlow);
      lit += mix(texel.rgb, vec3(1.0, 0.74, 0.30), 0.42) * wGlow;
    } else {
      // Subtle supernatural / occult ember shimmer on shrine/rift stone
      lit += texel.rgb * 0.55 + vec3(0.30, 0.14, 0.38) * 0.32;
    }
  }

  float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
  vec3 finalRgb = mix(lit, uFogColor, clamp(fog, 0.0, 1.0));
  if (uGhostTint.a < 0.99) {
    finalRgb = mix(finalRgb, uGhostTint.rgb, 0.65);
  }
  fragColor = vec4(finalRgb, uGhostTint.a);
}`;

const WATER_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec2 aUV;
uniform mat4 uProjView;
uniform vec3 uOffset;
out vec2 vUV;
out vec3 vScenePos;
out float vDist;
void main() {
  vec3 sp = aPos + uOffset;
  vScenePos = sp;
  vUV = aUV;
  vec4 clip = uProjView * vec4(sp, 1.0);
  vDist = clip.w;
  gl_Position = clip;
}`;

const WATER_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vScenePos;
in float vDist;
uniform float uTime;
uniform vec3 uHorizon;
uniform vec3 uFogColor;
uniform float uFogDensity;
out vec4 fragColor;

void main() {
  float w1 = sin(vUV.x * 12.0 + uTime * 2.1) * cos(vUV.y * 10.0 - uTime * 1.6);
  float w2 = sin((vUV.x + vUV.y) * 18.0 - uTime * 2.8);
  float rip = (w1 + w2) * 0.5;
  vec3 deep = vec3(0.11, 0.25, 0.28);
  vec3 surf = mix(deep, uHorizon * 0.82, 0.42 + rip * 0.12);
  surf += vec3(0.20, 0.22, 0.18) * smoothstep(0.55, 0.95, rip);
  float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
  fragColor = vec4(mix(surf, uFogColor, clamp(fog, 0.0, 1.0)), 0.82);
}`;

const SPRITE_VS = `#version 300 es
layout(location=0) in vec3 aCenter;
layout(location=1) in vec2 aCorner; // (-0.5..0.5, 0..1)
layout(location=2) in vec2 aSize;   // (w, h)
layout(location=3) in vec2 aUV;
layout(location=4) in vec3 aTint;
uniform mat4 uProjView;
uniform vec3 uCamRight;
out vec2 vUV;
out vec3 vTint;
out float vDist;
void main() {
  vec3 pos = aCenter + uCamRight * (aCorner.x * aSize.x) + vec3(0.0, aCorner.y * aSize.y, 0.0);
  vUV = aUV;
  vTint = aTint;
  vec4 clip = uProjView * vec4(pos, 1.0);
  vDist = clip.w;
  gl_Position = clip;
}`;

const SPRITE_FS = `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vTint;
in float vDist;
uniform sampler2D uTex;
uniform vec3 uFogColor;
uniform float uFogDensity;
uniform int uAlphaMode; // 0 = crisp cutout, 1 = soft alpha blend, 2 = additive FX glow
out vec4 fragColor;
void main() {
  vec4 t = texture(uTex, vUV);
  if (uAlphaMode == 0) {
    if (t.a < 0.35) discard;
    vec3 col = t.rgb * vTint;
    float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
    fragColor = vec4(mix(col, uFogColor, clamp(fog, 0.0, 1.0)), 1.0);
  } else if (uAlphaMode == 1) {
    if (t.a < 0.04) discard;
    // Soft radial feather + wispy gunsmoke/dust translucency (never opaque dark box!)
    float rad = length(vUV - vec2(0.5));
    float feather = smoothstep(0.50, 0.16, rad);
    float fade = clamp(max(vTint.r, max(vTint.g, vTint.b)), 0.0, 1.0);
    float softA = t.a * feather * fade * 0.44;
    if (softA < 0.02) discard;
    vec3 col = mix(t.rgb, vec3(0.86, 0.80, 0.72), 0.35) * (0.7 + 0.3 * vTint);
    float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
    fragColor = vec4(mix(col, uFogColor, clamp(fog, 0.0, 1.0)), softA);
  } else {
    // Additive fiery explosion / plasma / blitz glow — zero dark fringes or boxes!
    float a = t.a * max(t.r, max(t.g, t.b));
    if (a < 0.03) discard;
    float fog = 1.0 - exp(-pow(vDist * uFogDensity, 1.55));
    vec3 col = t.rgb * vTint * (1.0 - clamp(fog * 0.7, 0.0, 0.85));
    fragColor = vec4(col * t.a, t.a);
  }
}`;

const DEBUG_LINE_VS = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aColor;
uniform mat4 uProjView;
out vec3 vColor;
void main() {
  vColor = aColor;
  gl_Position = uProjView * vec4(aPos, 1.0);
}`;

const DEBUG_LINE_FS = `#version 300 es
precision highp float;
in vec3 vColor;
uniform float uAlpha;
out vec4 fragColor;
void main() {
  fragColor = vec4(vColor, uAlpha);
}`;

const SOFT_FX_KEYS = new Set([
  'fx_expl_1', 'fx_expl_2', 'fx_flame', 'smoke_puff',
  'di_expl_burst', 'di_blitz_fx', 'di_nightmare_orb', 'di_imp_fireball', 'di_infinity_sigil',
]);
const ADDITIVE_FX_KEYS = new Set([
  'fx_expl_1', 'fx_expl_2', 'fx_flame', 'di_expl_burst', 'di_blitz_fx', 'di_nightmare_orb', 'di_imp_fireball',
]);

export class FrontierRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL2 context unavailable.');
    this.gl = gl;

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    this.progSky     = this._link(SKY_VS, SKY_FS);
    this.progTerrain = this._link(TERRAIN_VS, TERRAIN_FS);
    this.progBldg    = this._link(BLDG_VS, BLDG_FS);
    this.progWater   = this._link(WATER_VS, WATER_FS);
    this.progSprite  = this._link(SPRITE_VS, SPRITE_FS);
    this.progDebugLines = this._link(DEBUG_LINE_VS, DEBUG_LINE_FS);
    this.shaderCompiled = true;

    // Full-screen sky quad
    this.skyVao = gl.createVertexArray();
    gl.bindVertexArray(this.skyVao);
    this.skyVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.skyVbo);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    // Dynamic 3D World QA Debug Line VAO/VBO (zero overhead unless World QA Mode is active!)
    this.maxDebugLineVerts = 65536;
    this.debugLineVao = gl.createVertexArray();
    gl.bindVertexArray(this.debugLineVao);
    this.debugLineVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.debugLineVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.maxDebugLineVerts * 6 * 4, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    gl.bindVertexArray(null);

    // Reusable dynamic billboard vertex & index buffers (zero per-frame GL buffer creation!)
    this.maxBatchSprites = 512;
    this.spriteVertBuf = new Float32Array(this.maxBatchSprites * 4 * 12); // 12 floats/vert
    const sIdx = new Uint16Array(this.maxBatchSprites * 6);
    for (let i = 0; i < this.maxBatchSprites; i++) {
      const b = i * 4, o = i * 6;
      sIdx[o] = b; sIdx[o+1] = b+1; sIdx[o+2] = b+2;
      sIdx[o+3] = b; sIdx[o+4] = b+2; sIdx[o+5] = b+3;
    }
    this.spriteVao = gl.createVertexArray();
    gl.bindVertexArray(this.spriteVao);
    this.spriteVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteVbo);
    gl.bufferData(gl.ARRAY_BUFFER, this.spriteVertBuf.byteLength, gl.DYNAMIC_DRAW);
    const sStride = 12 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, sStride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, sStride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, sStride, 20);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, sStride, 28);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, sStride, 36);
    this.spriteIbo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.spriteIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sIdx, gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    // Texture cache (loaded once globally from web/openworld/assets/)
    this.textures = new Map();
    this.textureMeta = new Map();
    this.missingAssets = new Set();
    this.failedAssetLoads = [];
    this.fallbackTex = this._makeSolidTex(138, 112, 84, 255);

    // Pre-allocated matrices & frustum arrays (zero GC churn per frame!)
    this.proj = new Float32Array(16);
    this.view = new Float32Array(16);
    this.projView = new Float32Array(16);
    this.invVP = new Float32Array(16);
    this.planes = new Float32Array(24);
    this.pointPosBuf = new Float32Array(12 * 4);
    this.pointColBuf = new Float32Array(12 * 3);

    // Telemetry counters
    this.lastWeaponLight = [1.0, 0.96, 0.90];
    this.stats = {
      activeGpuMeshes: 0,
      createdMeshes: 0,
      disposedMeshes: 0,
      drawCalls: 0,
      triangles: 0,
      vertices: 0,
      culledChunks: 0,
      drawnChunks: 0,
      drawnSprites: 0,
      debugLineVerts: 0,
    };
  }

  _compile(type, src) {
    const gl = this.gl;
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      throw new Error(`Shader compile failed: ${gl.getShaderInfoLog(sh)}`);
    }
    return sh;
  }

  _link(vsSrc, fsSrc) {
    const gl = this.gl;
    const p = gl.createProgram();
    const vs = this._compile(gl.VERTEX_SHADER, vsSrc);
    const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      throw new Error(`Program link failed: ${gl.getProgramInfoLog(p)}`);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return p;
  }

  _makeSolidTex(r, g, b, a) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([r, g, b, a]));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    return t;
  }

  _resolveTex(key) {
    const t = this.textures.get(key);
    if (t) return t;
    if (key) this.missingAssets.add(key);
    return this.fallbackTex;
  }

  async loadAssets(basePath = '/openworld/assets') {
    const texKeys = [
      'wood_wall', 'saloon_wall', 'saloon_bar', 'chapel_wall', 'dark_timber',
      'adobe_wall', 'bank_stone', 'roof_shingle', 'door_wood', 'mesa_rock',
      'cave_rock', 'cobble', 'planks', 'rail_ties', 'rift_stone', 'fence',
      'fist_saloon', 'fist_bank', 'fist_bankwin', 'fist_general', 'fist_gunsmith',
      'fist_hotel', 'fist_jail', 'fist_jailbars', 'fist_wanted', 'fist_planks',
      'fist_corral', 'fist_bottles', 'fist_woodwin', 'fist_adobe', 'fist_door', 'fist_track',
      'dbp_hotel', 'dbp_jail', 'dbp_corral', 'dbp_saloon_pic', 'dbp_gun_rack', 'dbp_bank_safe',
      'surv_craft', 'surv_furnace', 'surv_woodbox', 'surv_stonebox', 'surv_bed',
      'bark_pine', 'bark_oak', 'bark_dead', 'stump_top',
      'di_hell_wall', 'di_hell_trim', 'di_tech_wall', 'di_stone_wall', 'di_brick_wall',
      'di_cursed_wall', 'di_cursed_floor', 'di_door', 'di_door_locked', 'di_door_exit',
      'di_switch_off', 'di_switch_on', 'di_exit_switch_off', 'di_exit_switch_on',
      'di_flat_marble', 'di_flat_metal', 'di_flat_stone', 'di_flat_ceil', 'di_flat_tech',
      'di_trap_plate_expl', 'di_trap_plate_poison', 'di_trap_plate_slow', 'di_trap_plate_spikes',
      'desert_dirt', 'prairie_grass', 'pine_moss', 'swamp_mud', 'badlands_rock',
      'dfu_dungeon_stone', 'saloon_carpet', 'saloon_floor',
      'dbp30_vault_safe', 'dbp30_wanted_wall', 'dbp30_gun_rack', 'dbp30_ammo_cab',
      'dbp30_ok_corral', 'dbp30_dentist_sign', 'ashes_warn_sign', 'bloom_occult_arch',
    ];
    let sprKeys = [
      'tree_pine', 'tree_dead', 'tree_gnarled', 'tree_swamp', 'tree_scrub', 'tree_young', 'bush',
      'rock_prop', 'ore_iron', 'ore_silver', 'ore_coal', 'crate', 'campfire', 'campfire_f2',
      'lantern', 'workbench', 'furnace', 'bedroll', 'cactus', 'gravestone',
      'shrine_altar', 'tree_stump', 'timber_log', 'sapling_1', 'sapling_2', 'sapling_3',
    ];
    try {
      const mRes = await fetch(`${basePath}/spr/spr_manifest.json`);
      if (mRes.ok) {
        const man = await mRes.json();
        const extra = Object.keys(man.sprites || {});
        sprKeys = [...new Set([...sprKeys, ...extra])];
      }
    } catch (_) {}

    const loadOne = (key, url, repeat) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const gl = this.gl;
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
        this.textures.set(key, t);
        this.textureMeta.set(key, { w: img.naturalWidth || img.width, h: img.naturalHeight || img.height, repeat: !!repeat });
        resolve(true);
      };
      img.onerror = () => { this.failedAssetLoads.push(url); resolve(false); };
      img.src = url;
    });

    const jobs = [
      ...texKeys.map((k) => loadOne(k, `${basePath}/tex/${k}.png`, true)),
      ...sprKeys.map((k) => loadOne(k, `${basePath}/spr/${k}.png`, false)),
    ];
    await Promise.all(jobs);
    // Register safe texture aliases for dungeon natural_cave floor/water if referenced
    if (!this.textures.has('desert_dirt') && this.textures.has('mesa_rock')) this.textures.set('desert_dirt', this.textures.get('mesa_rock'));
    if (!this.textures.has('swamp_mud') && this.textures.has('cave_rock')) this.textures.set('swamp_mud', this.textures.get('cave_rock'));
    return this.textures.size;
  }

  // ---- GPU Mesh Lifecycle (Explicit Create & Dispose -> Zero VRAM Leaks!) ----
  createTerrainMesh(verts, indices) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 24);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.stats.activeGpuMeshes++;
    this.stats.createdMeshes++;
    return { vao, vbo, ibo, count: indices.length };
  }

  createBuildingMesh(verts, indices, texKey) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const stride = 9 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, stride, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, stride, 24);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, stride, 32);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.stats.activeGpuMeshes++;
    this.stats.createdMeshes++;
    return { vao, vbo, ibo, count: indices.length, texKey };
  }

  createWaterMesh(verts, indices) {
    const gl = this.gl;
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);
    const stride = 5 * 4;
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, stride, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, stride, 12);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.stats.activeGpuMeshes++;
    this.stats.createdMeshes++;
    return { vao, vbo, ibo, count: indices.length };
  }

  disposeMesh(mesh) {
    if (!mesh) return;
    const gl = this.gl;
    if (mesh.vbo) gl.deleteBuffer(mesh.vbo);
    if (mesh.ibo) gl.deleteBuffer(mesh.ibo);
    if (mesh.vao) gl.deleteVertexArray(mesh.vao);
    mesh.vbo = mesh.ibo = mesh.vao = null;
    this.stats.activeGpuMeshes = Math.max(0, this.stats.activeGpuMeshes - 1);
    this.stats.disposedMeshes++;
  }

  // Invert 4x4 matrix for sky ray reconstruction
  _invert4(out, m) {
    const a00=m[0],a01=m[1],a02=m[2],a03=m[3],a10=m[4],a11=m[5],a12=m[6],a13=m[7],
          a20=m[8],a21=m[9],a22=m[10],a23=m[11],a30=m[12],a31=m[13],a32=m[14],a33=m[15];
    const b00=a00*a11-a01*a10,b01=a00*a12-a02*a10,b02=a00*a13-a03*a10,b03=a01*a12-a02*a11,
          b04=a01*a13-a03*a11,b05=a02*a13-a03*a12,b06=a20*a31-a21*a30,b07=a20*a32-a22*a30,
          b08=a20*a33-a23*a30,b09=a21*a32-a22*a31,b10=a21*a33-a23*a31,b11=a22*a33-a23*a32;
    let det = b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06;
    if (Math.abs(det) < 1e-8) return mat4Identity(out);
    det = 1 / det;
    out[0]=(a11*b11-a12*b10+a13*b09)*det; out[1]=(a02*b10-a01*b11-a03*b09)*det;
    out[2]=(a31*b05-a32*b04+a33*b03)*det; out[3]=(a22*b04-a21*b05-a23*b03)*det;
    out[4]=(a12*b08-a10*b11-a13*b07)*det; out[5]=(a00*b11-a02*b08+a03*b07)*det;
    out[6]=(a32*b02-a30*b05-a33*b01)*det; out[7]=(a20*b05-a22*b02+a23*b01)*det;
    out[8]=(a10*b10-a11*b08+a13*b06)*det; out[9]=(a01*b08-a00*b10-a03*b06)*det;
    out[10]=(a30*b04-a31*b02+a33*b00)*det; out[11]=(a21*b02-a20*b04-a23*b00)*det;
    out[12]=(a11*b07-a10*b09-a12*b06)*det; out[13]=(a00*b09-a01*b07+a02*b06)*det;
    out[14]=(a31*b01-a30*b03-a32*b00)*det; out[15]=(a20*b03-a21*b01+a22*b00)*det;
    return out;
  }

  // ---- MAIN 3D FRAME RENDER ----
  renderFrame(scene) {
    const gl = this.gl;
    const {
      camPos, yaw, pitch, timeSec, minuteOfDay, weather, pressureTier,
      inDungeon, dungeonMeshes, dungeonLights, dungeonSprites, dungeonFogTint,
      streamer, enemies, corpses, worldToScene,
    } = scene;

    if (this.canvas.width !== this.canvas.clientWidth || this.canvas.height !== this.canvas.clientHeight) {
      this.canvas.width = Math.max(320, this.canvas.clientWidth);
      this.canvas.height = Math.max(200, this.canvas.clientHeight);
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);

    const aspect = this.canvas.width / Math.max(1, this.canvas.height);
    const fovDeg = clamp(scene.fovDeg || 66, 48, 84);
    mat4Perspective(this.proj, fovDeg * Math.PI / 180, aspect, 0.25, inDungeon ? 120 : 340);
    // Guard against SwiftShader/WebGL clip.w === 0.0 perspective-interpolation degeneracy
    // when standing on an exact 4m terrain grid vertex with exact pitch === 0.000
    const safePitch = Math.abs(pitch) < 0.00075 ? (pitch >= 0 ? 0.00075 : -0.00075) : pitch;
    mat4LookDir(this.view, camPos[0], camPos[1], camPos[2], yaw, safePitch);
    mat4Multiply(this.projView, this.proj, this.view);
    frustumPlanes(this.projView, this.planes);

    // Compute Sky & Lighting Atmosphere (Daggerfall WorldClock + WeatherManager + Supernatural Pressure!)
    const day = evaluateDaylight(minuteOfDay);
    const nightFactor = day.isNight ? 1.0 : 1.0 - clamp(day.daylight * 1.4, 0, 1);
    const pTint = pressureTier ? pressureTier.fogTint : [0, 0, 0];

    let zenith, horizon, fogColor, fogDensity, sunScale, ambSky, ambGround;
    if (inDungeon) {
      zenith = [0.04, 0.03, 0.04];
      horizon = [0.06, 0.04, 0.05];
      fogColor = [
        clamp(0.06 + (dungeonFogTint?.[0] || 0) * 0.5, 0, 1),
        clamp(0.04 + (dungeonFogTint?.[1] || 0) * 0.5, 0, 1),
        clamp(0.05 + (dungeonFogTint?.[2] || 0) * 0.5, 0, 1),
      ];
      fogDensity = 0.032;
      sunScale = 0.12;
      ambSky = [0.22, 0.20, 0.24];
      ambGround = [0.12, 0.10, 0.11];
    } else {
      const zDay = [0.23 * weather.skyDim, 0.44 * weather.skyDim, 0.69 * weather.skyDim];
      const hDay = [
        lerp(weather.hazeCol[0], 0.98, day.warmth * 0.55),
        lerp(weather.hazeCol[1], 0.52, day.warmth * 0.55),
        lerp(weather.hazeCol[2], 0.28, day.warmth * 0.55),
      ];
      const zNight = [0.04, 0.05, 0.11];
      const hNight = [0.11, 0.10, 0.16];
      zenith = [
        clamp(lerp(zDay[0], zNight[0], nightFactor) + pTint[0] * 0.5, 0, 1),
        clamp(lerp(zDay[1], zNight[1], nightFactor) + pTint[1] * 0.3, 0, 1),
        clamp(lerp(zDay[2], zNight[2], nightFactor) + pTint[2] * 0.4, 0, 1),
      ];
      horizon = [
        clamp(lerp(hDay[0], hNight[0], nightFactor) + pTint[0], 0, 1),
        clamp(lerp(hDay[1], hNight[1], nightFactor) + pTint[1], 0, 1),
        clamp(lerp(hDay[2], hNight[2], nightFactor) + pTint[2], 0, 1),
      ];
      fogColor = horizon;
      fogDensity = weather.fogDensity + (pressureTier ? pressureTier.tier * 0.0008 : 0);
      sunScale = day.daylight * weather.sunScale * 0.92;
      ambSky = [
        lerp(0.56, 0.19, nightFactor) * weather.skyDim + pTint[0] * 0.2,
        lerp(0.52, 0.20, nightFactor) * weather.skyDim + pTint[1] * 0.15,
        lerp(0.48, 0.28, nightFactor) * weather.skyDim + pTint[2] * 0.2,
      ];
      ambGround = [
        lerp(0.34, 0.12, nightFactor),
        lerp(0.28, 0.11, nightFactor),
        lerp(0.22, 0.14, nightFactor),
      ];
    }

    // Compute live environmental light tint for first-person weapon viewmodel grounding!
    this.lastWeaponLight = [
      clamp(ambSky[0] * 0.72 + day.sunColor[0] * sunScale * 0.65, 0.36, 1.12),
      clamp(ambSky[1] * 0.72 + day.sunColor[1] * sunScale * 0.62, 0.32, 1.06),
      clamp(ambSky[2] * 0.72 + day.sunColor[2] * sunScale * 0.58, 0.30, 1.02),
    ];

    gl.clearColor(fogColor[0], fogColor[1], fogColor[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    this.stats.drawCalls = 0;
    this.stats.triangles = 0;
    this.stats.vertices = 0;
    this.stats.culledChunks = 0;
    this.stats.drawnChunks = 0;
    this.stats.drawnSprites = 0;
    this.stats.debugLineVerts = 0;

    // 1. Procedural Sky Dome (exterior only)
    if (!inDungeon) {
      // Rotation-only view matrix for infinite sky
      const rotView = new Float32Array(this.view);
      rotView[12] = rotView[13] = rotView[14] = 0;
      const rotPV = mat4Multiply(new Float32Array(16), this.proj, rotView);
      this._invert4(this.invVP, rotPV);

      gl.depthMask(false);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(this.progSky);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progSky, 'uInvVP'), false, this.invVP);
      gl.uniform3fv(gl.getUniformLocation(this.progSky, 'uZenith'), zenith);
      gl.uniform3fv(gl.getUniformLocation(this.progSky, 'uHorizon'), horizon);
      gl.uniform3fv(gl.getUniformLocation(this.progSky, 'uSunDir'), day.sunDir);
      gl.uniform3fv(gl.getUniformLocation(this.progSky, 'uSunColor'), day.sunColor);
      gl.uniform1f(gl.getUniformLocation(this.progSky, 'uNightFactor'), nightFactor);
      gl.uniform1f(gl.getUniformLocation(this.progSky, 'uTime'), timeSec);
      gl.bindVertexArray(this.skyVao);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      this.stats.drawCalls++;
      gl.enable(gl.CULL_FACE);
      gl.depthMask(true);
    }

    // Gather closest <= 12 warm point lights in scene space (campfires, porch lanterns, mine lamps)
    const activeLights = [];
    const flicker = 0.92 + Math.sin(timeSec * 11.5) * 0.08;
    if (inDungeon && dungeonLights) {
      for (const l of dungeonLights) {
        const d2 = (l.wx - camPos[0]) ** 2 + (l.wz - camPos[2]) ** 2;
        activeLights.push({ sx: l.wx, sy: l.wy, sz: l.wz, range: l.range, color: l.color, d2 });
      }
    } else if (streamer) {
      for (const ch of streamer.chunks.values()) {
        for (const l of ch.lights) {
          const sp = worldToScene(l.wx, l.wz);
          const d2 = (sp.x - camPos[0]) ** 2 + (sp.z - camPos[2]) ** 2;
          if (d2 < 95 * 95) activeLights.push({ sx: sp.x, sy: l.wy, sz: sp.z, range: l.range, color: l.color, d2 });
        }
      }
    }
    activeLights.sort((a, b) => a.d2 - b.d2);
    const pCount = Math.min(12, activeLights.length);
    for (let i = 0; i < pCount; i++) {
      const l = activeLights[i];
      this.pointPosBuf[i * 4] = l.sx;
      this.pointPosBuf[i * 4 + 1] = l.sy;
      this.pointPosBuf[i * 4 + 2] = l.sz;
      this.pointPosBuf[i * 4 + 3] = l.range;
      this.pointColBuf[i * 3] = l.color[0] * flicker;
      this.pointColBuf[i * 3 + 1] = l.color[1] * flicker;
      this.pointColBuf[i * 3 + 2] = l.color[2] * flicker;
    }

    const spriteBuckets = new Map(); // texKey -> array of sprite descriptors
    const pushSprite = (tex, sx, sy, sz, w, h, tint, tilt = 0, flipX = false) => {
      let arr = spriteBuckets.get(tex);
      if (!arr) { arr = []; spriteBuckets.set(tex, arr); }
      arr.push({ sx, sy, sz, w, h, tint, tilt, flipX });
    };

    const nightGlow = day.isCityLightsOn ? 1.0 : 0.15;

    if (inDungeon) {
      // ---- DUNGEON / MINE RENDER PASS ----
      this._bindBuildingUniforms(day, sunScale, ambSky, ambGround, fogColor, fogDensity, nightGlow, pCount);
      const uOff = gl.getUniformLocation(this.progBldg, 'uOffset');
      gl.uniform3f(uOff, 0, 0, 0);
      for (const m of dungeonMeshes) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this._resolveTex(m.texKey));
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
        this.stats.drawCalls++;
        this.stats.triangles += Math.floor(m.count / 3);
        this.stats.vertices += m.count;
      }
      // DOOM Infinite Dynamic Moving Floor / Parkour Platform Meshes!
      for (const dm of (scene.dungeonDynamicMeshes || [])) {
        gl.uniform3f(uOff, dm.ox || 0, dm.oy || 0, dm.oz || 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this._resolveTex(dm.texKey));
        gl.bindVertexArray(dm.vao);
        gl.drawElements(gl.TRIANGLES, dm.count, gl.UNSIGNED_SHORT, 0);
        this.stats.drawCalls++;
        this.stats.triangles += Math.floor(dm.count / 3);
        this.stats.vertices += dm.count;
      }
      gl.uniform3f(uOff, 0, 0, 0);
      if (dungeonSprites) {
        for (const sp of dungeonSprites) {
          const tint = sp.tint
            ? (sp.emissive ? sp.tint : [sp.tint[0] * 0.80, sp.tint[1] * 0.76, sp.tint[2] * 0.72])
            : (sp.emissive ? [1.2, 1.15, 1.0] : [0.78, 0.72, 0.68]);
          pushSprite(sp.tex, sp.wx, sp.wy, sp.wz, sp.w, sp.h, tint);
        }
      }
    } else if (streamer) {
      // ---- EXTERIOR STREAMED CHUNKS RENDER PASS (WITH GRIBB/HARTMANN FRUSTUM CULLING!) ----
      const visibleChunks = [];
      const offsetTmp = [0, 0, 0];
      for (const ch of streamer.chunks.values()) {
        streamer.streaming.chunkTranslation(ch.cx, ch.cz, offsetTmp);
        if (aabbOutside(this.planes, ch.aabb, offsetTmp[0], offsetTmp[1], offsetTmp[2])) {
          this.stats.culledChunks++;
          continue;
        }
        visibleChunks.push({ ch, ox: offsetTmp[0], oy: offsetTmp[1], oz: offsetTmp[2] });
      }
      this.stats.drawnChunks = visibleChunks.length;

      // 2a. Terrain Pass
      const tp = this.progTerrain;
      gl.useProgram(tp);
      gl.uniformMatrix4fv(gl.getUniformLocation(tp, 'uProjView'), false, this.projView);
      const worldOriginX = streamer.streaming.originChunk.x * 64 - streamer.streaming.compensation[0];
      const worldOriginZ = streamer.streaming.originChunk.z * 64 - streamer.streaming.compensation[2];
      gl.uniform3f(gl.getUniformLocation(tp, 'uWorldOrigin'), worldOriginX, 0, worldOriginZ);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uSunDir'), day.sunDir);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uSunColor'), day.sunColor);
      gl.uniform1f(gl.getUniformLocation(tp, 'uSunScale'), sunScale);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uAmbientSky'), ambSky);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uAmbientGround'), ambGround);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uFogColor'), fogColor);
      gl.uniform1f(gl.getUniformLocation(tp, 'uFogDensity'), fogDensity);
      gl.uniform1i(gl.getUniformLocation(tp, 'uPointCount'), pCount);
      gl.uniform4fv(gl.getUniformLocation(tp, 'uPointLights'), this.pointPosBuf);
      gl.uniform3fv(gl.getUniformLocation(tp, 'uPointColors'), this.pointColBuf);
      // Bind authentic crisp retro ground biome textures (DBP30 + Fistful flats)
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this._resolveTex('desert_dirt'));
      gl.uniform1i(gl.getUniformLocation(tp, 'uTexDirt'), 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this._resolveTex('prairie_grass'));
      gl.uniform1i(gl.getUniformLocation(tp, 'uTexGrass'), 1);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this._resolveTex('mesa_rock'));
      gl.uniform1i(gl.getUniformLocation(tp, 'uTexRock'), 2);
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, this._resolveTex('swamp_mud'));
      gl.uniform1i(gl.getUniformLocation(tp, 'uTexMud'), 3);
      gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, this._resolveTex('badlands_rock'));
      gl.uniform1i(gl.getUniformLocation(tp, 'uTexBadlands'), 4);
      gl.activeTexture(gl.TEXTURE0);
      const tOffLoc = gl.getUniformLocation(tp, 'uOffset');

      for (const v of visibleChunks) {
        if (!v.ch.terrainMesh) continue;
        gl.uniform3f(tOffLoc, v.ox, v.oy, v.oz);
        gl.bindVertexArray(v.ch.terrainMesh.vao);
        gl.drawElements(gl.TRIANGLES, v.ch.terrainMesh.count, gl.UNSIGNED_SHORT, 0);
        this.stats.drawCalls++;
        this.stats.triangles += Math.floor(v.ch.terrainMesh.count / 3);
        this.stats.vertices += v.ch.terrainMesh.count;
      }

      // 2b. Buildings, Railroad Ties, Mine Adits & Ruins Pass
      this._bindBuildingUniforms(day, sunScale, ambSky, ambGround, fogColor, fogDensity, nightGlow, pCount);
      const bOffLoc = gl.getUniformLocation(this.progBldg, 'uOffset');
      for (const v of visibleChunks) {
        if (!v.ch.propMeshes.length) continue;
        gl.uniform3f(bOffLoc, v.ox, v.oy, v.oz);
        for (const m of v.ch.propMeshes) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this._resolveTex(m.texKey));
          gl.bindVertexArray(m.vao);
          gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
          this.stats.drawCalls++;
          this.stats.triangles += Math.floor(m.count / 3);
          this.stats.vertices += m.count;
        }
      }

      // 2b-GHOST. Live 3D Translucent Survivalism Blueprint Placement Preview!
      if (scene.buildGhost && scene.buildGhost.meshes && scene.buildGhost.meshes.length) {
        const gp = worldToScene(scene.buildGhost.wx, scene.buildGhost.wz);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.uniform3f(bOffLoc, gp.x, scene.buildGhost.wy || 0, gp.z);
        const ok = !!scene.buildGhost.valid;
        gl.uniform4f(gl.getUniformLocation(this.progBldg, 'uGhostTint'), ok ? 0.28 : 1.0, ok ? 1.0 : 0.25, ok ? 0.42 : 0.25, 0.56);
        for (const m of scene.buildGhost.meshes) {
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, this._resolveTex(m.texKey));
          gl.bindVertexArray(m.vao);
          gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0);
          this.stats.drawCalls++;
        }
        gl.uniform4f(gl.getUniformLocation(this.progBldg, 'uGhostTint'), 1, 1, 1, 1);
        gl.disable(gl.BLEND);
      }

      // 2c. Translucent Animated Water Pass
      const wp = this.progWater;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(wp);
      gl.uniformMatrix4fv(gl.getUniformLocation(wp, 'uProjView'), false, this.projView);
      gl.uniform1f(gl.getUniformLocation(wp, 'uTime'), timeSec);
      gl.uniform3fv(gl.getUniformLocation(wp, 'uHorizon'), horizon);
      gl.uniform3fv(gl.getUniformLocation(wp, 'uFogColor'), fogColor);
      gl.uniform1f(gl.getUniformLocation(wp, 'uFogDensity'), fogDensity);
      const wOffLoc = gl.getUniformLocation(wp, 'uOffset');
      for (const v of visibleChunks) {
        if (!v.ch.waterMesh) continue;
        gl.uniform3f(wOffLoc, v.ox, v.oy, v.oz);
        gl.bindVertexArray(v.ch.waterMesh.vao);
        gl.drawElements(gl.TRIANGLES, v.ch.waterMesh.count, gl.UNSIGNED_SHORT, 0);
        this.stats.drawCalls++;
      }
      gl.enable(gl.CULL_FACE);
      gl.disable(gl.BLEND);

      // Gather visible chunk sprites (distance-culled at 210m + animated flickering campfires & elemental barrels!)
      const sprLight = clamp(ambSky[0] + sunScale * 0.65, 0.20, 1.05);
      const baseTint = [
        sprLight * lerp(1.04, 0.84, nightFactor),
        sprLight * lerp(0.99, 0.90, nightFactor),
        sprLight * lerp(0.92, 1.14, nightFactor),
      ];
      const firePhase = Math.floor(timeSec * 7.5) % 2 === 1;
      for (const v of visibleChunks) {
        for (const sp of v.ch.sprites) {
          const p = worldToScene(sp.wx, sp.wz);
          const d2 = (p.x - camPos[0]) ** 2 + (p.z - camPos[2]) ** 2;
          if (d2 > 215 * 215) continue;
          const texKey = (sp.animAlt && firePhase) ? sp.animAlt : sp.tex;
          const tint = sp.emissive
            ? (sp.tint || [1.22, 1.12, 0.94])
            : sp.tint
              ? [sp.tint[0] * baseTint[0], sp.tint[1] * baseTint[1], sp.tint[2] * baseTint[2]]
              : baseTint;
          pushSprite(texKey, p.x, sp.wy, p.z, sp.w, sp.h, tint);
        }
      }
    }

    // 3. Active Animated Enemies, Animated Friendly NPCs, Living Wildlife, Corpses & Dynamic 3D Sprites
    // True Day/Dusk/Night shading + warm point-light bounce near torches/campfires (NO over-bright sprites in darkness!)
    const foeLightBase = inDungeon ? 0.84 : clamp(ambSky[0] * 1.06 + sunScale * 0.70, 0.21, 1.06);
    const moonR = inDungeon ? 1.0 : lerp(1.02, 0.82, nightFactor);
    const moonG = inDungeon ? 0.96 : lerp(0.99, 0.90, nightFactor);
    const moonB = inDungeon ? 0.92 : lerp(0.95, 1.16, nightFactor);
    const sampleActorRgb = (sx, sy, sz) => {
      let lr = foeLightBase * moonR;
      let lg = foeLightBase * moonG;
      let lb = foeLightBase * moonB;
      for (let li = 0; li < pCount; li++) {
        const lx = this.pointPosBuf[li * 4];
        const ly = this.pointPosBuf[li * 4 + 1];
        const lz = this.pointPosBuf[li * 4 + 2];
        const range = this.pointPosBuf[li * 4 + 3];
        const d2 = (sx - lx) ** 2 + (sy - ly) ** 2 + (sz - lz) ** 2;
        if (d2 < range * range) {
          const att = Math.max(0, 1.0 - Math.sqrt(d2) / range);
          const w = att * att * 0.58;
          lr += this.pointColBuf[li * 3] * w;
          lg += this.pointColBuf[li * 3 + 1] * w;
          lb += this.pointColBuf[li * 3 + 2] * w;
        }
      }
      return [Math.min(1.18, lr), Math.min(1.16, lg), Math.min(1.16, lb)];
    };

    for (const n of (scene.friendlyNpcs || [])) {
      const p = inDungeon ? { x: n.wx, z: n.wz } : worldToScene(n.wx, n.wz);
      const rgb = sampleActorRgb(p.x, n.wy + 1.0, p.z);
      const tint = n.hurtFlash > 0
        ? [1.75, 0.52, 0.42]
        : n.talking
          ? [rgb[0] * 1.10, rgb[1] * 1.08, rgb[2] * 0.98]
          : rgb;
      pushSprite(n.tex, p.x, n.wy, p.z, n.w || 1.7, n.h || 2.32, tint, 0, !!n.flipX);
    }
    for (const a of (scene.wildlife || [])) {
      if (inDungeon) continue;
      const p = worldToScene(a.wx, a.wz);
      const d2 = (p.x - camPos[0]) ** 2 + (p.z - camPos[2]) ** 2;
      const maxD = a.category === 'bird' ? 68 : 165;
      if (d2 > maxD * maxD) continue;
      const rgb = sampleActorRgb(p.x, a.wy + 0.9, p.z);
      const tint = a.hurtFlash > 0 ? [1.75, 0.50, 0.40] : rgb;
      pushSprite(a.tex, p.x, a.wy, p.z, a.w, a.h, tint, a.tilt || 0, !!a.flipX);
    }
    for (const e of enemies) {
      const p = inDungeon ? { x: e.wx, z: e.wz } : worldToScene(e.wx, e.wz);
      const rgb = sampleActorRgb(p.x, e.wy + 1.0, p.z);
      let tint = rgb;
      if (e.hurtFlash > 0) tint = [1.80, 0.52, 0.42];
      else if (e.lockedTarget) tint = [1.50, 1.32, 0.58];
      else if (e.statusBurn > 0) tint = [Math.min(1.45, rgb[0] * 1.55 + 0.25), rgb[1] * 0.85, rgb[2] * 0.45];
      else if (e.statusCorrosive > 0) tint = [rgb[0] * 0.72, Math.min(1.45, rgb[1] * 1.55 + 0.20), rgb[2] * 0.65];
      else if (e.statusShock > 0) tint = [rgb[0] * 0.75, Math.min(1.42, rgb[1] * 1.25 + 0.18), Math.min(1.55, rgb[2] * 1.65 + 0.30)];
      else if (e.statusHex > 0) tint = [Math.min(1.42, rgb[0] * 1.35 + 0.16), rgb[1] * 0.68, Math.min(1.50, rgb[2] * 1.55 + 0.22)];
      else if (e.telegraphFlash > 0) tint = [rgb[0] * 1.38, rgb[1] * 0.96, rgb[2] * 0.54];
      else if (e.shieldActive) tint = [rgb[0] * 0.88, rgb[1] * 0.96, rgb[2] * 1.15];
      else if (e.boss) tint = [rgb[0] * 1.06, rgb[1] * 1.02, rgb[2] * 0.94];
      pushSprite(e.tex, p.x, e.wy, p.z, e.w, e.h, tint, e.tilt || 0, !!e.flipX);
    }
    for (const c of corpses) {
      const p = inDungeon ? { x: c.wx, z: c.wz } : worldToScene(c.wx, c.wz);
      const rgb = sampleActorRgb(p.x, c.wy + 0.3, p.z);
      pushSprite(c.tex, p.x, c.wy, p.z, c.w || 1.7, c.h || 0.95, [0.76 * rgb[0], 0.72 * rgb[1], 0.68 * rgb[2]]);
    }
    const extraSprites = scene.dynamicSprites || [];
    for (const ds of extraSprites) {
      const p = inDungeon ? { x: ds.wx, z: ds.wz } : worldToScene(ds.wx, ds.wz);
      const rgb = sampleActorRgb(p.x, ds.wy + 0.6, p.z);
      // Non-emissive custom tints MUST still respect day/night ambient lighting so Duelists & props never glow in the dark!
      const tint = ds.emissive
        ? (ds.tint || [1.32, 1.22, 1.02])
        : ds.tint
          ? [ds.tint[0] * rgb[0], ds.tint[1] * rgb[1], ds.tint[2] * rgb[2]]
          : rgb;
      pushSprite(ds.tex, p.x, ds.wy, p.z, ds.w, ds.h, tint, ds.tilt || 0, !!ds.flipX);
    }

    // 4. Batched Retro Billboard Sprite Pass (Opaque Cutout FIRST, then Blended/Additive FX!)
    const spProg = this.progSprite;
    gl.useProgram(spProg);
    gl.disable(gl.CULL_FACE);
    gl.uniformMatrix4fv(gl.getUniformLocation(spProg, 'uProjView'), false, this.projView);
    gl.uniform3f(gl.getUniformLocation(spProg, 'uCamRight'), Math.cos(yaw), 0, Math.sin(yaw));
    gl.uniform3fv(gl.getUniformLocation(spProg, 'uFogColor'), fogColor);
    gl.uniform1f(gl.getUniformLocation(spProg, 'uFogDensity'), fogDensity);
    gl.uniform1i(gl.getUniformLocation(spProg, 'uTex'), 0);
    const uAlphaMode = gl.getUniformLocation(spProg, 'uAlphaMode');
    gl.bindVertexArray(this.spriteVao);

    const corners = [[-0.5, 0, 0, 0], [0.5, 0, 1, 0], [0.5, 1, 1, 1], [-0.5, 1, 0, 1]];
    const drawBucket = (texKey, list) => {
      if (!list || list.length === 0) return;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this._resolveTex(texKey));
      let start = 0;
      while (start < list.length) {
        const batch = Math.min(this.maxBatchSprites, list.length - start);
        let p = 0;
        for (let i = 0; i < batch; i++) {
          const s = list[start + i];
          const tilt = s.tilt || 0;
          const cosT = tilt ? Math.cos(tilt) : 1;
          const sinT = tilt ? Math.sin(tilt) : 0;
          for (let c = 0; c < 4; c++) {
            const cr = corners[c];
            let cx = cr[0], cy = cr[1];
            if (tilt) {
              const px = cr[0] * s.w;
              const py = cr[1] * s.h;
              cx = (px * cosT + py * sinT) / Math.max(0.1, s.w);
              cy = Math.max(0.02, (-px * sinT + py * cosT) / Math.max(0.1, s.h));
            }
            this.spriteVertBuf[p++] = s.sx;
            this.spriteVertBuf[p++] = s.sy;
            this.spriteVertBuf[p++] = s.sz;
            this.spriteVertBuf[p++] = cx;
            this.spriteVertBuf[p++] = cy;
            this.spriteVertBuf[p++] = s.w;
            this.spriteVertBuf[p++] = s.h;
            this.spriteVertBuf[p++] = s.flipX ? (1.0 - cr[2]) : cr[2];
            this.spriteVertBuf[p++] = cr[3];
            this.spriteVertBuf[p++] = s.tint[0];
            this.spriteVertBuf[p++] = s.tint[1];
            this.spriteVertBuf[p++] = s.tint[2];
          }
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteVbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.spriteVertBuf.subarray(0, batch * 4 * 12));
        gl.drawElements(gl.TRIANGLES, batch * 6, gl.UNSIGNED_SHORT, 0);
        this.stats.drawCalls++;
        this.stats.triangles += batch * 2;
        this.stats.vertices += batch * 4;
        this.stats.drawnSprites += batch;
        start += batch;
      }
    };

    // Pass 4A: Opaque alpha-cutout sprites (trees, cacti, enemies, money bags, props)
    gl.uniform1i(uAlphaMode, 0);
    const fxKeys = [];
    for (const [texKey, list] of spriteBuckets.entries()) {
      if (SOFT_FX_KEYS.has(texKey)) { fxKeys.push([texKey, list]); continue; }
      drawBucket(texKey, list);
    }

    // Pass 4B: Smooth alpha & additive glowing FX pass (Explosions, Fireballs, Blitz, Smoke -> ZERO black boxes!)
    if (fxKeys.length > 0) {
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      for (const [texKey, list] of fxKeys) {
        if (ADDITIVE_FX_KEYS.has(texKey)) {
          gl.uniform1i(uAlphaMode, 2);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        } else {
          gl.uniform1i(uAlphaMode, 1);
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        }
        drawBucket(texKey, list);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.enable(gl.CULL_FACE);

    // 5. Optional Developer-Only World QA Mode 3D Debug Wireframes (ZERO cost in normal play!)
    const drawDebugBuf = (verts, depthTest, alpha) => {
      if (!verts || verts.length < 12) return;
      const count = Math.min(this.maxDebugLineVerts, Math.floor(verts.length / 6));
      if (count < 2) return;
      gl.useProgram(this.progDebugLines);
      gl.uniformMatrix4fv(gl.getUniformLocation(this.progDebugLines, 'uProjView'), false, this.projView);
      gl.uniform1f(gl.getUniformLocation(this.progDebugLines, 'uAlpha'), alpha);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      if (!depthTest) gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(this.debugLineVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.debugLineVbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, count * 6));
      gl.drawArrays(gl.LINES, 0, count);
      if (!depthTest) gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      this.stats.drawCalls++;
      this.stats.debugLineVerts += count;
    };
    if (scene.debugLines) drawDebugBuf(scene.debugLines, true, 0.92);
    if (scene.debugLinesXray) drawDebugBuf(scene.debugLinesXray, false, 0.85);
    if (scene.fxTracerLines && scene.fxTracerLines.length >= 12) {
      const verts = scene.fxTracerLines;
      const count = Math.min(this.maxDebugLineVerts, Math.floor(verts.length / 6));
      if (count >= 2) {
        gl.useProgram(this.progDebugLines);
        gl.uniformMatrix4fv(gl.getUniformLocation(this.progDebugLines, 'uProjView'), false, this.projView);
        gl.uniform1f(gl.getUniformLocation(this.progDebugLines, 'uAlpha'), 0.92);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
        gl.depthMask(false);
        gl.bindVertexArray(this.debugLineVao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.debugLineVbo);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, count * 6));
        gl.drawArrays(gl.LINES, 0, count);
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        this.stats.drawCalls++;
      }
    }

    gl.bindVertexArray(null);
  }

  _bindBuildingUniforms(day, sunScale, ambSky, ambGround, fogColor, fogDensity, nightGlow, pCount) {
    const gl = this.gl;
    const bp = this.progBldg;
    gl.useProgram(bp);
    gl.uniformMatrix4fv(gl.getUniformLocation(bp, 'uProjView'), false, this.projView);
    gl.uniform1i(gl.getUniformLocation(bp, 'uTex'), 0);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uSunDir'), day.sunDir);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uSunColor'), day.sunColor);
    gl.uniform1f(gl.getUniformLocation(bp, 'uSunScale'), sunScale);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uAmbientSky'), ambSky);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uAmbientGround'), ambGround);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uFogColor'), fogColor);
    gl.uniform1f(gl.getUniformLocation(bp, 'uFogDensity'), fogDensity);
    gl.uniform1f(gl.getUniformLocation(bp, 'uNightGlow'), nightGlow);
    gl.uniform1i(gl.getUniformLocation(bp, 'uPointCount'), pCount);
    gl.uniform4fv(gl.getUniformLocation(bp, 'uPointLights'), this.pointPosBuf);
    gl.uniform3fv(gl.getUniformLocation(bp, 'uPointColors'), this.pointColBuf);
    gl.uniform4f(gl.getUniformLocation(bp, 'uGhostTint'), 1, 1, 1, 1);
  }
}
