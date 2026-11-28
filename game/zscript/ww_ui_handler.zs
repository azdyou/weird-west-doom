// ============================================================================
// THE WEIRD WEST — Unified Interactive UI, Grid Inventory (Deus Ex + iAssist),
// 2-Pane Safe-Zone Stash, Graphical Workbench Crafting, Fallout NV Dialogue &
// Barter, Kenshi World State Engine, Physical Road Travel & Eschaton HUD!
// ============================================================================

enum EWWUiMode
{
    WWUI_NONE = 0,
    WWUI_INVENTORY = 1,
    WWUI_STASH = 2,
    WWUI_WORKBENCH = 3,
    WWUI_DIALOGUE = 4,
    WWUI_BARTER = 5,
    WWUI_JOURNAL = 6
};

class WW_MasterHandler : EventHandler
{
    // Active UI modal state
    int uiMode;
    int invCursor;         // 0..35 in satchel
    int stashCursor;       // 0..35 in safe-zone stash
    int invFilterCat;      // 0..6 (All, Weapons, Ammo, Aid, Materials, Kits, Quest)
    bool stashPaneRight;   // false=Satchel, true=Stash
    int craftCursor;       // 0..11 recipe index
    string stationTitle;

    // NPC Dialogue & Barter state
    int activeNpcId;
    int dlgStage;
    string dlgSpeaker;
    string dlgBody;
    string dlgOpt[4];
    int barterCursor;

    // Live interaction & edge detection
    bool prevUseDown;
    string nearPrompt;
    int travelCooldown;
    bool deputiesSpawned;
    int lastSeamlessZone;

    // ---- Seamless Biome Detection inside Contiguous WW01 Open World ----
    static clearscope int GetSeamlessZone(double x, double y)
    {
        // Zone 2: Black Hollow Mine, Electric-Blue Rift Cavern & Underground Drainage Tunnel
        if ((x >= 1024 && y >= 256) || (x >= 1184 && y > -1472 && y < 256)) return 2;
        // Zone 1: Redbone Canyon, Pine Ridge & Outlaw Stockade (North Frontier)
        if (y > 880 && x < 1024) return 1;
        // Zone 3: Weeping Cross Cemetery & Gothic Church (South Frontier)
        if (y < -880 && x > -1152 && x < 1184) return 3;
        // Zone 0: Dustwater Crossing Hub & Western/Eastern Prairie Trails
        return 0;
    }

    static clearscope string GetSeamlessRegionTitle(string m, double x, double y)
    {
        string u = m.MakeUpper();
        if (u != "WW01") return GetRegionTitle(m);
        if (x >= 1664 && y >= 640 && y <= 1360) return "Black Hollow - Occult Rift Cavern";
        int z = GetSeamlessZone(x, y);
        if (z == 1) return "Redbone Canyon & Pine Ridge";
        if (z == 2) return "Black Hollow Mine & Rift";
        if (z == 3) return "Weeping Cross Cemetery & Church";
        if (x < -900 && abs(y) < 420) return "Sunrise Wagon Trail (West -> MF01)";
        if (x >  900 && y < -360 && y > -880) return "Rio Lobo Border Trail (East -> MF04)";
        return "Dustwater Crossing (Seamless Frontier)";
    }

    // ---- Map Helpers ----
    static clearscope bool IsWWMapName(string m)
    {
        string u = m.MakeUpper();
        return u.Left(2) == "WW" || u.Left(2) == "MF";
    }

    static clearscope string GetRegionTitle(string m)
    {
        string u = m.MakeUpper();
        if (u == "WW01") return "Dustwater Crossing (Frontier Hub)";
        if (u == "WW02") return "Redbone Canyon & Pine Ridge";
        if (u == "WW03") return "Black Hollow Mine & Rift Cavern";
        if (u == "WW04") return "Weeping Cross Cemetery";
        if (u == "MF01") return "Sunrise (The Magnificent Five I)";
        if (u == "MF02") return "Tempio Del Diablo (The Magnificent Five II)";
        if (u == "MF03") return "Chaco Canyon (The Magnificent Five III)";
        if (u == "MF04") return "Assault On Rio Lobo (The Magnificent Five IV)";
        if (u == "MF05") return "Corbucci — Black Hand Burt (The Magnificent Five V)";
        return u;
    }

    // ---- Player Init & Map Entry ----
    override void PlayerEntered(PlayerEvent e)
    {
        if (e.PlayerNumber < 0 || !playeringame[e.PlayerNumber]) return;
        let mo = players[e.PlayerNumber].mo;
        if (!mo || !IsWWMapName(Level.MapName)) return;

        let st = WW_PlayerState.Get(mo);
        if (st) st.MarkMapDiscovered(Level.MapName);

        // Give our 3 signature Weird West tools/weapons so Slots 2/8/9 work cleanly!
        if (!mo.FindInventory("WW_Peacekeeper")) mo.GiveInventory("WW_Peacekeeper", 1);
        if (!mo.FindInventory("WW_WoodAxe"))     mo.GiveInventory("WW_WoodAxe", 1);
        if (!mo.FindInventory("WW_MiningPickaxe")) mo.GiveInventory("WW_MiningPickaxe", 1);

        uiMode = WWUI_NONE;
        travelCooldown = 50;
        deputiesSpawned = false;

        ApplyKenshiWorldStateToMap(mo);
    }

    void ApplyKenshiWorldStateToMap(Actor mo)
    {
        let st = WW_PlayerState.Get(mo);
        if (!st) return;
        st.RecalcTownProsperity();
        string u = Level.MapName.MakeUpper();

        // KENSHI WORLD STATE CONSEQUENCE 1: Dustwater Crossing upgrades as bosses fall!
        if (u == "WW01" && !deputiesSpawned && st.townProsperity >= 1)
        {
            deputiesSpawned = true;
            // Spawn patrolling Sheriff Deputies along Main Street!
            Actor.Spawn("WW_TownDeputy", (-180, 120, 0));
            if (st.townProsperity >= 2)
                Actor.Spawn("WW_TownDeputy", (180, -140, 0));
            if (st.townProsperity >= 3)
            {
                Actor.Spawn("WW_TownDeputy", (0, 260, 0));
                st.Toast("KENSHI WORLD STATE: Dustwater Crossing is LIBERATED! Deputies patrol Main Street.", 160);
            }
            else
            {
                st.Toast(String.Format("KENSHI WORLD STATE: Dustwater is now %s — Deputies on patrol!", st.GetTownStateName()), 140);
            }
        }
        // KENSHI WORLD STATE CONSEQUENCE 2: Killing Redbone Jack collapses half the canyon outlaw garrison!
        if (u == "WW02" && st.bossRedboneDead > 0)
        {
            ThinkerIterator it = ThinkerIterator.Create("MF_Outlaw");
            Actor a;
            int thinned = 0;
            while ((a = Actor(it.Next())) != null)
            {
                if ((thinned % 2) == 0 && a.health > 0) a.Destroy();
                thinned++;
            }
            st.Toast("KENSHI WORLD STATE: Redbone Jack is dead — canyon outlaw presence is weakened!", 130);
        }
    }

    // ---- Kenshi World State Boss & Enemy Death Tracking ----
    override void WorldThingDied(WorldEvent e)
    {
        if (!e.Thing || !IsWWMapName(Level.MapName)) return;
        let p0 = players[consoleplayer].mo;
        if (!p0) return;
        let st = WW_PlayerState.Get(p0);
        if (!st) return;

        string cls = e.Thing.GetClassName();
        if (cls == "WW_RedboneBoss")
        {
            st.bossRedboneDead = 1;
            st.repTown += 25;
            st.repOutlaws -= 40;
            st.RecalcTownProsperity();
            st.GrantXP(110);
            st.Toast("BOUNTY COMPLETE: Redbone Jack SLAIN! Return to Sheriff Vance (USD 75) — Canyon patrols weakened!", 180);
        }
        else if (cls == "WW_RiftGuardian")
        {
            st.bossRiftDead = 1;
            st.repMiners += 35;
            st.repTown += 20;
            st.AddItem(WWI_RIFT_RELIC, 1);
            st.RecalcTownProsperity();
            st.GrantXP(150);
            st.Toast("BOUNTY COMPLETE: Rift Guardian DESTROYED! Obtained Rift Relic — Miners rejoice!", 180);
        }
        else if (cls == "WW_CursedPreacher")
        {
            st.bossPreacherDead = 1;
            st.repTown += 30;
            st.repOccult -= 50;
            st.AddItem(WWI_CRYPT_KEY, 1);
            st.RecalcTownProsperity();
            st.GrantXP(140);
            st.Toast("BOUNTY COMPLETE: Cursed Preacher BANISHED! Crypt Key acquired & Weeping Cross freed!", 180);
        }
        else if (cls == "MF_BlackHandBurt")
        {
            st.bossBurtDead = 1;
            st.repTown += 50;
            st.repOutlaws = -100;
            st.RecalcTownProsperity();
            st.GrantXP(250);
            st.Toast("LEGENDARY VICTORY: BLACK HAND BURT DEFEATED! The Magnificent Five frontier is LIBERATED!", 220);
        }
        else if (cls.Left(3) == "MF_")
        {
            st.outlawKills++;
            st.dollars += 5;
            st.GrantXP(14);
        }
        else if (cls.Left(3) == "WW_" && e.Thing.bIsMonster && !e.Thing.bFriendly)
        {
            st.horrorKills++;
            st.dollars += 8;
            st.GrantXP(18);
        }
    }

