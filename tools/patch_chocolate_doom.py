#!/usr/bin/env python3
"""
Apply clean, minimal patches to Chocolate Doom for our Classic DOOM One-Level Browser Demo:
1. Emscripten OPL3 audio fix (non-blocking OPL_Detect & OPL_Delay).
2. Clean 320x200 4:3 browser canvas (disable HighDPI bloat in Emscripten).
3. Register 'doom-demo.wad' IWAD as retail Doom 1 (enables all 8 weapons & all Doom 1 monsters).
4. Strictly ONE-LEVEL DEMO flow:
   - New Game skips episode select -> straight to Skill Select -> E1M1.
   - Intermission tally screen completes cleanly into Victory Finale text + art screen (never loads E1M2).
   - Attract demo loop cycles TITLEPIC -> DEMO1 (if present) -> CREDIT safely.
   - Quit menu item returns cleanly to Title Screen in browser.
   - Level title set to 'E1M1: Phobos Outpost' with 3:00 Par Time.
5. Ergonomic dual controls: classic Arrow keys + Space/Ctrl/Alt/Shift AND WASD + E simultaneously.
6. Emscripten CMakeLists.txt linker flags (EXPORTED_RUNTIME_METHODS, INVOKE_RUN=0, ASYNCIFY_STACK_SIZE=1MB).
7. Read-only EMSCRIPTEN_KEEPALIVE telemetry getter for automated Playwright verification.
"""
import os
import sys

SRC = "/opt/doom-build/chocolate-doom"


def patch_file(rel_path: str, replacements: list[tuple[str, str]]):
    path = os.path.join(SRC, rel_path)
    with open(path, "r", encoding="utf-8") as f:
        text = f.read()
    orig = text
    for old, new in replacements:
        if new in text and (old not in text or old in new):
            print(f"  [already applied] {rel_path}")
            continue
        assert old in text, f"Pattern not found in {rel_path}:\n{old}"
        assert text.count(old) == 1, f"Pattern matched multiple times in {rel_path}:\n{old}"
        text = text.replace(old, new, 1)
    if text != orig:
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
        print(f"  [patched] {rel_path}")
    else:
        print(f"  [unchanged] {rel_path}")


