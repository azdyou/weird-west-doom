// ============================================================================
// THE WEIRD WEST — Clean Minimal HUD, Contextual [E] Prompts & Frontier Journal
// ============================================================================

class WeirdWestHudHandler : EventHandler
{
    ui String FindNearbyPrompt(Actor mo)
    {
        if (!mo) return "";
        double bestDist = 135.0;
        String bestPrompt = "";

        ThinkerIterator it = ThinkerIterator.Create("Actor");
        Actor a;
        while ((a = Actor(it.Next())) != null)
        {
            if (a == mo) continue;
            double d = mo.Distance3D(a);
            if (d > bestDist) continue;

            if (a is "WW_ResourceNode")
            {
                let rn = WW_ResourceNode(a);
                if (!rn.depleted)
                {
                    bestDist = d;
                    bestPrompt = "[E] " .. rn.harvestVerb .. " " .. rn.GetTag() .. " (" .. rn.charges .. " left)";
                }
            }
            else if (a is "WW_Workbench")
            {
                bestDist = d;
                bestPrompt = "[E] Craft at Frontier Workbench  |  [K] Next Recipe";
            }
            else if (a is "WW_StashChest")
            {
                bestDist = d;
                bestPrompt = "[E] Open Persistent Stash Chest";
            }
            else if (a is "WW_TrailSign")
            {
                bestDist = d;
                bestPrompt = "[E] Travel -> " .. WW_TrailSign.DestName(a.Args[0]);
            }
            else if (a is "WW_ShortcutGate")
            {
                bestDist = d;
                int sid = a.Args[0];
                bool unlocked = (mo.CountInv(WW_ShortcutGate.ShortcutToken(sid)) > 0);
                if (unlocked)
                    bestPrompt = "[E] Use Shortcut -> " .. WW_TrailSign.DestName(a.Args[2]);
                else if (a.Args[1] == 1)
                    bestPrompt = "[E] Unlock Shortcut: " .. WW_ShortcutGate.ShortcutName(sid);
                else
                    bestPrompt = "[E] Locked From Other Side (" .. WW_ShortcutGate.ShortcutName(sid) .. ")";
            }
            else if (a is "WW_FriendlyNPC" || a is "WW_LoreNote" || a is "WW_PlacedBarricade" || a is "WW_PlacedCampfire")
            {
                bestDist = d;
                bestPrompt = "[E] " .. a.GetTag();
            }
        }
        return bestPrompt;
    }