    // ---- Keyboard Input Interception (Modal UI + Gameplay Hotkeys) ----
    override bool InputProcess(InputEvent e)
    {
        if (!IsWWMapName(Level.MapName)) return false;
        if (menuactive != Menu.Off) return false;
        if (e.Type != InputEvent.Type_KeyDown) return false;

        int ch = e.KeyChar;
        int sc = e.KeyScan;
        // Convert uppercase ASCII A-Z (65..90) to lowercase (97..122)
        if (ch >= 65 && ch <= 90) ch += 32;

        // Global UI Toggle Keys ('i'=105, 'j'=106)
        if (ch == 105)
        {
            EventHandler.SendNetworkEvent("ww_ui:toggle_inv");
            return true;
        }
        if (ch == 106)
        {
            EventHandler.SendNetworkEvent("ww_ui:toggle_journal");
            return true;
        }

        // Gameplay-only hotkeys ('f'=102, 'g'=103, 'v'=118)
        if (uiMode == WWUI_NONE)
        {
            if (ch == 102) { EventHandler.SendNetworkEvent("ww_act:quickloot"); return true; }
            if (ch == 103) { EventHandler.SendNetworkEvent("ww_act:cycle_ammo"); return true; }
            if (ch == 118) { EventHandler.SendNetworkEvent("ww_act:place_kit"); return true; }
            return false;
        }

        // ---- Modal UI is OPEN: consume ONLY modal keys cleanly! ----
        if (sc == InputEvent.Key_Escape || sc == InputEvent.Key_Backspace || ch == 27 || ch == 8 || ch == 127)
        {
            EventHandler.SendNetworkEvent("ww_ui:close");
            return true;
        }
        if (sc == InputEvent.Key_UpArrow || ch == 119) { EventHandler.SendNetworkEvent("ww_ui:up"); return true; }      // 'w'
        if (sc == InputEvent.Key_DownArrow || ch == 115) { EventHandler.SendNetworkEvent("ww_ui:down"); return true; }  // 's'
        if (sc == InputEvent.Key_LeftArrow || ch == 97) { EventHandler.SendNetworkEvent("ww_ui:left"); return true; }   // 'a'
        if (sc == InputEvent.Key_RightArrow || ch == 100) { EventHandler.SendNetworkEvent("ww_ui:right"); return true; }// 'd'
        if (sc == InputEvent.Key_Enter || ch == 13 || ch == 117 || ch == 101) { EventHandler.SendNetworkEvent("ww_ui:confirm"); return true; } // Enter/'u'/'e'
        if (sc == InputEvent.Key_Tab || ch == 9) { EventHandler.SendNetworkEvent("ww_ui:tab"); return true; }
        if (ch == 120) { EventHandler.SendNetworkEvent("ww_ui:drop"); return true; }         // 'x'
        if (ch == 112) { EventHandler.SendNetworkEvent("ww_ui:split"); return true; }        // 'p'
        if (ch == 111) { EventHandler.SendNetworkEvent("ww_ui:sort"); return true; }         // 'o'
        if (ch == 113) { EventHandler.SendNetworkEvent("ww_ui:deposit_mats"); return true; } // 'q'
        if (ch == 98)  { EventHandler.SendNetworkEvent("ww_ui:barter_buy"); return true; }   // 'b'
        if (ch == 99)  { EventHandler.SendNetworkEvent("ww_ui:barter_sell"); return true; }  // 'c'
        if (ch >= 49 && ch <= 54) // '1'..'6'
        {
            EventHandler.SendNetworkEvent(String.Format("ww_ui:num:%d", ch - 48));
            return true;
        }
        return false;
    }

    // ---- Playsim Command Handler ----
    override void NetworkProcess(ConsoleEvent e)
    {
        if (!playeringame[e.Player]) return;
        let mo = players[e.Player].mo;
        if (!mo) return;
        let st = WW_PlayerState.Get(mo);
        if (!st) return;

        string nm = e.Name;
        if (nm == "ww_ui:close")
        {
            uiMode = WWUI_NONE;
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            return;
        }
        if (nm == "ww_ui:toggle_inv")
        {
            uiMode = (uiMode == WWUI_INVENTORY) ? WWUI_NONE : WWUI_INVENTORY;
            stashPaneRight = false;
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            return;
        }
        if (nm == "ww_ui:toggle_journal")
        {
            uiMode = (uiMode == WWUI_JOURNAL) ? WWUI_NONE : WWUI_JOURNAL;
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            return;
        }
        if (nm == "ww_act:quickloot")
        {
            DoQuickLoot(mo, st);
            return;
        }
        if (nm == "ww_act:cycle_ammo")
        {
            st.selectedAmmoType = (st.selectedAmmoType % 3) + 1;
            string an = (st.selectedAmmoType == 1) ? ".45 Lead" : (st.selectedAmmoType == 2 ? "Silver Bullets" : "Consecrated Salt");
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            st.Toast(String.Format("Peacekeeper Load Type -> %s (press [R] to load chamber-by-chamber)", an), 90);
            return;
        }
        if (nm == "ww_act:place_kit")
        {
            PlaceFirstKitInInventory(mo, st);
            return;
        }
        // Direct console helpers for automated testing & quick station access
        if (nm == "ww_open:stash")     { uiMode = WWUI_STASH; stashPaneRight = false; return; }
        if (nm == "ww_open:workbench") { uiMode = WWUI_WORKBENCH; stationTitle = "FRONTIER CRAFTING WORKBENCH"; return; }
        if (nm == "ww_open:sheriff")   { OpenDialogue(mo, st, WWNPC_SHERIFF); return; }
        if (nm == "ww_open:ada")       { OpenDialogue(mo, st, WWNPC_ADA); return; }
        if (nm == "ww_open:barter")    { activeNpcId = WWNPC_ADA; uiMode = WWUI_BARTER; barterCursor = 0; return; }
        if (nm.Left(8) == "ww_face:")  { mo.Angle = nm.Mid(8).ToInt(); mo.Pitch = 0; return; }
        if (nm == "ww_test:kill_redbone")
        {
            st.bossRedboneDead = 1; st.repTown += 25; st.RecalcTownProsperity();
            st.Toast("KENSHI STATE UPDATED: Redbone Jack defeated — Town Prosperity upgraded!", 140);
            return;
        }
        if (nm == "ww_test:kill_burt")
        {
            st.bossBurtDead = 1; st.repTown += 50; st.RecalcTownProsperity();
            st.Toast("KENSHI STATE UPDATED: Black Hand Burt defeated — Frontier Liberated!", 140);
            return;
        }

        // ---- Modal Navigation & Actions ----
        if (uiMode == WWUI_INVENTORY || uiMode == WWUI_STASH)
        {
            HandleInventoryInput(mo, st, nm);
        }
        else if (uiMode == WWUI_WORKBENCH)
        {
            HandleWorkbenchInput(mo, st, nm);
        }
        else if (uiMode == WWUI_DIALOGUE)
        {
            HandleDialogueInput(mo, st, nm);
        }
        else if (uiMode == WWUI_BARTER)
        {
            HandleBarterInput(mo, st, nm);
        }
    }

    // ---- Fallout NV iAssist Context Quick Loot ([F]) ----
    void DoQuickLoot(Actor mo, WW_PlayerState st)
    {
        ThinkerIterator it = ThinkerIterator.Create("WW_WorldPickup");
        Actor a;
        int grabbed = 0;
        while ((a = Actor(it.Next())) != null)
        {
            if (a.Distance3D(mo) <= 200)
            {
                let wp = WW_WorldPickup(a);
                if (wp && st.AddItem(wp.wwItemId, max(1, wp.wwQty)))
                {
                    grabbed += max(1, wp.wwQty);
                    wp.Destroy();
                }
            }
        }
        // Also harvest nearby sage herbs!
        ThinkerIterator hit = ThinkerIterator.Create("WW_HerbBush");
        while ((a = Actor(hit.Next())) != null)
        {
            if (a.Distance3D(mo) <= 160)
            {
                let hb = WW_HerbBush(a);
                if (hb && !hb.picked)
                {
                    hb.picked = true;
                    st.AddItem(WWI_DESERT_HERB, 2);
                    grabbed += 2;
                    hb.Destroy();
                }
            }
        }
        if (grabbed > 0)
        {
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast(String.Format("iAssist Quick Loot: Gathered %d nearby items into Satchel!", grabbed), 95);
        }
        else
        {
            st.Toast("iAssist Quick Loot: No loose items within reach.", 55);
        }
    }

    // ---- Place Buildable Camp Structure from Kit ----
    bool PlaceStructureKit(Actor mo, WW_PlayerState st, int itemId)
    {
        string cls = "";
        string label = "";
        if (itemId == WWI_KIT_CAMPFIRE)  { cls = "WW_Campfire";  label = "Frontier Campfire"; }
        else if (itemId == WWI_KIT_WORKBENCH) { cls = "WW_Workbench"; label = "Crafting Workbench"; }
        else if (itemId == WWI_KIT_STASH)     { cls = "WW_StashChest"; label = "Safe-Zone Stash Chest"; }
        else if (itemId == WWI_KIT_BARRICADE) { cls = "WW_Barricade"; label = "Spiked Timber Barricade"; }
        else if (itemId == WWI_KIT_BEDROLL)   { cls = "WW_Bedroll";   label = "Canvas Bedroll"; }
        if (cls == "") return false;
        if (!st.RemoveItem(itemId, 1)) return false;

        Vector3 pos = mo.Pos + (cos(mo.angle) * 76, sin(mo.angle) * 76, 0);
        let built = Actor.Spawn(cls, pos);
        if (built)
        {
            built.angle = mo.angle + 180;
            st.structuresBuilt++;
            st.GrantXP(20);
            mo.A_StartSound("ww/build/wood", CHAN_BODY);
            st.Toast(String.Format("Built %s! Approach and press [E] to use.", label), 110);
            return true;
        }
        return false;
    }

    void PlaceFirstKitInInventory(Actor mo, WW_PlayerState st)
    {
        for (int i = 0; i < WW_INV_SLOTS; i++)
        {
            int id = st.invId[i];
            if (id >= WWI_KIT_CAMPFIRE && id <= WWI_KIT_BEDROLL)
            {
                PlaceStructureKit(mo, st, id);
                return;
            }
        }
        st.Toast("No Camp Structure Kit in Satchel — craft one at a Workbench!", 85);
    }