def main():
    print("Patching Chocolate Doom in", SRC)

    # 1. opl/opl.c — fix OPL_Detect and OPL_Delay deadlock under Emscripten
    patch_file("opl/opl.c", [
        (
            "opl_init_result_t OPL_Detect(void)\n{\n    int result1, result2;\n    int i;",
            "opl_init_result_t OPL_Detect(void)\n{\n#ifdef __EMSCRIPTEN__\n    return OPL_INIT_OPL3;\n#else\n    int result1, result2;\n    int i;"
        ),
        (
            "    else\n    {\n        return OPL_INIT_NONE;\n    }\n}\n\n// Initialize registers on startup",
            "    else\n    {\n        return OPL_INIT_NONE;\n    }\n#endif\n}\n\n// Initialize registers on startup"
        ),
        (
            "void OPL_Delay(uint64_t us)\n{\n    delay_data_t delay_data;",
            "void OPL_Delay(uint64_t us)\n{\n#ifdef __EMSCRIPTEN__\n    (void) us;\n    return;\n#else\n    delay_data_t delay_data;"
        ),
        (
            "    SDL_DestroyMutex(delay_data.mutex);\n    SDL_DestroyCond(delay_data.cond);\n}\n\nvoid OPL_SetPaused(int paused)",
            "    SDL_DestroyMutex(delay_data.mutex);\n    SDL_DestroyCond(delay_data.cond);\n#endif\n}\n\nvoid OPL_SetPaused(int paused)"
        ),
    ])

    # 2. src/i_video.c — skip HighDPI canvas doubling under Emscripten
    patch_file("src/i_video.c", [
        (
            "    // Set the highdpi flag - this makes a big difference on Macs with\n"
            "    // retina displays, especially when using small window sizes.\n"
            "    window_flags |= SDL_WINDOW_ALLOW_HIGHDPI;",
            "    // Set the highdpi flag - skip under Emscripten to keep crisp 4:3 buffer.\n"
            "#ifndef __EMSCRIPTEN__\n"
            "    window_flags |= SDL_WINDOW_ALLOW_HIGHDPI;\n"
            "#endif"
        ),
    ])

    # 3. src/d_iwad.c — register doom-demo.wad as retail Doom 1 IWAD
    patch_file("src/d_iwad.c", [
        (
            '    { "freedoom1.wad", doom,     retail,     "Freedoom: Phase 1" },',
            '    { "doom-demo.wad", doom,     retail,     "Classic DOOM: One-Level Demo" },\n'
            '    { "freedoom1.wad", doom,     retail,     "Freedoom: Phase 1" },'
        ),
    ])

    # 4. src/doom/d_englsh.h — level title
    patch_file("src/doom/d_englsh.h", [
        (
            '#define HUSTR_E1M1\t"E1M1: Hangar"',
            '#define HUSTR_E1M1\t"E1M1: Phobos Outpost"'
        ),
    ])

    # 5. src/doom/m_menu.c — skip episode menu (one-level demo) & safe browser quit
    patch_file("src/doom/m_menu.c", [
        (
            "    // Chex Quest disabled the episode select screen, as did Doom II.\n\n"
            "    if (gamemode == commercial || gameversion == exe_chex)\n"
            "\tM_SetupNextMenu(&NewDef);\n"
            "    else\n"
            "\tM_SetupNextMenu(&EpiDef);",
            "    // One-Level Demo: skip episode selection and go straight to skill select.\n\n"
            "    M_SetupNextMenu(&NewDef);"
        ),
        (
            "void M_QuitResponse(int key)\n{\n    if (key != key_menu_confirm)\n\treturn;\n",
            "void M_QuitResponse(int key)\n{\n    if (key != key_menu_confirm)\n\treturn;\n"
            "#ifdef __EMSCRIPTEN__\n"
            "    S_StartSound(NULL, quitsounds[(gametic>>2)&7]);\n"
            "    M_ClearMenus();\n"
            "    D_StartTitle();\n"
            "    return;\n"
            "#endif\n"
        ),
    ])

    # 6. src/doom/g_game.c — WASD+E dual bindings, 3:00 par time, one-level finale transition
    patch_file("src/doom/g_game.c", [
        (
            "    if (gamekeydown[key_up]) \n    {\n\t// fprintf(stderr, \"up\\n\");\n\tforward += forwardmove[speed]; \n    }\n"
            "    if (gamekeydown[key_down]) \n    {\n\t// fprintf(stderr, \"down\\n\");\n\tforward -= forwardmove[speed]; \n    }",
            "    if (gamekeydown[key_up] || gamekeydown['w']) \n    {\n\tforward += forwardmove[speed]; \n    }\n"
            "    if (gamekeydown[key_down] || gamekeydown['s']) \n    {\n\tforward -= forwardmove[speed]; \n    }"
        ),
        (
            "    if (gamekeydown[key_strafeleft]\n     || joybuttons[joybstrafeleft]\n     || mousebuttons[mousebstrafeleft])",
            "    if (gamekeydown[key_strafeleft] || gamekeydown['a']\n     || joybuttons[joybstrafeleft]\n     || mousebuttons[mousebstrafeleft])"
        ),
        (
            "    if (gamekeydown[key_straferight]\n     || joybuttons[joybstraferight]\n     || mousebuttons[mousebstraferight])",
            "    if (gamekeydown[key_straferight] || gamekeydown['d']\n     || joybuttons[joybstraferight]\n     || mousebuttons[mousebstraferight])"
        ),
        (
            "    if (gamekeydown[key_use]\n     || joybuttons[joybuse]\n     || mousebuttons[mousebuse])",
            "    if (gamekeydown[key_use] || gamekeydown['e']\n     || joybuttons[joybuse]\n     || mousebuttons[mousebuse])"
        ),
        (
            "  {0,30,75,120,90,165,180,180,30,165},",
            "  {0,180,75,120,90,165,180,180,30,165},"
        ),
        (
            "void G_WorldDone (void) \n{ \n    gameaction = ga_worlddone; \n\n    if (secretexit) \n\tplayers[consoleplayer].didsecret = true; \n\n    if ( gamemode == commercial )",
            "void G_WorldDone (void) \n{ \n    // One-Level Demo: always transition from intermission to Victory Finale.\n"
            "    if (secretexit) \n\tplayers[consoleplayer].didsecret = true; \n"
            "    F_StartFinale (); \n    return; \n\n    gameaction = ga_worlddone; \n\n    if ( gamemode == commercial )"
        ),
    ])

    # 7. src/doom/wi_stuff.c — skip "Entering E1M2" map screen; go straight to G_WorldDone -> Finale
    patch_file("src/doom/wi_stuff.c", [
        (
            "\t    if (gamemode == commercial)\n\t\tWI_initNoState();\n\t    else\n\t\tWI_initShowNextLoc();",
            "\t    WI_initNoState();"
        ),
        (
            "\t    if ( gamemode == commercial )\n\t\tWI_initNoState();\n\t    else\n\t\tWI_initShowNextLoc();",
            "\t    WI_initNoState();"
        ),
        (
            "\t    if ( gamemode == commercial)\n\t\tWI_initNoState();\n\t    else\n\t\tWI_initShowNextLoc();",
            "\t    WI_initNoState();"
        ),
    ])

    # 8. src/doom/f_finale.c — custom One-Level Demo Victory Finale & quick replay
    patch_file("src/doom/f_finale.c", [
        (
            "    // Do dehacked substitutions of strings\n  \n    finaletext = DEH_String(finaletext);",
            "    // One-Level Demo custom victory finale text\n"
            "    if (logical_gamemission == doom && gameepisode == 1 && gamemap == 1)\n"
            "    {\n"
            "        finaleflat = \"FLOOR4_8\";\n"
            "        finaletext =\n"
            "            \"MISSION ACCOMPLISHED!\\n\\n\"\n"
            "            \"YOU HAVE BREACHED PHOBOS OUTPOST DELTA,\\n\"\n"
            "            \"SURVIVED THE HELLSPAWN AMBUSHES,\\n\"\n"
            "            \"UNCOVERED ITS HIDDEN SECRETS, AND\\n\"\n"
            "            \"REACHED THE EXTRACTION AIRLOCK.\\n\\n\"\n"
            "            \"THIS CONCLUDES THE CLASSIC DOOM\\n\"\n"
            "            \"ONE-LEVEL PLAYABLE DEMO.\\n\\n\"\n"
            "            \"PRESS FIRE OR SPACE TO CONTINUE,\\n\"\n"
            "            \"OR PRESS ESC TO PLAY AGAIN!\";\n"
            "    }\n\n"
            "    // Do dehacked substitutions of strings\n  \n    finaletext = DEH_String(finaletext);"
        ),
        (
            "    if (finalestage == F_STAGE_TEXT\n     && finalecount>strlen (finaletext)*TEXTSPEED + TEXTWAIT)\n    {\n"
            "\tfinalecount = 0;\n\tfinalestage = F_STAGE_ARTSCREEN;\n\twipegamestate = -1;\t\t// force a wipe\n"
            "\tif (gameepisode == 3)\n\t    S_StartMusic (mus_bunny);\n    }",
            "    if (finalestage == F_STAGE_TEXT)\n    {\n"
            "        boolean skip = false;\n"
            "        if (finalecount > 45)\n"
            "        {\n"
            "            for (i = 0; i < MAXPLAYERS; i++)\n"
            "                if (players[i].cmd.buttons) { skip = true; break; }\n"
            "        }\n"
            "        if (skip || finalecount > strlen(finaletext) * TEXTSPEED + TEXTWAIT)\n"
            "        {\n"
            "            finalecount = 0;\n"
            "            finalestage = F_STAGE_ARTSCREEN;\n"
            "            wipegamestate = -1;\n"
            "            if (gameepisode == 3)\n"
            "                S_StartMusic(mus_bunny);\n"
            "        }\n"
            "    }\n"
            "    else if (finalestage == F_STAGE_ARTSCREEN && finalecount > 45)\n"
            "    {\n"
            "        for (i = 0; i < MAXPLAYERS; i++)\n"
            "        {\n"
            "            if (players[i].cmd.buttons)\n"
            "            {\n"
            "                D_StartTitle();\n"
            "                break;\n"
            "            }\n"
            "        }\n"
            "    }"
        ),
    ])

    # 9. src/doom/d_main.c — retail gamemode for doom-demo.wad, safe single-level attract loop + telemetry export
    patch_file("src/doom/d_main.c", [
        (
            '        else if (W_CheckNumForName("E3M1") > 0)\n'
            '        {\n'
            '            gamemode = registered;\n'
            '        }\n'
            '        else\n'
            '        {\n'
            '            gamemode = shareware;\n'
            '        }',
            '        else if (W_CheckNumForName("E3M1") > 0)\n'
            '        {\n'
            '            gamemode = registered;\n'
            '        }\n'
            '        else if (iwadfile != NULL && strstr(iwadfile, "doom-demo.wad") != NULL)\n'
            '        {\n'
            '            // One-Level Demo IWAD contains only E1M1, but supports the full\n'
            '            // Doom 1 arsenal (including Plasma Rifle and BFG 9000) and CREDIT.\n'
            '            gamemode = retail;\n'
            '        }\n'
            '        else\n'
            '        {\n'
            '            gamemode = shareware;\n'
            '        }'
        ),
        (
            "    if (gameversion == exe_ultimate || gameversion == exe_final)\n"
            "      demosequence = (demosequence+1)%7;\n"
            "    else\n"
            "      demosequence = (demosequence+1)%6;\n"
            "    \n"
            "    switch (demosequence)\n"
            "    {\n"
            "      case 0:\n"
            "\tif ( gamemode == commercial )\n"
            "\t    pagetic = TICRATE * 11;\n"
            "\telse\n"
            "\t    pagetic = 170;\n"
            "\tgamestate = GS_DEMOSCREEN;\n"
            "\tpagename = DEH_String(\"TITLEPIC\");\n"
            "\tif ( gamemode == commercial )\n"
            "\t  S_StartMusic(mus_dm2ttl);\n"
            "\telse\n"
            "\t  S_StartMusic (mus_intro);\n"
            "\tbreak;\n"
            "      case 1:\n"
            "\tG_DeferedPlayDemo(DEH_String(\"demo1\"));\n"
            "\tbreak;\n"
            "      case 2:\n"
            "\tpagetic = 200;\n"
            "\tgamestate = GS_DEMOSCREEN;\n"
            "\tpagename = DEH_String(\"CREDIT\");\n"
            "\tbreak;",
            "    // One-Level Demo: cycle TITLEPIC -> DEMO1 (if present) -> CREDIT safely.\n"
            "    demosequence = (demosequence + 1) % 3;\n"
            "    \n"
            "    switch (demosequence)\n"
            "    {\n"
            "      case 0:\n"
            "\tpagetic = 210;\n"
            "\tgamestate = GS_DEMOSCREEN;\n"
            "\tpagename = DEH_String(\"TITLEPIC\");\n"
            "\tS_StartMusic (mus_intro);\n"
            "\tbreak;\n"
            "      case 1:\n"
            "\tif (W_CheckNumForName(DEH_String(\"demo1\")) >= 0)\n"
            "\t{\n"
            "\t    G_DeferedPlayDemo(DEH_String(\"demo1\"));\n"
            "\t    break;\n"
            "\t}\n"
            "\t// fallthrough to CREDIT if no demo1\n"
            "      case 2:\n"
            "\tpagetic = 200;\n"
            "\tgamestate = GS_DEMOSCREEN;\n"
            "\tpagename = DEH_String(\"CREDIT\");\n"
            "\tbreak;"
        ),
        (
            "#include \"d_main.h\"",
            "#include \"d_main.h\"\n#ifdef __EMSCRIPTEN__\n#include <emscripten.h>\n#endif"
        ),
        (
            "    D_DoomLoop ();  // never returns\n}",
            "    D_DoomLoop ();  // never returns\n}\n\n"
            "#ifdef __EMSCRIPTEN__\n"
            "static char doom_telemetry_buf[1024];\n"
            "EMSCRIPTEN_KEEPALIVE const char *doom_get_telemetry(void)\n"
            "{\n"
            "    player_t *p = &players[consoleplayer];\n"
            "    int px = (p->mo) ? (p->mo->x >> FRACBITS) : 0;\n"
            "    int py = (p->mo) ? (p->mo->y >> FRACBITS) : 0;\n"
            "    int pz = (p->mo) ? (p->mo->z >> FRACBITS) : 0;\n"
            "    int ang = (p->mo) ? (int)((p->mo->angle >> 24) * 360 / 256) : 0;\n"
            "    int cards = (p->cards[0]?1:0) | (p->cards[1]?2:0) | (p->cards[2]?4:0)\n"
            "              | (p->cards[3]?8:0) | (p->cards[4]?16:0) | (p->cards[5]?32:0);\n"
            "    int wowned = 0;\n"
            "    int i;\n"
            "    for (i = 0; i < NUMWEAPONS; i++)\n"
            "    {\n"
            "        if (p->weaponowned[i]) wowned |= (1 << i);\n"
            "    }\n"
            "    snprintf(doom_telemetry_buf, sizeof(doom_telemetry_buf),\n"
            "        \"{\\\"gamestate\\\":%d,\\\"episode\\\":%d,\\\"map\\\":%d,\\\"menuactive\\\":%d,\\\"paused\\\":%d,\"\n"
            "        \"\\\"playerstate\\\":%d,\\\"x\\\":%d,\\\"y\\\":%d,\\\"z\\\":%d,\\\"angle\\\":%d,\"\n"
            "        \"\\\"health\\\":%d,\\\"armor\\\":%d,\\\"weapon\\\":%d,\\\"wowned\\\":%d,\"\n"
            "        \"\\\"ammo\\\":[%d,%d,%d,%d],\\\"cards\\\":%d,\"\n"
            "        \"\\\"kills\\\":%d,\\\"totalkills\\\":%d,\\\"items\\\":%d,\\\"totalitems\\\":%d,\"\n"
            "        \"\\\"secrets\\\":%d,\\\"totalsecret\\\":%d,\\\"leveltime\\\":%d,\\\"gametic\\\":%d}\",\n"
            "        (int)gamestate, gameepisode, gamemap, (int)menuactive, (int)paused,\n"
            "        (int)p->playerstate, px, py, pz, ang,\n"
            "        p->health, p->armorpoints, (int)p->readyweapon, wowned,\n"
            "        p->ammo[0], p->ammo[1], p->ammo[2], p->ammo[3], cards,\n"
            "        p->killcount, totalkills, p->itemcount, totalitems,\n"
            "        p->secretcount, totalsecret, leveltime, gametic);\n"
            "    return doom_telemetry_buf;\n"
            "}\n"
            "#endif"
        ),
    ])

    # 10. src/CMakeLists.txt — Emscripten 3.1.74 linker flags (EXPORTED_RUNTIME_METHODS, INVOKE_RUN=0, ASYNCIFY_STACK_SIZE)
    patch_file("src/CMakeLists.txt", [
        (
            '    set_target_properties("${PROGRAM_PREFIX}doom" PROPERTIES LINK_FLAGS "${SDL_FLAGS} -s ALLOW_MEMORY_GROWTH=1 -s ASYNCIFY=1 -s EXPORTED_FUNCTIONS=_main,ccall,cwrap,FS,ENV,PATH,ERRNO_CODES")',
            '    set_target_properties("${PROGRAM_PREFIX}doom" PROPERTIES LINK_FLAGS "${SDL_FLAGS} -s ALLOW_MEMORY_GROWTH=1 -s INITIAL_MEMORY=67108864 -s ASYNCIFY=1 -s ASYNCIFY_STACK_SIZE=1048576 -s INVOKE_RUN=0 -s EXIT_RUNTIME=0 -s EXPORTED_FUNCTIONS=_main,_doom_get_telemetry -s EXPORTED_RUNTIME_METHODS=ccall,cwrap,FS,ENV,PATH,ERRNO_CODES,callMain")'
        ),
    ])

    print("All patches applied successfully!")


if __name__ == "__main__":
    main()