    override void RenderOverlay(RenderEvent e)
    {
        String mn = Level.MapName;
        if (!WeirdWestHandler.IsWWMapName(mn)) return;

        let p = players[consoleplayer];
        if (!p || !p.mo) return;
        let mo = p.mo;

        let h = WeirdWestHandler(EventHandler.Find("WeirdWestHandler"));
        int sw = Screen.GetWidth();
        int sh = Screen.GetHeight();
        Font fnt = SmallFont;
        if (!fnt) return;

        // 1. Top-Left Compact Region, Time & Survival Pouch (docked cleanly at y=40 below browser #topbar, zero overlap with right-side Deadeye HUD!)
        int phase = mo.CountInv("WW_DayPhase");
        String timeStr = "HIGH NOON";
        if (mn ~== "WW03") timeStr = "SUBTERRANEAN";
        else if (phase == 1) timeStr = "DUSK";
        else if (phase == 2) timeStr = "MIDNIGHT";
        else if (phase == 3) timeStr = "DAWN";

        int cash   = mo.CountInv("WW_BountyCash");
        int wood   = mo.CountInv("WW_MatWood");
        int iron   = mo.CountInv("WW_MatIron");
        int silver = mo.CountInv("WW_MatSilver");
        int brim   = mo.CountInv("WW_MatBrimstone");
        int herbs  = mo.CountInv("WW_MatHerbs");
        int shards = mo.CountInv("WW_MatShard");
        int bkit   = mo.CountInv("WW_BarricadeKit");
        int ckit   = mo.CountInv("WW_CampfireKit");
        int salve  = mo.CountInv("WW_SalveKit");
        int slvr   = mo.CountInv("WW_SilverRounds");
        int rIdx   = mo.CountInv("WW_SelectedRecipe");

        String hdr     = WeirdWestHandler.RegionTitleFor(mn) .. " [" .. timeStr .. "] USD " .. cash;
        String matLine = String.Format("WD:%d IR:%d SV:%d BR:%d SG:%d SH:%d", wood, iron, silver, brim, herbs, shards);
        String kitLine = String.Format("[B]BAR:%d [N]CMP:%d [H]SLV:%d SVR:%d [M]MAP", bkit, ckit, salve, slvr);
        String recLine = "[K/J] " .. WW_Crafting.RecipeLabel(rIdx);

        Screen.Dim(Color(18, 11, 7), 0.68, 12, 42, 316, 66);
        Screen.DrawText(fnt, Font.CR_GOLD,   18, 46, hdr,     DTA_CleanNoMove, false);
        Screen.DrawText(fnt, Font.CR_TAN,    18, 60, matLine, DTA_CleanNoMove, false);
        Screen.DrawText(fnt, Font.CR_CREAM,  18, 74, kitLine, DTA_CleanNoMove, false);
        Screen.DrawText(fnt, Font.CR_ORANGE, 18, 89, recLine, DTA_CleanNoMove, false);

        // 3. Center-Top Region Entry Banner (Blood West / Dark Souls atmosphere!)
        if (h && h.bannerTics > 0)
        {
            int bw = 420;
            int bx = (sw - bw) / 2;
            Screen.Dim(Color(16, 9, 6), 0.72, bx, 118, bw, 44);
            Screen.DrawText(fnt, Font.CR_GOLD, bx + 16, 126, h.bannerTitle, DTA_CleanNoMove, false);
            Screen.DrawText(fnt, Font.CR_TAN,  bx + 16, 143, h.bannerSub,   DTA_CleanNoMove, false);
        }

        // 4. Contextual [E] Interaction Prompt (clean lower-center pill)
        String prompt = FindNearbyPrompt(mo);
        if (prompt.Length() > 0)
        {
            int pw = 460;
            int px = (sw - pw) / 2;
            int py = sh - 118;
            Screen.Dim(Color(18, 11, 7), 0.72, px, py, pw, 22);
            Screen.DrawText(fnt, Font.CR_YELLOW, px + 14, py + 5, prompt, DTA_CleanNoMove, false);
        }

        // 5. Action Toast Notification (crafting, mining, bounties, NPC dialogue)
        if (h && h.toastTics > 0 && h.toastMsg.Length() > 0)
        {
            int tw = 560;
            int tx = (sw - tw) / 2;
            int ty = sh - 146;
            Screen.Dim(Color(24, 14, 9), 0.76, tx, ty, tw, 22);
            Screen.DrawText(fnt, Font.CR_WHITE, tx + 12, ty + 5, h.toastMsg, DTA_CleanNoMove, false);
        }

        // 6. Toggleable [M] Weird West Frontier Journal / World Map Overlay
        if (mo.CountInv("WW_ShowJournal") > 0)
        {
            int jw = 500, jh = 250;
            int jx = (sw - jw) / 2;
            int jy = (sh - jh) / 2;
            Screen.Dim(Color(18, 12, 8), 0.88, jx, jy, jw, jh);
            int y = jy + 12;
            Screen.DrawText(fnt, Font.CR_GOLD, jx + 16, y, "=== THE WEIRD WEST — FRONTIER JOURNAL ([M] Close) ===", DTA_CleanNoMove, false); y += 22;

            Screen.DrawText(fnt, Font.CR_ORANGE, jx + 16, y, "INTERCONNECTED REGIONS (Cluster 10 Persistent Hub):", DTA_CleanNoMove, false); y += 15;
            Screen.DrawText(fnt, mo.CountInv("WW_Disc_Town")     ? Font.CR_GREEN : Font.CR_GRAY, jx + 24, y, "  WW01 Dustwater Crossing (Hub: Sheriff, Trader, Workbench, Stash)", DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Disc_Badlands") ? Font.CR_GREEN : Font.CR_GRAY, jx + 24, y, "  WW02 Redbone Badlands   (West Road: Timber, Iron, Outlaw Ridge)", DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Disc_Mine")     ? Font.CR_GREEN : Font.CR_GRAY, jx + 24, y, "  WW03 Blackvein Mine     (North Road: Silver, Brimstone, Rift Boss)", DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Disc_Cemetery") ? Font.CR_GREEN : Font.CR_GRAY, jx + 24, y, "  WW04 Weeping Cross      (East Road: Cemetery, Chapel, Cultists)", DTA_CleanNoMove, false); y += 20;

            Screen.DrawText(fnt, Font.CR_ORANGE, jx + 16, y, "UNLOCKABLE SHORTCUTS:", DTA_CleanNoMove, false); y += 15;
            Screen.DrawText(fnt, mo.CountInv("WW_Shortcut_Shaft") ? Font.CR_GREEN : Font.CR_RED, jx + 24, y, "  Canyon Vent Shaft (Badlands <-> Mine): " .. (mo.CountInv("WW_Shortcut_Shaft") ? "UNLOCKED" : "LOCKED"), DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Shortcut_Lift")  ? Font.CR_GREEN : Font.CR_RED, jx + 24, y, "  Dustwater Bluff Lift (Mine <-> Hub):   " .. (mo.CountInv("WW_Shortcut_Lift")  ? "UNLOCKED" : "LOCKED"), DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Shortcut_Crypt") ? Font.CR_GREEN : Font.CR_RED, jx + 24, y, "  Sunken Crypt Tunnel (Chapel <-> Mine): " .. (mo.CountInv("WW_Shortcut_Crypt") ? "UNLOCKED" : "LOCKED"), DTA_CleanNoMove, false); y += 20;

            Screen.DrawText(fnt, Font.CR_ORANGE, jx + 16, y, "FRONTIER BOUNTIES:", DTA_CleanNoMove, false); y += 15;
            Screen.DrawText(fnt, mo.CountInv("WW_Cleared_Outlaws") ? Font.CR_GREEN : Font.CR_TAN, jx + 24, y, "  Redbone Outlaw Ridge: " .. (mo.CountInv("WW_Cleared_Outlaws") ? "CLEARED" : "ACTIVE"), DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Cleared_Rift")    ? Font.CR_GREEN : Font.CR_TAN, jx + 24, y, "  Blackvein Sunken Rift: " .. (mo.CountInv("WW_Cleared_Rift")    ? "SEALED"  : "ACTIVE"), DTA_CleanNoMove, false); y += 14;
            Screen.DrawText(fnt, mo.CountInv("WW_Cleared_Chapel")  ? Font.CR_GREEN : Font.CR_TAN, jx + 24, y, "  Weeping Cross Chapel: " .. (mo.CountInv("WW_Cleared_Chapel")  ? "CLEANSED": "ACTIVE"), DTA_CleanNoMove, false);
        }
    }
}