    // ---- Inventory & 2-Pane Stash Input Logic ----
    void HandleInventoryInput(Actor mo, WW_PlayerState st, string nm)
    {
        int cols = 6;
        int cur = stashPaneRight ? stashCursor : invCursor;

        if (nm == "ww_ui:left")  cur = (cur % cols == 0) ? cur + cols - 1 : cur - 1;
        else if (nm == "ww_ui:right") cur = (cur % cols == cols - 1) ? cur - cols + 1 : cur + 1;
        else if (nm == "ww_ui:up")    cur = (cur - cols + WW_INV_SLOTS) % WW_INV_SLOTS;
        else if (nm == "ww_ui:down")  cur = (cur + cols) % WW_INV_SLOTS;
        else if (nm == "ww_ui:tab" && uiMode == WWUI_STASH)
        {
            stashPaneRight = !stashPaneRight;
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            return;
        }
        else if (nm.Left(10) == "ww_ui:num:")
        {
            int n = nm.Mid(10).ToInt();
            invFilterCat = (n == 1) ? WWCAT_ALL : min(WWCAT_QUEST, n - 1);
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            return;
        }
        else if (nm == "ww_ui:sort")
        {
            st.SortAndStackInventory();
            if (uiMode == WWUI_STASH) st.SortAndStackStash();
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            st.Toast("Sorted & stacked items by category!", 75);
            return;
        }
        else if (nm == "ww_ui:split" && !stashPaneRight)
        {
            if (st.SplitSlot(invCursor))
            {
                mo.A_StartSound("ww/ui/click", CHAN_UI);
                st.Toast("Split stack into two inventory slots!", 75);
            }
            return;
        }
        else if (nm == "ww_ui:deposit_mats" && uiMode == WWUI_STASH)
        {
            int moved = st.DepositAllMaterialsToStash();
            mo.A_StartSound("ww/loot", CHAN_UI);
            st.Toast(String.Format("iAssist Store Materials: Deposited %d resource units into Shared Stash!", moved), 100);
            return;
        }
        else if (nm == "ww_ui:drop" && !stashPaneRight)
        {
            int id = st.invId[invCursor];
            if (id != WWI_NONE && WW_ItemDB.GetCategory(id) != WWCAT_WEAPONS && WW_ItemDB.GetCategory(id) != WWCAT_QUEST)
            {
                int dropQty = 1;
                st.invQty[invCursor] -= dropQty;
                if (st.invQty[invCursor] <= 0) { st.invId[invCursor] = WWI_NONE; st.invQty[invCursor] = 0; }
                Vector3 pos = mo.Pos + (cos(mo.angle) * 52, sin(mo.angle) * 52, 16);
                let p = WW_WorldPickup(Actor.Spawn(WW_ItemDB.GetPickupClass(id), pos));
                if (p) { p.wwItemId = id; p.wwQty = dropQty; p.vel = (cos(mo.angle) * 2.5, sin(mo.angle) * 2.5, 2.5); }
                mo.A_StartSound("ww/ui/click", CHAN_UI);
                st.Toast(String.Format("Dropped 1x %s on the ground.", WW_ItemDB.GetName(id)), 80);
            }
            return;
        }
        else if (nm == "ww_ui:confirm")
        {
            if (uiMode == WWUI_STASH)
            {
                // Transfer selected stack between Satchel <-> Shared Stash!
                if (!stashPaneRight)
                {
                    int id = st.invId[invCursor];
                    int q = st.invQty[invCursor];
                    if (id != WWI_NONE && WW_ItemDB.GetCategory(id) != WWCAT_WEAPONS)
                    {
                        if (st.AddStash(id, q))
                        {
                            st.invId[invCursor] = WWI_NONE; st.invQty[invCursor] = 0;
                            mo.A_StartSound("ww/loot", CHAN_UI);
                            st.Toast(String.Format("Stored %dx %s in Safe-Zone Shared Stash.", q, WW_ItemDB.GetName(id)), 85);
                        }
                    }
                }
                else
                {
                    int id = st.stashId[stashCursor];
                    int q = st.stashQty[stashCursor];
                    if (id != WWI_NONE && st.AddItem(id, q))
                    {
                        st.stashId[stashCursor] = WWI_NONE; st.stashQty[stashCursor] = 0;
                        mo.A_StartSound("ww/loot", CHAN_UI);
                        st.Toast(String.Format("Retrieved %dx %s into Satchel.", q, WW_ItemDB.GetName(id)), 85);
                    }
                }
            }
            else
            {
                UseOrEquipSlot(mo, st, invCursor);
            }
            return;
        }

        if (stashPaneRight) stashCursor = cur;
        else invCursor = cur;
        mo.A_StartSound("ww/ui/click", CHAN_UI);
    }

    void UseOrEquipSlot(Actor mo, WW_PlayerState st, int slot)
    {
        int id = st.invId[slot];
        if (id == WWI_NONE) return;

        if (id == WWI_PEACEKEEPER)
        {
            mo.A_SelectWeapon("WW_Peacekeeper");
            uiMode = WWUI_NONE;
            st.Toast("Equipped Eschaton Peacekeeper .45!", 80);
        }
        else if (id == WWI_WOODAXE)
        {
            mo.A_SelectWeapon("WW_WoodAxe");
            uiMode = WWUI_NONE;
            st.Toast("Equipped Woodcutter's Axe! Swing at standing Pine/Oak/Juniper/Dead trees.", 95);
        }
        else if (id == WWI_PICKAXE)
        {
            mo.A_SelectWeapon("WW_MiningPickaxe");
            uiMode = WWUI_NONE;
            st.Toast("Equipped Miner's Pickaxe! Swing at Iron, Silver & Coal veins.", 95);
        }
        else if (id == WWI_AMMO_LEAD || id == WWI_AMMO_SILVER || id == WWI_AMMO_SALT)
        {
            st.selectedAmmoType = (id == WWI_AMMO_LEAD) ? 1 : (id == WWI_AMMO_SILVER ? 2 : 3);
            st.Toast(String.Format("Selected %s for Peacekeeper cylinder loading [R].", WW_ItemDB.GetName(id)), 90);
        }
        else if (id == WWI_SNAKE_OIL)
        {
            mo.GiveBody(35, 100);
            st.RemoveItem(id, 1);
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast("Drank Snake Oil Tonic (+35 HP)!", 85);
        }
        else if (id == WWI_ROAST_RATION)
        {
            mo.GiveBody(45, 100);
            mo.GiveInventory("ArmorBonus", 15);
            st.RemoveItem(id, 1);
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast("Ate Roast Turkey Ration (+45 HP, +15 Armor)!", 85);
        }
        else if (id == WWI_WHISKEY)
        {
            mo.GiveBody(20, 100);
            mo.GiveInventory("ArmorBonus", 15);
            st.RemoveItem(id, 1);
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast("Drank Roy's Whiskey (+20 HP, +15 Armor)!", 85);
        }
        else if (id == WWI_DESERT_HERB)
        {
            mo.GiveBody(10, 100);
            st.RemoveItem(id, 1);
            st.Toast("Chewed Redbone Sage (+10 HP).", 70);
        }
        else if (id == WWI_GOLD_BAG)
        {
            st.dollars += 30;
            st.RemoveItem(id, 1);
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast("Opened Gold Pouch (+USD 30 added to frontier purse)!", 85);
        }
        else if (id >= WWI_KIT_CAMPFIRE && id <= WWI_KIT_BEDROLL)
        {
            uiMode = WWUI_NONE;
            PlaceStructureKit(mo, st, id);
        }
    }

    // ---- Workbench Crafting Input Logic (iAssist pulls from Stash in Dustwater!) ----
    void HandleWorkbenchInput(Actor mo, WW_PlayerState st, string nm)
    {
        int cnt = WW_RecipeDB.Count();
        if (nm == "ww_ui:up")   craftCursor = (craftCursor - 1 + cnt) % cnt;
        else if (nm == "ww_ui:down") craftCursor = (craftCursor + 1) % cnt;
        else if (nm == "ww_ui:confirm")
        {
            bool useStash = (Level.MapName.MakeUpper() == "WW01");
            int i1 = WW_RecipeDB.GetIng1(craftCursor);
            int q1 = WW_RecipeDB.GetQty1(craftCursor);
            int i2 = WW_RecipeDB.GetIng2(craftCursor);
            int q2 = WW_RecipeDB.GetQty2(craftCursor);
            bool ok1 = (i1 == WWI_NONE) || (st.CountWithStash(i1, useStash) >= q1);
            bool ok2 = (i2 == WWI_NONE) || (st.CountWithStash(i2, useStash) >= q2);
            if (!ok1 || !ok2)
            {
                mo.A_StartSound("ww/ui/click", CHAN_UI);
                st.Toast("Not enough materials! Chop trees [Slot 8] or mine ore veins [Slot 9].", 85);
                return;
            }
            if (i1 != WWI_NONE) st.RemoveWithStash(i1, q1, useStash);
            if (i2 != WWI_NONE) st.RemoveWithStash(i2, q2, useStash);
            int outId = WW_RecipeDB.GetOutItem(craftCursor);
            int outQ = WW_RecipeDB.GetOutQty(craftCursor);
            st.AddItem(outId, outQ);
            st.itemsCrafted++;
            st.GrantXP(15);
            mo.A_StartSound("ww/build/wood", CHAN_UI);
            st.Toast(String.Format("CRAFTED %dx %s! Materials consumed.", outQ, WW_ItemDB.GetName(outId)), 105);
            return;
        }
        mo.A_StartSound("ww/ui/click", CHAN_UI);
    }

    // ---- Fallout: New Vegas Branching Dialogue + Skill Checks + Barter ----
    void OpenDialogue(Actor mo, WW_PlayerState st, int npcId)
    {
        activeNpcId = npcId;
        dlgStage = 0;
        uiMode = WWUI_DIALOGUE;
        RefreshDialogueText(st);
        mo.A_StartSound("ww/ui/click", CHAN_UI);
    }

