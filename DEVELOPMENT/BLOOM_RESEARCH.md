# BLOOM Project Research — Gothic/Weird-West Hybrids & Atmospheric Shaders

**Reference Archive Audited (external, outside repo):** `/opt/cowboy-work/research_repos/BloomProject`  
**Licensing Boundary:** BLOOM merges *Doom* and *Blood* (Monolith/Atari & id Software IP). **ZERO** sprites, sounds, maps, or GLSL files were copied into `/home/user/doom-demo`. Only clean-room encounter design, silhouette framing, and shader-architecture research were extracted.

## 1. Forensic Inventory of `BloomProject`
Automated inspection of the extracted archive measured:
- **Actors:** `50` hybrid enemy/boss classes fusing occult gothic horror (*Blood* cultists, gargoyles, phantoms, butchered undead) with kinetic shooter threat roles (*Doom* projectile pressure, area denial, rushers).
- **Sprites:** `14,008` high-contrast multi-angle sprite frames emphasizing crisp silhouette readability against moody twilight/sepia/crimson backdrops.
- **Audio:** `728` ambient, chanting, impact, and weapon sound cues providing strong audio telegraphing before lethal strikes.
- **GLSL Shaders:** `Shaders/MBlur.fp` (directional motion blur post-pass), `Shaders/heat.fp` (heat-haze distortion around fire/lava/brimstone), and `BLMSHADERS.gl` (hardware shader registration for glowing eyes, occult sigils, and warm fire contrast).

## 2. Architectural Takeaways Applied to *The Weird West*
1. **Readable Gothic-Western Hybrid Combat Archetypes (Zero IP Copying):**
   - Maintained clear silhouette contrast and aspect-matched sprite proportions across all `22` `ENEMY_TYPES` (`gameplay/doomInfiniteDirector.js`), pairing classic frontier outlaws (`fist_bandito`, `dbp_outlaw`, `dbp_burt`) with gothic occult threats (`r667_priest`, `r667_incarnate`, `r667_wraith`, `dbp_cursed`, `dbp_demon`).
   - Enforced distinct audio telegraphs and per-weapon gunfire classes (`revolver`, `rifle`, `shotgun`, `smg`, `occult`) so occult enemies sound unmistakably supernatural compared to human desperadoes.
2. **Atmospheric Lighting & Heat/Fog Restraint (`engine/renderer.js`, `engine/weatherManager.js`):**
   - Inspired by `heat.fp` and BLOOM's twilight warmth-vs-shadow staging, kept exterior daytime palettes crisp sunlit western ochre/sage while reserving `blood_eclipse` crimson squalls, `ash_fall` cinder embers, and recessed warm torch/hearth emissives (`addRealFurnace`, `addMineAdit` wall sconces) for high-tension zones and dungeon portals.
   - Avoided heavy fullscreen blur (`MBlur.fp`) or opaque fog washes that hurt FPS target clarity, preserving crisp pixel-art sprite outlines at 60 FPS WebGL2.
3. **High-Lethality Parryable vs Unblockable Combat Rhythm:**
   - Paired gothic-Western enemy telegraphs (`ATTACK_DEFS` in `gameplay/enemyBehaviors.js`) with explicit ULTRAKILL-style parryability flags (`parryable`, `reflectable`, `interruptible`, `unblockable`, `isAoE`), creating a taut risk-reward duel between whip counters and slide dodges (`TA05`–`TA07` PASS).

## 3. Clean Provenance Confirmation
- Verified `0` BLOOM binaries, sprites, sounds, or shaders exist anywhere inside `/home/user/doom-demo`.
- All sprites in `web/openworld/assets/spr/` originate exclusively from previously cleared community packs (High Noon Drifter, A Fistful of GZDoom, DBP30, Realm667, Survivalism MIT).