    void RefreshDialogueText(WW_PlayerState st)
    {
        if (activeNpcId == WWNPC_SHERIFF)
        {
            dlgSpeaker = "SHERIFF SILAS VANCE (Dustwater Marshal)";
            dlgBody = String.Format("Town State: %s | Purse: USD %d. Four threats choke this valley: Redbone Jack in the North Canyon, the Rift beast inside Black Hollow Mine, the Cursed Preacher in Weeping Cross, and Black Hand Burt out past Sunrise & Rio Lobo.", st.GetTownStateName(), st.dollars);
            dlgOpt[0] = "[1] Turn in completed Frontier Bounties (Redbone / Rift / Preacher / Black Hand Burt)";
            dlgOpt[1] = String.Format("[2] [Barter %d/35] Negotiate advance hazard pay & frontier ammo", st.skillBarter);
            dlgOpt[2] = "[3] Ask about physical roads to Redbone Canyon, Sunrise (MF01) & Rio Lobo (MF04)";
            dlgOpt[3] = "[4] Leave conversation";
        }
        else if (activeNpcId == WWNPC_ADA)
        {
            dlgSpeaker = "ADA HOLLOWAY (Blacksmith & Frontier Trader)";
            dlgBody = "My forge and workbench are open to any shooter keeping Dustwater standing. Bring me Silver Ore from Black Hollow and Coal, or browse my trade stock.";
            dlgOpt[0] = "[1] [BARTER] Open Ada's Blacksmith & Frontier Supply Shop (Buy / Sell)";
            dlgOpt[1] = String.Format("[2] [Guns %d/40] Ask for hand-cast Silver Bullets & revolver tuning", st.skillGuns);
            dlgOpt[2] = "[3] Open Ada's Crafting Workbench directly";
            dlgOpt[3] = "[4] Leave conversation";
        }
        else if (activeNpcId == WWNPC_DOC)
        {
            dlgSpeaker = "DOC HARLAN REED (Dustwater Sawbones)";
            dlgBody = "Still breathing? Good. Outlaws shoot lead, but the things crawling out of Weeping Cross tear the soul. I can patch you up for USD 15 or trade apothecary tonics.";
            dlgOpt[0] = "[1] Patch me up to 100% Health (USD 15)";
            dlgOpt[1] = "[2] [BARTER] Browse Apothecary Tonics & Supplies";
            dlgOpt[2] = String.Format("[3] [Survival %d/35] Exchange sage craft knowledge for free Snake Oil", st.skillSurvival);
            dlgOpt[3] = "[4] Leave conversation";
        }
        else if (activeNpcId == WWNPC_PREACHER)
        {
            dlgSpeaker = "PREACHER CALEB CROSS (Occult Scholar)";
            dlgBody = "The dead rose beneath Weeping Cross when the miners breached the blue rift in Black Hollow. Lead barely slows a Shade — load Silver or Consecrated Salt into your Peacekeeper!";
            dlgOpt[0] = String.Format("[1] [Lore %d/35] Study occult weaknesses (gain Consecrated Salt & XP)", st.skillLore);
            dlgOpt[1] = "[2] Ask about the secret crypt path from Weeping Cross to Tempio Del Diablo (MF02)";
            dlgOpt[2] = "[3] Offer Rift Relic for blessing & USD 150 reward";
            dlgOpt[3] = "[4] Leave conversation";
        }
        else
        {
            dlgSpeaker = "MINER JED COOPER (Black Hollow Prospector)";
            dlgBody = "Took my pickaxe out of Black Hollow just before that howling blue rift opened up. There's rich Iron, Coal, and Silver veins down in those shafts — take your Pickaxe [Slot 9]!";
            dlgOpt[0] = String.Format("[1] [Survival %d/35] Ask for secret Mine-to-Cemetery tunnel map & coal", st.skillSurvival);
            dlgOpt[1] = "[2] Ask how to mine ore veins & chop frontier trees";
            dlgOpt[2] = "[3] Trade 2 Iron Ore for USD 20 cash";
            dlgOpt[3] = "[4] Leave conversation";
        }
    }

    void HandleDialogueInput(Actor mo, WW_PlayerState st, string nm)
    {
        int choice = -1;
        if (nm == "ww_ui:num:1") choice = 0;
        else if (nm == "ww_ui:num:2") choice = 1;
        else if (nm == "ww_ui:num:3") choice = 2;
        else if (nm == "ww_ui:num:4" || nm == "ww_ui:confirm") choice = 3;
        if (choice < 0) return;

        if (choice == 3) { uiMode = WWUI_NONE; mo.A_StartSound("ww/ui/click", CHAN_UI); return; }

        if (activeNpcId == WWNPC_SHERIFF)
        {
            if (choice == 0)
            {
                int paid = 0;
                if (st.bossRedboneDead > 0 && !(st.bountyClaimedMask & 1)) { st.bountyClaimedMask |= 1; paid += 75; }
                if (st.bossRiftDead > 0 && !(st.bountyClaimedMask & 2))    { st.bountyClaimedMask |= 2; paid += 120; }
                if (st.bossPreacherDead > 0 && !(st.bountyClaimedMask & 4)){ st.bountyClaimedMask |= 4; paid += 100; }
                if (st.bossBurtDead > 0 && !(st.bountyClaimedMask & 8))    { st.bountyClaimedMask |= 8; paid += 250; }
                if (paid > 0)
                {
                    st.dollars += paid;
                    st.repTown += 20;
                    st.GrantXP(80);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = String.Format("Fine shooting, ranger! Paid out USD %d in frontier bounties. Dustwater is safer for it!", paid);
                }
                else
                {
                    dlgBody = "No unclaimed bounties yet. Ride North to Redbone Canyon, East into Black Hollow Mine, South to Weeping Cross, or West to Sunrise/Corbucci!";
                }
            }
            else if (choice == 1)
            {
                if (st.skillBarter >= 35 && !(st.intelFlags & 8))
                {
                    st.intelFlags |= 8;
                    st.dollars += 40;
                    st.AddItem(WWI_AMMO_LEAD, 12);
                    st.GrantXP(35);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "[BARTER SUCCEEDED!] Alright, sharp tongue — here's USD 40 advance and 12 .45 Lead cartridges. Put 'em to work!";
                }
                else if (st.intelFlags & 8) dlgBody = "I already fronted your hazard advance, ranger. Earn the rest on bounties!";
                else dlgBody = "[BARTER FAILED — Need 35] Can't spare town funds without proof you know trade.";
            }
            else if (choice == 2)
            {
                dlgBody = "No magic shortcuts here — walk the actual roads! NORTH gate leads to Redbone Canyon (WW02), SOUTH gate to Weeping Cross (WW04), WEST road to Sunrise (MF01), EAST pass to Rio Lobo & Corbucci (MF04/MF05).";
            }
        }
        else if (activeNpcId == WWNPC_ADA)
        {
            if (choice == 0) { uiMode = WWUI_BARTER; barterCursor = 0; mo.A_StartSound("ww/ui/click", CHAN_UI); return; }
            else if (choice == 1)
            {
                if (st.skillGuns >= 40 && !(st.intelFlags & 1))
                {
                    st.intelFlags |= 1;
                    st.AddItem(WWI_AMMO_SILVER, 6);
                    st.GrantXP(40);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "[GUNS SUCCEEDED!] You know single-action timing! Take 6 hand-cast Silver Bullets on the house — remember [G] switches ammo & [R] loads one chamber at a time.";
                }
                else dlgBody = "Your Peacekeeper's cylinder timing is crisp. Bring Silver Ore & Coal to my workbench anytime.";
            }
            else if (choice == 2) { uiMode = WWUI_WORKBENCH; stationTitle = "ADA'S BLACKSMITH WORKBENCH"; return; }
        }
        else if (activeNpcId == WWNPC_DOC)
        {
            if (choice == 0)
            {
                if (st.dollars >= 15)
                {
                    st.dollars -= 15;
                    mo.GiveBody(100, 100);
                    mo.A_StartSound("ww/loot", CHAN_UI);
                    dlgBody = "Stitched up tight and dosed with laudanum. You're back to 100% health!";
                }
                else dlgBody = "You're short of USD 15, friend. Sell some ore or claim a bounty first.";
            }
            else if (choice == 1) { uiMode = WWUI_BARTER; barterCursor = 0; return; }
            else if (choice == 2)
            {
                if (st.skillSurvival >= 35 && !(st.intelFlags & 16))
                {
                    st.intelFlags |= 16;
                    st.AddItem(WWI_SNAKE_OIL, 2);
                    st.GrantXP(35);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "[SURVIVAL SUCCEEDED!] You know Redbone Sage distillations! Take 2 bottles of Snake Oil Tonic.";
                }
                else dlgBody = "Keep harvesting Redbone Sage in the canyon — 2 Sage + 1 Coal brews Snake Oil at any campfire.";
            }
        }
        else if (activeNpcId == WWNPC_PREACHER)
        {
            if (choice == 0)
            {
                if (st.skillLore >= 35 && !(st.intelFlags & 4))
                {
                    st.intelFlags |= 4;
                    st.AddItem(WWI_AMMO_SALT, 8);
                    st.GrantXP(45);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "[LORE SUCCEEDED!] You see the veil between worlds. Take 8 Consecrated Salt Rounds — they stagger Shades and Demons cold.";
                }
                else dlgBody = "Guard your mind in Weeping Cross. Silver pierces bone; Salt scatters shadow.";
            }
            else if (choice == 1)
            {
                dlgBody = "Behind the Blighted Church in Weeping Cross (WW04), a stone crypt archway leads straight into Tempio Del Diablo (MF02)!";
            }
            else if (choice == 2)
            {
                if (st.RemoveItem(WWI_RIFT_RELIC, 1))
                {
                    st.dollars += 150;
                    st.GrantXP(100);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "Mercy above... you tore this from the Rift! Here is USD 150 from the church chest. The valley owes you its soul.";
                }
                else dlgBody = "Bring me the Rift Relic from the guardian inside Black Hollow Mine (WW03).";
            }
        }
        else
        {
            if (choice == 0)
            {
                if (st.skillSurvival >= 35 && !(st.intelFlags & 2))
                {
                    st.intelFlags |= 2;
                    st.AddItem(WWI_COAL, 3);
                    st.GrantXP(35);
                    mo.A_StartSound("ww/quest/up", CHAN_UI);
                    dlgBody = "[SURVIVAL SUCCEEDED!] Good eye! Inside Black Hollow Mine (WW03), the far east shaft cuts right under the hill into Weeping Cross Cemetery! Take 3 Coal too.";
                }
                else dlgBody = "Follow the iron mine rails deep into Black Hollow — the silver seams gleam pale blue.";
            }
            else if (choice == 1)
            {
                dlgBody = "Press [8] for your Woodcutter's Axe to fell Pine, Oak & Juniper trees. Press [9] for your Pickaxe to break Iron, Silver & Coal veins!";
            }
            else if (choice == 2)
            {
                if (st.RemoveItem(WWI_IRON_ORE, 2))
                {
                    st.dollars += 20;
                    mo.A_StartSound("ww/loot", CHAN_UI);
                    dlgBody = "Good rust-rich iron! Here's USD 20 hard frontier silver.";
                }
                else dlgBody = "Bring me at least 2 raw Iron Ore chunks from the canyon or mine.";
            }
        }
    }

    // ---- Frontier Barter Shop ----
    static clearscope int GetShopItem(int idx)
    {
        switch (idx)
        {
            case 0: return WWI_AMMO_LEAD;
            case 1: return WWI_AMMO_SILVER;
            case 2: return WWI_AMMO_SALT;
            case 3: return WWI_SNAKE_OIL;
            case 4: return WWI_ROAST_RATION;
            case 5: return WWI_KIT_CAMPFIRE;
            case 6: return WWI_KIT_WORKBENCH;
            case 7: return WWI_KIT_BARRICADE;
            case 8: return WWI_KIT_BEDROLL;
            case 9: return WWI_IRON_ORE;
            case 10: return WWI_SILVER_ORE;
            case 11: return WWI_TIMBER;
        }
        return WWI_AMMO_LEAD;
    }

    static clearscope int GetShopQty(int idx)
    {
        if (idx == 0) return 12;
        if (idx == 1 || idx == 2) return 6;
        return 1;
    }

    void HandleBarterInput(Actor mo, WW_PlayerState st, string nm)
    {
        int cnt = 12;
        if (nm == "ww_ui:up")   barterCursor = (barterCursor - 1 + cnt) % cnt;
        else if (nm == "ww_ui:down") barterCursor = (barterCursor + 1) % cnt;
        else if (nm == "ww_ui:confirm" || nm == "ww_ui:barter_buy")
        {
            int id = GetShopItem(barterCursor);
            int q = GetShopQty(barterCursor);
            int cost = max(4, WW_ItemDB.GetValue(id) * q);
            if (st.dollars >= cost)
            {
                st.dollars -= cost;
                st.AddItem(id, q);
                mo.A_StartSound("ww/loot", CHAN_UI);
                st.Toast(String.Format("BOUGHT %dx %s for USD %d!", q, WW_ItemDB.GetName(id), cost), 90);
            }
            else
            {
                mo.A_StartSound("ww/ui/click", CHAN_UI);
                st.Toast(String.Format("Need USD %d (you have USD %d).", cost, st.dollars), 75);
            }
            return;
        }
        else if (nm == "ww_ui:barter_sell")
        {
            int id = GetShopItem(barterCursor);
            int q = GetShopQty(barterCursor);
            int sellVal = max(2, (WW_ItemDB.GetValue(id) * q * 6) / 10);
            if (st.RemoveItem(id, q))
            {
                st.dollars += sellVal;
                mo.A_StartSound("ww/loot", CHAN_UI);
                st.Toast(String.Format("SOLD %dx %s for USD %d!", q, WW_ItemDB.GetName(id), sellVal), 90);
            }
            else
            {
                st.Toast(String.Format("You don't have %dx %s to sell.", q, WW_ItemDB.GetName(id)), 75);
            }
            return;
        }
        mo.A_StartSound("ww/ui/click", CHAN_UI);
    }

    // ---- WorldTick: Live Interaction Prompts, [E] Interact, Physical Road Transitions ----
    override void WorldTick()
    {
        if (!IsWWMapName(Level.MapName)) return;
        if (!playeringame[consoleplayer] || !players[consoleplayer].mo) return;
        let mo = players[consoleplayer].mo;
        let st = WW_PlayerState.Get(mo);
        if (!st) return;

        if (st.toastTimer > 0) st.toastTimer--;
        if (travelCooldown > 0) travelCooldown--;

        // Find closest WW_Interactable within 105 units
        WW_Interactable closest = null;
        double bestDist = 105.0;
        ThinkerIterator it = ThinkerIterator.Create("WW_Interactable");
        Actor a;
        while ((a = Actor(it.Next())) != null)
        {
            double d = a.Distance3D(mo);
            if (d < bestDist)
            {
                bestDist = d;
                closest = WW_Interactable(a);
            }
        }
        nearPrompt = closest ? closest.promptText : "";

        // Edge-triggered [E] (BT_USE) detection using dedicated prevUseDown
        bool useDown = (players[consoleplayer].cmd.buttons & BT_USE) != 0;
        if (useDown && !prevUseDown && uiMode == WWUI_NONE && closest)
        {
            InteractWith(mo, st, closest);
        }
        prevUseDown = useDown;

        // PHYSICAL WORLD TRAVEL — Walking through natural frontier roads, canyon passes,
        // mine entrances, and crypt tunnels (ZERO signpost teleporters!)
        if (travelCooldown == 0 && uiMode == WWUI_NONE)
        {
            CheckPhysicalRoadTransitions(mo, st);
        }
    }

    void InteractWith(Actor mo, WW_PlayerState st, WW_Interactable obj)
    {
        if (obj is "WW_TownNPC")
        {
            OpenDialogue(mo, st, WW_TownNPC(obj).npcId);
        }
        else if (obj is "WW_Workbench" || obj is "WW_Anvil" || obj is "WW_Campfire")
        {
            uiMode = WWUI_WORKBENCH;
            stationTitle = (obj is "WW_Campfire") ? "FRONTIER CAMPFIRE CRAFTING" :
                           (obj is "WW_Anvil" ? "BLACKSMITH ANVIL & FORGE" : "FRONTIER CRAFTING WORKBENCH");
            mo.A_StartSound("ww/ui/click", CHAN_UI);
        }
        else if (obj is "WW_StashChest")
        {
            WW_StashChest(obj).SetOpenVisual(true);
            uiMode = WWUI_STASH;
            stashPaneRight = false;
            mo.A_StartSound("ww/loot", CHAN_UI);
        }
        else if (obj is "WW_LootContainer")
        {
            WW_LootContainer(obj).OpenLoot(mo);
        }
        else if (obj is "WW_Bedroll")
        {
            WW_Bedroll(obj).RestPlayer(mo);
        }
        else if (obj is "WW_HerbBush")
        {
            WW_HerbBush(obj).Harvest(mo);
        }
        else if (obj is "WW_Signpost")
        {
            // SIGNPOSTS ONLY DISPLAY DIRECTIONS — ZERO TELEPORTATION!
            mo.A_StartSound("ww/ui/click", CHAN_UI);
            st.Toast(WW_Signpost(obj).GetDirections(), 200);
        }
        else if (obj is "WW_FrontierReturnArch")
        {
            travelCooldown = 60;
            st.Toast("Riding back along the Frontier Trail to Dustwater Crossing...", 90);
            Level.ChangeLevel("WW01", 0, CHANGELEVEL_NOINTERMISSION, -1);
        }
    }

    // ---- Physical Frontier Road / Canyon / Mine Mouth / Crypt Transitions ----
    void CheckPhysicalRoadTransitions(Actor mo, WW_PlayerState st)
    {
        string u = Level.MapName.MakeUpper();
        double x = mo.Pos.X;
        double y = mo.Pos.Y;

        if (u == "WW01")
        {
            // SEAMLESS CONTIGUOUS FRONTIER: Dustwater Crossing, Redbone Pine Ridge & Canyon,
            // Black Hollow Mountain Mine & Blue Rift, and Weeping Cross Cemetery & Gothic Church
            // are ALL physically connected in ONE seamless open world with ZERO loading screens!
            int z = GetSeamlessZone(x, y);
            if (z != lastSeamlessZone)
            {
                lastSeamlessZone = z;
                if (z >= 0 && z < 4 && (st.discoveredMapsMask & (1 << z)) == 0)
                {
                    st.discoveredMapsMask |= (1 << z);
                    st.GrantXP(25);
                    mo.A_StartSound("ww/quest/update", CHAN_UI);
                    st.Toast(String.Format("DISCOVERED SEAMLESS REGION: %s (+25 XP)", GetSeamlessRegionTitle(u, x, y)), 140);
                }
                else
                {
                    st.Toast(String.Format("Entered %s", GetSeamlessRegionTitle(u, x, y)), 85);
                }
            }
            // Far West Frontier Desert Trailhead -> Optional standalone DBP30 Campaign (MF01 Sunrise)
            if (x < -2500 && abs(y) < 260)
            {
                travelCooldown = 70;
                Level.ChangeLevel("MF01", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // Far East Frontier Border Pass -> Optional standalone DBP30 Assault On Rio Lobo (MF04)
            else if (x > 2500 && y > -820 && y < -380)
            {
                travelCooldown = 70;
                Level.ChangeLevel("MF04", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
        }
        else if (u == "WW02")
        {
            // South Road back to Dustwater Crossing (WW01)
            if (y < -1060 && abs(x) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW01", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // East Timbered Mine Mouth -> Black Hollow Mine (WW03)
            else if (x > 1040 && abs(y) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW03", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // West Red Gorge Pass -> DBP30 Chaco Canyon (MF03)
            else if (x < -1040 && abs(y) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("MF03", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // North High Pass -> DBP30 Corbucci / Black Hand Burt (MF05)
            else if (y > 1060 && abs(x) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("MF05", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
        }
        else if (u == "WW03")
        {
            // West Timbered Mine Exit -> Redbone Canyon (WW02)
            if (x < -940 && abs(y) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW02", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // East Deep Subterranean Shortcut Tunnel -> Weeping Cross Cemetery (WW04)
            else if (x > 1060 && abs(y) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW04", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
        }
        else if (u == "WW04")
        {
            // North Iron Gate -> Dustwater Crossing (WW01)
            if (y > 1020 && abs(x) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW01", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // South Crypt Archway -> DBP30 Tempio Del Diablo (MF02)
            else if (y < -1020 && abs(x) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("MF02", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
            // West Mine Drainage Tunnel -> Black Hollow Mine (WW03)
            else if (x < -980 && abs(y) < 220)
            {
                travelCooldown = 70;
                Level.ChangeLevel("WW03", 0, CHANGELEVEL_NOINTERMISSION, -1);
            }
        }
    }

    // ========================================================================
    // ========================================================================
    // RENDER OVERLAY — Red Dead-Inspired Decluttered Retro Western HUD
    // Clean open viewport: slim top-center compass & region header, compact
    // bottom-left purse plate, compact bottom-right brass 6-chamber cylinder,
    // and contextual-only prompts. All materials & keybinds live in [I]/[J] menus!
    // ========================================================================
    override void RenderOverlay(RenderEvent e)
    {
        if (!IsWWMapName(Level.MapName)) return;
        if (!playeringame[consoleplayer] || !players[consoleplayer].mo) return;
        let mo = players[consoleplayer].mo;
        let st = WW_PlayerState.Find(mo);
        if (!st) return;

        int sw = Screen.GetWidth();
        int sh = Screen.GetHeight();
        double sx = sw / 1280.0;
        double sy = sh / 720.0;

        // When a Modal UI is open, render ONLY the clean modal (no background HUD overlap!)
        if (uiMode != WWUI_NONE)
        {
            if (uiMode == WWUI_INVENTORY || uiMode == WWUI_STASH) DrawInventoryModal(st, sx, sy);
            else if (uiMode == WWUI_WORKBENCH) DrawWorkbenchModal(st, sx, sy);
            else if (uiMode == WWUI_DIALOGUE)  DrawDialogueModal(st, sx, sy);
            else if (uiMode == WWUI_BARTER)    DrawBarterModal(st, sx, sy);
            else if (uiMode == WWUI_JOURNAL)   DrawJournalModal(st, sx, sy);
            return;
        }

        // 1. Slim Top-Center Frontier Compass & Region Plate (below #topbar y=40, minimal footprint!)
        double ang = mo.Angle;
        while (ang < 0) ang += 360.0;
        while (ang >= 360.0) ang -= 360.0;
        string card = "E";
        if (ang >= 22.5 && ang < 67.5) card = "NE";
        else if (ang >= 67.5 && ang < 112.5) card = "N";
        else if (ang >= 112.5 && ang < 157.5) card = "NW";
        else if (ang >= 157.5 && ang < 202.5) card = "W";
        else if (ang >= 202.5 && ang < 247.5) card = "SW";
        else if (ang >= 247.5 && ang < 292.5) card = "S";
        else if (ang >= 292.5 && ang < 337.5) card = "SE";

        DrawBox(440, 40, 400, 26, sx, sy, 0x150F0B, 0.72, 0x9C7238);
        DrawTxt(454, 46, String.Format("[%s]  %s", card, GetSeamlessRegionTitle(Level.MapName, mo.Pos.X, mo.Pos.Y)), sx, sy, Font.CR_GOLD);

        // 2. Compact Bottom-Left Antique Purse & Rank Plate (tucked cleanly above GZDoom status bar)
        DrawBox(14, 520, 186, 44, sx, sy, 0x150F0B, 0.78, 0xA87C3D);
        DrawTxt(24, 527, String.Format("USD %d  LV.%d", st.dollars, st.playerLevel), sx, sy, Font.CR_GOLD);
        DrawTxt(24, 545, st.GetTownStateName(), sx, sy, Font.CR_TAN);

        // 3. Compact Bottom-Right Brass 6-Chamber Revolver Plate (NO mid-screen clutter, NO raw ore dump!)
        DrawRevolverHUD(st, sx, sy);

        // 4. Contextual Interaction Prompt & Temporary Toast Banner (appear ONLY when active)
        if (nearPrompt != "")
        {
            DrawBox(340, 566, 600, 28, sx, sy, 0x18110C, 0.84, 0xDC9F44);
            DrawTxt(354, 573, nearPrompt, sx, sy, Font.CR_YELLOW);
        }
        if (st.toastTimer > 0 && st.lastToast != "")
        {
            DrawBox(180, 600, 920, 26, sx, sy, 0x120D09, 0.86, 0xB48544);
            DrawTxt(194, 606, st.lastToast, sx, sy, Font.CR_CREAM);
        }
    }

    // ---- Drawing Primitives (Virtual 1280x720 scaled crisply to any canvas) ----
    ui void DrawBox(double x, double y, double w, double h, double sx, double sy, Color bg, double alpha, Color border)
    {
        int rx = int(x * sx), ry = int(y * sy), rw = int(w * sx), rh = int(h * sy);
        Screen.Dim(bg, alpha, rx, ry, rw, rh);
        Screen.Dim(border, 0.88, rx, ry, rw, max(1, int(2 * sy)));
        Screen.Dim(border, 0.88, rx, ry + rh - max(1, int(2 * sy)), rw, max(1, int(2 * sy)));
        Screen.Dim(border, 0.88, rx, ry, max(1, int(2 * sx)), rh);
        Screen.Dim(border, 0.88, rx + rw - max(1, int(2 * sx)), ry, max(1, int(2 * sx)), rh);
    }

    ui void DrawTxt(double x, double y, string s, double sx, double sy, int cr = Font.CR_WHITE)
    {
        Screen.DrawText(SmallFont, cr, int(x * sx), int(y * sy), s,
                        DTA_ScaleX, max(1.0, sx * 1.15), DTA_ScaleY, max(1.0, sy * 1.15));
    }

    ui void DrawIcon(string iconName, double x, double y, double sz, double sx, double sy)
    {
        if (iconName == "") return;
        TextureID tex = TexMan.CheckForTexture(iconName, TexMan.Type_Any);
        if (!tex.IsValid()) return;
        Screen.DrawTexture(tex, false, x * sx, y * sy,
                           DTA_DestWidth, int(sz * sx), DTA_DestHeight, int(sz * sy));
    }

    // ---- Compact Bottom-Right Brass 6-Chamber Revolver Plate (Red Dead-inspired minimal weapon readout) ----
    ui void DrawRevolverHUD(WW_PlayerState st, double sx, double sy)
    {
        DrawBox(1056, 466, 210, 68, sx, sy, 0x150F0B, 0.80, 0xB48540);

        // Compact 6-chamber revolving cylinder ring on left of plate
        double cx = 1094, cy = 500, rad = 19;
        for (int i = 0; i < 6; i++)
        {
            double ang = -90.0 + (i - st.cylIndex) * 60.0;
            double px = cx + cos(ang) * rad - 5;
            double py = cy + sin(ang) * rad - 5;
            int ch = st.chamber[i];
            Color cCol = 0x26201B; // 0 Empty
            if (ch == 1) cCol = 0xD8A236;      // Lead .45 brass
            else if (ch == 2) cCol = 0x8CE0FF; // Silver glowing
            else if (ch == 3) cCol = 0xC47CFF; // Consecrated Salt
            else if (ch == 4) cCol = 0x5E361E; // Spent casing
            Color rim = (i == st.cylIndex) ? (st.hammerCocked ? 0xFF4433 : 0xFFE878) : 0x6A5438;
            DrawBox(px, py, 11, 11, sx, sy, cCol, 0.95, rim);
        }

        string selName = (st.selectedAmmoType == 1) ? ".45 Lead" : (st.selectedAmmoType == 2 ? "Silver" : "Salt");
        int selCount = st.CountItem(st.selectedAmmoType == 1 ? WWI_AMMO_LEAD : (st.selectedAmmoType == 2 ? WWI_AMMO_SILVER : WWI_AMMO_SALT));
        DrawTxt(1132, 474, "PEACEKEEPER", sx, sy, Font.CR_GOLD);
        DrawTxt(1132, 493, String.Format("%s (%d)", selName, selCount), sx, sy, Font.CR_CREAM);
        DrawTxt(1132, 512, st.hammerCocked ? "COCKED" : "RESTING", sx, sy, st.hammerCocked ? Font.CR_RED : Font.CR_TAN);
    }

    // ---- REAL VISUAL GRID INVENTORY & 2-PANE SAFE-ZONE STASH UI ----
    ui void DrawInventoryModal(WW_PlayerState st, double sx, double sy)
    {
        bool isStash = (uiMode == WWUI_STASH);
        DrawBox(56, 86, 1168, 560, sx, sy, 0x120E0B, 0.94, 0xD29B47);

        string hdr = isStash
            ? "SAFE-ZONE SHARED STASH  <->  FRONTIER SATCHEL  (Blood West + Deus Ex + iAssist)"
            : "FRONTIER SATCHEL — VISUAL GRID INVENTORY  (Deus Ex 1-Slot Pack + iAssist)";
        DrawTxt(76, 98, hdr, sx, sy, Font.CR_GOLD);
        DrawTxt(940, 98, String.Format("Purse: USD %d  |  [ESC] Close", st.dollars), sx, sy, Font.CR_YELLOW);

        // Category Filter Tabs ([1]..[6])
        string tabs[6];
        tabs[0] = "[1] ALL"; tabs[1] = "[2] WEAPONS"; tabs[2] = "[3] AMMO";
        tabs[3] = "[4] AID"; tabs[4] = "[5] MATERIALS"; tabs[5] = "[6] KITS/QUEST";
        for (int t = 0; t < 6; t++)
        {
            bool active = (t == 0 && invFilterCat == WWCAT_ALL) || (t > 0 && invFilterCat == t);
            DrawBox(76 + t * 142, 124, 134, 24, sx, sy, active ? 0x4A3318 : 0x1E1712, 0.92, active ? 0xF0C060 : 0x6E5438);
            DrawTxt(84 + t * 142, 130, tabs[t], sx, sy, active ? Font.CR_YELLOW : Font.CR_TAN);
        }

        // Left Pane: 6x6 Player Satchel Grid (36 Slots!)
        DrawTxt(76, 158, stashPaneRight ? "PLAYER SATCHEL (36 Slots)" : "> PLAYER SATCHEL (ACTIVE — 36 Slots)", sx, sy, !stashPaneRight ? Font.CR_YELLOW : Font.CR_GRAY);
        for (int i = 0; i < WW_INV_SLOTS; i++)
        {
            int col = i % 6;
            int row = i / 6;
            double gx = 76 + col * 72;
            double gy = 180 + row * 66;
            int id = st.invId[i];
            int qty = st.invQty[i];
            bool matchCat = (invFilterCat == WWCAT_ALL) || (id != WWI_NONE && (WW_ItemDB.GetCategory(id) == invFilterCat || (invFilterCat == 5 && WW_ItemDB.GetCategory(id) >= WWCAT_KITS)));
            bool sel = (!stashPaneRight && i == invCursor);
            Color rim = sel ? 0xFFE66D : (id != WWI_NONE && matchCat ? 0x8F6B3E : 0x3D3024);
            Color fill = sel ? 0x3E2B16 : (matchCat ? 0x1E1711 : 0x130F0C);
            DrawBox(gx, gy, 66, 60, sx, sy, fill, 0.94, rim);
            if (id != WWI_NONE && matchCat)
            {
                DrawIcon(WW_ItemDB.GetIcon(id), gx + 15, gy + 6, 36, sx, sy);
                DrawTxt(gx + 38, gy + 42, String.Format("x%d", qty), sx, sy, Font.CR_WHITE);
            }
        }

        if (isStash)
        {
            // Right Pane: 6x6 Shared Safe-Zone Stash Grid!
            DrawTxt(544, 158, stashPaneRight ? "> SHARED SAFE-ZONE STASH (ACTIVE — Cross-Map Persistent)" : "SHARED SAFE-ZONE STASH (Press [TAB] to switch)", sx, sy, stashPaneRight ? Font.CR_YELLOW : Font.CR_GRAY);
            for (int i = 0; i < WW_STASH_SLOTS; i++)
            {
                int col = i % 6;
                int row = i / 6;
                double gx = 544 + col * 72;
                double gy = 180 + row * 66;
                int id = st.stashId[i];
                int qty = st.stashQty[i];
                bool sel = (stashPaneRight && i == stashCursor);
                Color rim = sel ? 0x7CE6FF : (id != WWI_NONE ? 0x628099 : 0x343B44);
                DrawBox(gx, gy, 66, 60, sx, sy, sel ? 0x1A2E3F : 0x141A21, 0.94, rim);
                if (id != WWI_NONE)
                {
                    DrawIcon(WW_ItemDB.GetIcon(id), gx + 15, gy + 6, 36, sx, sy);
                    DrawTxt(gx + 38, gy + 42, String.Format("x%d", qty), sx, sy, Font.CR_CYAN);
                }
            }
            // Mini Inspector at far right
            int sid = stashPaneRight ? st.stashId[stashCursor] : st.invId[invCursor];
            int sq  = stashPaneRight ? st.stashQty[stashCursor] : st.invQty[invCursor];
            DrawBox(988, 180, 218, 390, sx, sy, 0x1B140E, 0.92, 0xA87A3E);
            DrawTxt(1000, 192, "ITEM INSPECTOR", sx, sy, Font.CR_GOLD);
            if (sid != WWI_NONE)
            {
                DrawIcon(WW_ItemDB.GetIcon(sid), 1062, 218, 64, sx, sy);
                DrawTxt(1000, 294, WW_ItemDB.GetName(sid), sx, sy, Font.CR_YELLOW);
                DrawTxt(1000, 314, String.Format("Qty: %d | USD %d ea", sq, WW_ItemDB.GetValue(sid)), sx, sy, Font.CR_CREAM);
                DrawTxt(1000, 338, WW_ItemDB.GetDesc(sid).Left(32), sx, sy, Font.CR_TAN);
                DrawTxt(1000, 356, WW_ItemDB.GetDesc(sid).Mid(32, 32), sx, sy, Font.CR_TAN);
                DrawTxt(1000, 374, WW_ItemDB.GetDesc(sid).Mid(64, 32), sx, sy, Font.CR_TAN);
            }
            DrawTxt(76, 594, "[WASD/Arrows] Select  [TAB] Switch Pane  [ENTER] Transfer  [Q] iAssist Store All Materials  [O] Sort  [ESC] Close", sx, sy, Font.CR_YELLOW);
        }
        else
        {
            // Right Pane: Detailed Item Inspector & Actions Panel
            int sid = st.invId[invCursor];
            int sq  = st.invQty[invCursor];
            DrawBox(544, 180, 654, 390, sx, sy, 0x1B140E, 0.94, 0xA87A3E);
            DrawTxt(564, 194, "SELECTED ITEM DETAILS (Deus Ex 1-Slot Rule)", sx, sy, Font.CR_GOLD);
            if (sid != WWI_NONE)
            {
                DrawIcon(WW_ItemDB.GetIcon(sid), 566, 226, 84, sx, sy);
                DrawTxt(668, 232, WW_ItemDB.GetName(sid), sx, sy, Font.CR_YELLOW);
                DrawTxt(668, 254, String.Format("Category: %s   |   Max Stack: %d   |   Grid Size: 1 Slot",
                        WW_ItemDB.GetCatName(WW_ItemDB.GetCategory(sid)), WW_ItemDB.GetMaxStack(sid)), sx, sy, Font.CR_CREAM);
                DrawTxt(668, 276, String.Format("Carried Quantity: %d   |   Unit Value: USD %d   |   In Safe-Zone Stash: %d",
                        sq, WW_ItemDB.GetValue(sid), st.CountStash(sid)), sx, sy, Font.CR_TAN);
                string desc = WW_ItemDB.GetDesc(sid);
                DrawTxt(566, 330, desc.Left(62), sx, sy, Font.CR_WHITE);
                if (desc.Length() > 62) DrawTxt(566, 350, desc.Mid(62, 62), sx, sy, Font.CR_WHITE);
                if (desc.Length() > 124) DrawTxt(566, 370, desc.Mid(124, 62), sx, sy, Font.CR_WHITE);

                DrawBox(566, 412, 610, 134, sx, sy, 0x130E0A, 0.90, 0x7A5A32);
                DrawTxt(582, 424, "ITEM ACTIONS:", sx, sy, Font.CR_GOLD);
                DrawTxt(582, 448, "[ENTER / U]  Use / Equip / Place Camp Structure Kit", sx, sy, Font.CR_YELLOW);
                DrawTxt(582, 468, "[X]          Drop 1x Item Physically into World", sx, sy, Font.CR_CREAM);
                DrawTxt(582, 488, "[P]          Split Stack in Half into New Grid Slot", sx, sy, Font.CR_CREAM);
                DrawTxt(582, 508, "[O]          Auto-Sort & Stack All Items by Category", sx, sy, Font.CR_CREAM);
            }
            else
            {
                DrawTxt(566, 250, "Empty Satchel Slot. Chop standing trees [8], mine ore veins [9],", sx, sy, Font.CR_GRAY);
                DrawTxt(566, 272, "or press [F] in the world for iAssist Quick Loot!", sx, sy, Font.CR_GRAY);
            }
            DrawTxt(76, 594, "[WASD/Arrows] Move Cursor  [1-6] Category Tabs  [ENTER] Use/Equip  [X] Drop  [P] Split  [O] Sort  [ESC] Close", sx, sy, Font.CR_YELLOW);
        }

        if (st.lastToast != "")
            DrawTxt(76, 620, "Status: " .. st.lastToast, sx, sy, Font.CR_GREEN);
    }

    // ---- REAL INTERACTIVE GRAPHICAL WORKBENCH / CAMPFIRE CRAFTING UI ----
    ui void DrawWorkbenchModal(WW_PlayerState st, double sx, double sy)
    {
        bool useStash = (Level.MapName.MakeUpper() == "WW01");
        DrawBox(86, 86, 1108, 560, sx, sy, 0x130E0B, 0.94, 0xDC9E42);
        DrawTxt(108, 100, stationTitle .. (useStash ? "  (iAssist Linked to Safe-Zone Stash!)" : "  (Field Station)"), sx, sy, Font.CR_GOLD);
        DrawTxt(1020, 100, "[ESC] Close", sx, sy, Font.CR_YELLOW);

        // Recipe List (Left)
        for (int i = 0; i < WW_RecipeDB.Count(); i++)
        {
            double ry = 136 + i * 36;
            bool sel = (i == craftCursor);
            int i1 = WW_RecipeDB.GetIng1(i), q1 = WW_RecipeDB.GetQty1(i);
            int i2 = WW_RecipeDB.GetIng2(i), q2 = WW_RecipeDB.GetQty2(i);
            bool canCraft = ((i1 == WWI_NONE) || st.CountWithStash(i1, useStash) >= q1) &&
                            ((i2 == WWI_NONE) || st.CountWithStash(i2, useStash) >= q2);
            DrawBox(108, ry, 520, 32, sx, sy, sel ? 0x422E16 : 0x1D1611, 0.94, sel ? 0xFFE46A : (canCraft ? 0x628046 : 0x583E2E));
            DrawIcon(WW_ItemDB.GetIcon(WW_RecipeDB.GetOutItem(i)), 114, ry + 2, 28, sx, sy);
            DrawTxt(152, ry + 9, WW_RecipeDB.GetName(i), sx, sy, sel ? Font.CR_YELLOW : (canCraft ? Font.CR_WHITE : Font.CR_GRAY));
            DrawTxt(498, ry + 9, canCraft ? "[READY]" : "[NEED MATS]", sx, sy, canCraft ? Font.CR_GREEN : Font.CR_RED);
        }

        // Selected Recipe Blueprint & Required Materials (Right)
        int outId = WW_RecipeDB.GetOutItem(craftCursor);
        int i1 = WW_RecipeDB.GetIng1(craftCursor), q1 = WW_RecipeDB.GetQty1(craftCursor);
        int i2 = WW_RecipeDB.GetIng2(craftCursor), q2 = WW_RecipeDB.GetQty2(craftCursor);
        DrawBox(650, 136, 522, 434, sx, sy, 0x1B140E, 0.94, 0xA87A3E);
        DrawIcon(WW_ItemDB.GetIcon(outId), 674, 158, 76, sx, sy);
        DrawTxt(766, 166, WW_RecipeDB.GetName(craftCursor), sx, sy, Font.CR_YELLOW);
        DrawTxt(766, 190, "Station: " .. WW_RecipeDB.GetStationTag(craftCursor), sx, sy, Font.CR_TAN);
        string d = WW_ItemDB.GetDesc(outId);
        DrawTxt(674, 248, d.Left(50), sx, sy, Font.CR_CREAM);
        if (d.Length() > 50) DrawTxt(674, 268, d.Mid(50, 50), sx, sy, Font.CR_CREAM);

        DrawTxt(674, 312, "REQUIRED INGREDIENTS (Consumed on Craft):", sx, sy, Font.CR_GOLD);
        if (i1 != WWI_NONE)
        {
            int have1 = st.CountWithStash(i1, useStash);
            DrawIcon(WW_ItemDB.GetIcon(i1), 674, 340, 34, sx, sy);
            DrawTxt(718, 350, String.Format("%s :  %d / %d", WW_ItemDB.GetName(i1), have1, q1),
                    sx, sy, have1 >= q1 ? Font.CR_GREEN : Font.CR_RED);
        }
        if (i2 != WWI_NONE)
        {
            int have2 = st.CountWithStash(i2, useStash);
            DrawIcon(WW_ItemDB.GetIcon(i2), 674, 386, 34, sx, sy);
            DrawTxt(718, 396, String.Format("%s :  %d / %d", WW_ItemDB.GetName(i2), have2, q2),
                    sx, sy, have2 >= q2 ? Font.CR_GREEN : Font.CR_RED);
        }

        DrawBox(674, 468, 474, 42, sx, sy, 0x342412, 0.94, 0xF0C058);
        DrawTxt(736, 482, "PRESS [ENTER] TO CRAFT THIS ITEM", sx, sy, Font.CR_YELLOW);

        if (st.lastToast != "")
            DrawTxt(108, 606, "Result: " .. st.lastToast, sx, sy, Font.CR_GREEN);
    }

    // ---- FALLOUT: NEW VEGAS BRANCHING DIALOGUE UI ----
    ui void DrawDialogueModal(WW_PlayerState st, double sx, double sy)
    {
        DrawBox(120, 140, 1040, 460, sx, sy, 0x130E0A, 0.95, 0xDCA248);
        DrawTxt(148, 158, dlgSpeaker, sx, sy, Font.CR_GOLD);
        DrawTxt(890, 158, String.Format("Guns:%d Barter:%d Lore:%d Surv:%d",
                st.skillGuns, st.skillBarter, st.skillLore, st.skillSurvival), sx, sy, Font.CR_TAN);

        // NPC Speech box (wrapped cleanly across 3 lines)
        DrawBox(148, 192, 984, 128, sx, sy, 0x1D1610, 0.92, 0x7A5A32);
        DrawTxt(168, 210, dlgBody.Left(86), sx, sy, Font.CR_WHITE);
        if (dlgBody.Length() > 86)  DrawTxt(168, 236, dlgBody.Mid(86, 86), sx, sy, Font.CR_WHITE);
        if (dlgBody.Length() > 172) DrawTxt(168, 262, dlgBody.Mid(172, 86), sx, sy, Font.CR_WHITE);

        DrawTxt(148, 336, "CHOOSE YOUR RESPONSE (Press [1], [2], [3], or [4]):", sx, sy, Font.CR_YELLOW);
        for (int i = 0; i < 4; i++)
        {
            double oy = 364 + i * 48;
            DrawBox(148, oy, 984, 40, sx, sy, 0x221A12, 0.94, 0xA4783C);
            DrawTxt(168, oy + 12, dlgOpt[i], sx, sy, i == 3 ? Font.CR_GRAY : Font.CR_CREAM);
        }
    }

    // ---- FRONTIER BARTER / SHOP SCREEN ----
    ui void DrawBarterModal(WW_PlayerState st, double sx, double sy)
    {
        DrawBox(120, 96, 1040, 540, sx, sy, 0x130E0A, 0.95, 0xDCA248);
        DrawTxt(148, 112, "FRONTIER BARTER & TRADE EXCHANGE  (Fallout NV Barter)", sx, sy, Font.CR_GOLD);
        DrawTxt(930, 112, String.Format("Your Purse: USD %d", st.dollars), sx, sy, Font.CR_YELLOW);

        for (int i = 0; i < 12; i++)
        {
            int id = GetShopItem(i);
            int q = GetShopQty(i);
            int buyCost = max(4, WW_ItemDB.GetValue(id) * q);
            int sellVal = max(2, (buyCost * 6) / 10);
            bool sel = (i == barterCursor);
            double ry = 148 + i * 35;
            DrawBox(148, ry, 984, 31, sx, sy, sel ? 0x3D2A15 : 0x1C1510, 0.94, sel ? 0xFFE46A : 0x624B30);
            DrawIcon(WW_ItemDB.GetIcon(id), 156, ry + 2, 26, sx, sy);
            DrawTxt(194, ry + 8, String.Format("%dx %s", q, WW_ItemDB.GetName(id)), sx, sy, sel ? Font.CR_YELLOW : Font.CR_WHITE);
            DrawTxt(560, ry + 8, String.Format("Owned: %d", st.CountItem(id)), sx, sy, Font.CR_TAN);
            DrawTxt(720, ry + 8, String.Format("BUY: USD %d", buyCost), sx, sy, st.dollars >= buyCost ? Font.CR_GREEN : Font.CR_RED);
            DrawTxt(890, ry + 8, String.Format("SELL: USD %d", sellVal), sx, sy, Font.CR_CYAN);
        }
        DrawTxt(148, 586, "[W/S / Arrows] Select   [ENTER / B] Buy Item   [C] Sell Item   [ESC] Leave Shop", sx, sy, Font.CR_YELLOW);
        if (st.lastToast != "") DrawTxt(148, 610, st.lastToast, sx, sy, Font.CR_GREEN);
    }

    // ---- FRONTIER JOURNAL, KENSHI WORLD STATES & 9-MAP EXPLORATION ATLAS ([J]) ----
    ui void DrawJournalModal(WW_PlayerState st, double sx, double sy)
    {
        DrawBox(76, 86, 1128, 560, sx, sy, 0x120E0B, 0.95, 0xD8A24A);
        DrawTxt(100, 100, "FRONTIER JOURNAL — KENSHI WORLD STATES & INTERCONNECTED ATLAS", sx, sy, Font.CR_GOLD);
        DrawTxt(1020, 100, "[J / ESC] Close", sx, sy, Font.CR_YELLOW);

        // Left Column: Kenshi Factions & Active Bounties
        DrawBox(100, 136, 520, 232, sx, sy, 0x1A140E, 0.92, 0x8C6638);
        DrawTxt(118, 148, "KENSHI FACTION & TERRITORY WORLD STATES", sx, sy, Font.CR_GOLD);
        DrawTxt(118, 174, String.Format("Dustwater Town State : %s", st.GetTownStateName()), sx, sy, Font.CR_YELLOW);
        DrawTxt(118, 198, String.Format("Dustwater Settlers   : %+d   |  Black Hollow Miners: %+d", st.repTown, st.repMiners), sx, sy, Font.CR_CREAM);
        DrawTxt(118, 220, String.Format("Black Hand Outlaws   : %+d   |  Cursed Flock      : %+d", st.repOutlaws, st.repOccult), sx, sy, Font.CR_TAN);
        DrawTxt(118, 250, "HIGH-VALUE BOUNTY TARGETS (Killing alters world state!):", sx, sy, Font.CR_GOLD);
        DrawTxt(118, 274, String.Format("1. Redbone Jack (WW02)      : %s", st.bossRedboneDead > 0 ? "SLAIN (Canyon Weakened)" : "ALIVE (USD 75)"), sx, sy, st.bossRedboneDead > 0 ? Font.CR_GREEN : Font.CR_RED);
        DrawTxt(118, 294, String.Format("2. Rift Guardian (WW03)     : %s", st.bossRiftDead > 0 ? "DESTROYED (Mine Freed)" : "ALIVE (USD 120)"), sx, sy, st.bossRiftDead > 0 ? Font.CR_GREEN : Font.CR_RED);
        DrawTxt(118, 314, String.Format("3. Cursed Preacher (WW04)   : %s", st.bossPreacherDead > 0 ? "BANISHED (Church Freed)" : "ALIVE (USD 100)"), sx, sy, st.bossPreacherDead > 0 ? Font.CR_GREEN : Font.CR_RED);
        DrawTxt(118, 334, String.Format("4. Black Hand Burt (MF05)   : %s", st.bossBurtDead > 0 ? "DEFEATED (Frontier Liberated!)" : "ALIVE (USD 250)"), sx, sy, st.bossBurtDead > 0 ? Font.CR_GREEN : Font.CR_RED);

        // Survival & Skills Stats
        DrawBox(100, 384, 520, 236, sx, sy, 0x1A140E, 0.92, 0x8C6638);
        DrawTxt(118, 396, "FRONTIER SURVIVAL & GUNSLINGER RECORD", sx, sy, Font.CR_GOLD);
        DrawTxt(118, 424, String.Format("Level: %d (XP: %d/%d)   |   Purse: USD %d", st.playerLevel, st.xp, st.playerLevel * 120, st.dollars), sx, sy, Font.CR_YELLOW);
        DrawTxt(118, 448, String.Format("Skills -> Guns: %d  |  Barter: %d  |  Lore: %d  |  Survival: %d",
                st.skillGuns, st.skillBarter, st.skillLore, st.skillSurvival), sx, sy, Font.CR_CREAM);
        DrawTxt(118, 478, String.Format("Standing Trees Chopped : %d", st.treesChopped), sx, sy, Font.CR_GREEN);
        DrawTxt(118, 500, String.Format("Mineral Veins Mined    : %d", st.oresMined), sx, sy, Font.CR_CYAN);
        DrawTxt(118, 522, String.Format("Items Crafted          : %d   |   Camp Structures Built: %d", st.itemsCrafted, st.structuresBuilt), sx, sy, Font.CR_TAN);
        DrawTxt(118, 544, String.Format("Outlaws Slain          : %d   |   Occult Horrors Slain : %d", st.outlawKills, st.horrorKills), sx, sy, Font.CR_WHITE);
        DrawTxt(118, 574, "PHYSICAL TRAVEL ONLY: Walk the roads, canyon passes, mine mouths & crypts!", sx, sy, Font.CR_YELLOW);

        // Right Column: All 9 Interconnected Frontier Maps (WW01..WW04 + DBP30 MF01..MF05!)
        DrawBox(644, 136, 536, 484, sx, sy, 0x1A140E, 0.92, 0x8C6638);
        DrawTxt(662, 148, String.Format("FRONTIER TERRITORIES (%d / 9 DISCOVERED)", st.CountDiscoveredMaps()), sx, sy, Font.CR_GOLD);
        string mNames[9];
        mNames[0] = "WW01 — Dustwater Crossing (Hub Town: N/S/E/W Roads)";
        mNames[1] = "WW02 — Redbone Canyon & Pine Ridge (North of WW01)";
        mNames[2] = "WW03 — Black Hollow Mine & Rift (East of WW02)";
        mNames[3] = "WW04 — Weeping Cross Cemetery (South of WW01)";
        mNames[4] = "MF01 — Sunrise [DBP30 Map 1] (West Road of WW01)";
        mNames[5] = "MF02 — Tempio Del Diablo [DBP30 Map 2] (WW04 Crypt)";
        mNames[6] = "MF03 — Chaco Canyon [DBP30 Map 3] (WW02 West Pass)";
        mNames[7] = "MF04 — Assault On Rio Lobo [DBP30 Map 4] (WW01 East)";
        mNames[8] = "MF05 — Corbucci / Black Hand Burt [DBP30 Map 5] (WW02 N)";
        for (int b = 0; b < 9; b++)
        {
            bool disc = (st.discoveredMapsMask & (1 << b)) != 0;
            DrawTxt(662, 182 + b * 44, (disc ? "[DISCOVERED] " : "[UNDISCOVERED] "), sx, sy, disc ? Font.CR_GREEN : Font.CR_GRAY);
            DrawTxt(662, 200 + b * 44, mNames[b], sx, sy, disc ? Font.CR_WHITE : Font.CR_TAN);
        }
    }
}
