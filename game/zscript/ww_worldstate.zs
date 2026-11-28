// ============================================================================
// THE WEIRD WEST — Modular Persistent World State & Inventory Tokens
// ============================================================================
// All cross-region & Save/Load persistent player data is stored as native
// Inventory tokens on PlayerPawn. GZDoom automatically carries Inventory across
// Hub Cluster map transitions (`ChangeLevel`) AND serializes it in F5/F9 saves!

class WW_Token : Inventory
{
    Default
    {
        Inventory.MaxAmount 999;
        +INVENTORY.UNDROPPABLE
        +INVENTORY.KEEPDEPLETED
        +INVENTORY.HUBPOWER
        +INVENTORY.PERSISTENTPOWER
    }
}

// --- 6 Survival Materials ---
class WW_MatWood      : WW_Token {}
class WW_MatIron      : WW_Token {}
class WW_MatSilver    : WW_Token {}
class WW_MatBrimstone : WW_Token {}
class WW_MatHerbs     : WW_Token {}
class WW_MatShard     : WW_Token {}

// --- Crafted Consumables & Construction Kits ---
class WW_SalveKit     : WW_Token { Default { Inventory.MaxAmount 20; } }
class WW_BarricadeKit : WW_Token { Default { Inventory.MaxAmount 15; } }
class WW_CampfireKit  : WW_Token { Default { Inventory.MaxAmount 10; } }
class WW_SilverRounds : WW_Token { Default { Inventory.MaxAmount 120; } }
class WW_OccultRelic  : WW_Token { Default { Inventory.MaxAmount 10; } }

// --- Persistent Frontier Stash Storage (Accessible at Dustwater Stash Chest) ---
class WW_StashWood      : WW_Token {}
class WW_StashIron      : WW_Token {}
class WW_StashSilver    : WW_Token {}
class WW_StashBrimstone : WW_Token {}
class WW_StashHerbs     : WW_Token {}
class WW_StashShard     : WW_Token {}

// --- World Progression, Region Discovery, Shortcuts & Bounties ---
class WW_BountyCash       : WW_Token { Default { Inventory.MaxAmount 99999; } }
class WW_SelectedRecipe   : WW_Token { Default { Inventory.MaxAmount 7; } }
class WW_ShowJournal      : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_DayPhase         : WW_Token { Default { Inventory.MaxAmount 3; } } // 0=High Noon, 1=Dusk, 2=Midnight, 3=Dawn

// Region discovery tokens
class WW_Disc_Town        : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Disc_Badlands    : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Disc_Mine        : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Disc_Cemetery    : WW_Token { Default { Inventory.MaxAmount 1; } }

// Dark-Souls-style unlockable shortcut flags
class WW_Shortcut_Shaft   : WW_Token { Default { Inventory.MaxAmount 1; } } // WW02 <-> WW03 Canyon Vent Shaft
class WW_Shortcut_Lift    : WW_Token { Default { Inventory.MaxAmount 1; } } // WW03 <-> WW01 Dustwater Bluff Lift
class WW_Shortcut_Crypt   : WW_Token { Default { Inventory.MaxAmount 1; } } // WW04 <-> WW03 Sunken Crypt Crack

// Regional boss / territory clear bounties
class WW_Cleared_Outlaws  : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Cleared_Rift     : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Cleared_Chapel   : WW_Token { Default { Inventory.MaxAmount 1; } }

// Paid-out flags so Sheriff Harlan rewards each bounty once
class WW_Paid_Outlaws     : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Paid_Rift        : WW_Token { Default { Inventory.MaxAmount 1; } }
class WW_Paid_Chapel      : WW_Token { Default { Inventory.MaxAmount 1; } }

// ============================================================================
// CORE WEIRD WEST WORLD & EVENT HANDLER
// ============================================================================
class WeirdWestHandler : EventHandler
{
    String toastMsg;
    int toastTics;
    String bannerTitle;
    String bannerSub;
    int bannerTics;
    int dayTickCounter;
    int outlawCampCheckTics;
    int lastUseTriggerTic;
    bool prevUseDown;
    bool isWeirdWestMap;

    static void Notify(String msg, int tics = 115)
    {
        let h = WeirdWestHandler(EventHandler.Find("WeirdWestHandler"));
        if (h)
        {
            h.toastMsg = msg;
            h.toastTics = tics;
        }
    }

    static void ShowBanner(String title, String sub, int tics = 140)
    {
        let h = WeirdWestHandler(EventHandler.Find("WeirdWestHandler"));
        if (h)
        {
            h.bannerTitle = title;
            h.bannerSub = sub;
            h.bannerTics = tics;
        }
    }

    clearscope static bool IsWWMapName(String mn)
    {
        return (mn ~== "WW01" || mn ~== "WW02" || mn ~== "WW03" || mn ~== "WW04");
    }

    clearscope static String RegionTitleFor(String mn)
    {
        if (mn ~== "WW01") return "DUSTWATER CROSSING";
        if (mn ~== "WW02") return "REDBONE BADLANDS";
        if (mn ~== "WW03") return "BLACKVEIN MINE & SUNKEN HOLLOW";
        if (mn ~== "WW04") return "WEEPING CROSS CEMETERY";
        return Level.LevelName;
    }

    clearscope static String RegionSubFor(String mn)
    {
        if (mn ~== "WW01") return "Frontier Hub Settlement  |  Safe Haven";
        if (mn ~== "WW02") return "Open Desert Wilderness  |  Outlaw Territory";
        if (mn ~== "WW03") return "Silver Shafts & Eldritch Depths  |  Extreme Danger";
        if (mn ~== "WW04") return "Ruined Chapel & Burial Grounds  |  Supernatural Dread";
        return "";
    }

    override void WorldLoaded(WorldEvent e)
    {
        String mn = Level.MapName;
        isWeirdWestMap = IsWWMapName(mn);
        if (!isWeirdWestMap) return;

        ShowBanner(RegionTitleFor(mn), RegionSubFor(mn), 140);
        ApplyDayLight();
    }

    override void PlayerEntered(PlayerEvent e)
    {
        isWeirdWestMap = IsWWMapName(Level.MapName);
        if (!isWeirdWestMap) return;
        let p = players[e.PlayerNumber];
        if (!p || !p.mo) return;

        // Grant starter frontier survival kit on first entry into The Weird West
        if (p.mo.CountInv("WW_Disc_Town") == 0 && p.mo.CountInv("WW_Disc_Badlands") == 0
            && p.mo.CountInv("WW_Disc_Mine") == 0 && p.mo.CountInv("WW_Disc_Cemetery") == 0)
        {
            p.mo.GiveInventory("WW_MatWood", 2);
            p.mo.GiveInventory("WW_MatIron", 1);
            p.mo.GiveInventory("WW_MatBrimstone", 1);
            p.mo.GiveInventory("WW_SalveKit", 1);
            p.mo.GiveInventory("WW_BountyCash", 50);
        }

        String mn = Level.MapName;
        if (mn ~== "WW01" && p.mo.CountInv("WW_Disc_Town") == 0)     p.mo.GiveInventory("WW_Disc_Town", 1);
        if (mn ~== "WW02" && p.mo.CountInv("WW_Disc_Badlands") == 0) p.mo.GiveInventory("WW_Disc_Badlands", 1);
        if (mn ~== "WW03" && p.mo.CountInv("WW_Disc_Mine") == 0)     p.mo.GiveInventory("WW_Disc_Mine", 1);
        if (mn ~== "WW04" && p.mo.CountInv("WW_Disc_Cemetery") == 0) p.mo.GiveInventory("WW_Disc_Cemetery", 1);

        // Sync physical shortcut barriers if already unlocked from another region
        SyncShortcutGates(p.mo);
    }

    void SyncShortcutGates(Actor mo)
    {
        if (!mo) return;
        ThinkerIterator it = ThinkerIterator.Create("WW_ShortcutGate");
        WW_ShortcutGate gate;
        while ((gate = WW_ShortcutGate(it.Next())) != null)
        {
            gate.RefreshState(mo);
        }
    }

    // Subtle Survivalism-inspired Outdoor (tag 0) Day/Dusk lighting cycle — keeps interiors (tag >= 1) warmly lit!
    void ApplyDayLight()
    {
        String mn = Level.MapName;
        if (mn ~== "WW03") return; // Subterranean mine keeps static eerie lighting

        let p = players[0];
        int phase = (p && p.mo) ? p.mo.CountInv("WW_DayPhase") : 0;
        int targetLight = 192;
        if (mn ~== "WW04")
        {
            // Cemetery is always moody dusk/moonlit
            targetLight = (phase == 2) ? 116 : 136;
        }
        else
        {
            if (phase == 0) targetLight = 200;      // High Noon
            else if (phase == 1) targetLight = 164; // Frontier Dusk
            else if (phase == 2) targetLight = 128; // Weird Night
            else targetLight = 176;                 // Desert Dawn
        }

        for (int i = 0; i < Level.Sectors.Size(); i++)
        {
            Sector sec = Level.Sectors[i];
            if (sec.GetTexture(Sector.ceiling) == skyflatnum && sec.lightlevel >= 110)
            {
                sec.SetLightLevel(targetLight);
            }
        }
    }

    void TryProximityUse(Actor mo)
    {
        if (!mo || Level.maptime <= lastUseTriggerTic + 4) return;

        Actor best = null;
        double bestScore = 132.0;
        ThinkerIterator it = ThinkerIterator.Create("Actor");
        Actor a;
        while ((a = Actor(it.Next())) != null)
        {
            if (a == mo) continue;
            bool isInteractive = (
                a is "WW_ResourceNode" || a is "WW_Workbench" || a is "WW_StashChest" ||
                a is "WW_TrailSign" || a is "WW_ShortcutGate" || a is "WW_FriendlyNPC" ||
                a is "WW_LoreNote" || a is "WW_PlacedBarricade" || a is "WW_PlacedCampfire"
            );
            if (!isInteractive) continue;
            if (a is "WW_ResourceNode" && WW_ResourceNode(a).depleted) continue;

            double d = mo.Distance3D(a);
            if (d > 128.0) continue;

            double angDiff = abs(Actor.DeltaAngle(mo.angle, mo.AngleTo(a)));
            double score = d + (angDiff * 0.35);
            if ((angDiff < 110.0 || d <= 86.0) && score < bestScore)
            {
                bestScore = score;
                best = a;
            }
        }
        if (best)
        {
            lastUseTriggerTic = Level.maptime;
            best.Used(mo);
        }
    }

    override void WorldTick()
    {
        if (!isWeirdWestMap) return;
        if (toastTics > 0) toastTics--;
        if (bannerTics > 0) bannerTics--;

        // Generous frontier [E] (+use) interaction using our own edge detector
        // (p0.oldbuttons is already updated by PlayerThink before WorldTick!)
        let p0 = players[0];
        if (p0 && p0.mo)
        {
            bool useNow = ((p0.cmd.buttons & BT_USE) != 0);
            if (useNow && !prevUseDown)
            {
                TryProximityUse(p0.mo);
            }
            prevUseDown = useNow;
        }

        // Gentle frontier day/night progression (~90s per phase — subtle, never pitch black)
        dayTickCounter++;
        if (dayTickCounter >= 35 * 90)
        {
            dayTickCounter = 0;
            let p = players[0];
            if (p && p.mo)
            {
                int cur = p.mo.CountInv("WW_DayPhase");
                int nxt = (cur + 1) % 4;
                p.mo.TakeInventory("WW_DayPhase", 10);
                if (nxt > 0) p.mo.GiveInventory("WW_DayPhase", nxt);
                ApplyDayLight();
            }
        }

        // Check Outlaw Ridge territory clearance on WW02 every 2 seconds
        outlawCampCheckTics++;
        if (outlawCampCheckTics >= 70)
        {
            outlawCampCheckTics = 0;
            CheckTerritoryBounties();
        }
    }

    void CheckTerritoryBounties()
    {
        let p = players[0];
        if (!p || !p.mo) return;
        String mn = Level.MapName;

        if (mn ~== "WW02" && p.mo.CountInv("WW_Cleared_Outlaws") == 0)
        {
            int alive = 0;
            ThinkerIterator it = ThinkerIterator.Create("Actor");
            Actor a;
            while ((a = Actor(it.Next())) != null)
            {
                if (a.bIsMonster && !a.bFriendly && a.Health > 0) alive++;
            }
            if (alive == 0)
            {
                p.mo.GiveInventory("WW_Cleared_Outlaws", 1);
                p.mo.A_StartSound("misc/i_pkup", CHAN_AUTO, CHANF_UI, 0.85);
                Notify("BOUNTY COMPLETE: Redbone Outlaw Ridge Cleared! Report to Sheriff Harlan.", 180);
            }
        }
    }

    // Silvered Occult Rounds bonus damage against Weird West supernatural creatures!
    override void WorldThingDamaged(WorldEvent e)
    {
        if (!isWeirdWestMap || !e.Thing || !e.DamageSource) return;
        if (!e.Thing.bIsMonster || e.Thing.bFriendly) return;
        if (!(e.DamageSource is "PlayerPawn")) return;
        if (e.Damage <= 0 || e.DamageType == 'SilverBonus') return;

        if (e.DamageSource.CountInv("WW_SilverRounds") > 0)
        {
            Name cls = e.Thing.GetClassName();
            bool isSupernatural = (
                cls == 'UndeadPriest' || cls == 'UndeadHunter' || cls == 'Thrall' ||
                cls == 'Nightshade' || cls == 'TorturedSoul' || cls == 'Shade' ||
                cls == 'WW_RiftGuardian' || cls == 'WW_CursedPreacher'
            );
            if (isSupernatural)
            {
                e.DamageSource.TakeInventory("WW_SilverRounds", 1);
                e.Thing.DamageMobj(e.DamageSource, e.DamageSource, max(18, e.Damage), 'SilverBonus');
            }
        }
    }

    override void WorldThingDied(WorldEvent e)
    {
        if (!isWeirdWestMap || !e.Thing) return;
        let p = players[0];
        if (!p || !p.mo) return;
        Name cls = e.Thing.GetClassName();

        if (cls == 'WW_RiftGuardian' && p.mo.CountInv("WW_Cleared_Rift") == 0)
        {
            p.mo.GiveInventory("WW_Cleared_Rift", 1);
            p.mo.GiveInventory("WW_MatShard", 3);
            p.mo.GiveInventory("WW_OccultRelic", 1);
            p.mo.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.9);
            Notify("ELDRITCH RIFT SEALED! +3 Eldritch Shards & Rift Relic! Return to Dustwater.", 200);
        }
        else if (cls == 'WW_CursedPreacher' && p.mo.CountInv("WW_Cleared_Chapel") == 0)
        {
            p.mo.GiveInventory("WW_Cleared_Chapel", 1);
            p.mo.GiveInventory("WW_MatShard", 2);
            p.mo.GiveInventory("WW_OccultRelic", 1);
            p.mo.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.9);
            Notify("WEEPING CROSS CLEANSED! Cursed Preacher Banished! +2 Shards & Bell Relic.", 200);
        }
        else if (cls == 'UndeadPriest' || cls == 'Nightshade' || cls == 'TorturedSoul' || cls == 'Thrall')
        {
            // Supernatural foes occasionally drop an Eldritch Shard or Silver
            if (Random(0, 2) == 0)
            {
                p.mo.GiveInventory("WW_MatShard", 1);
                Notify("Recovered +1 Eldritch Shard from banished horror.", 75);
            }
        }
    }

    override void NetworkProcess(ConsoleEvent e)
    {
        let p = players[e.Player];
        if (!p || !p.mo) return;
        let mo = p.mo;

        if (e.Name == "ww_recipe_next")
        {
            int cur = mo.CountInv("WW_SelectedRecipe");
            int nxt = (cur + 1) % 8;
            mo.TakeInventory("WW_SelectedRecipe", 10);
            if (nxt > 0) mo.GiveInventory("WW_SelectedRecipe", nxt);
            mo.A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.5);
            Notify("Recipe: " .. WW_Crafting.RecipeLabel(nxt), 90);
        }
        else if (e.Name == "ww_craft")
        {
            int idx = (e.Args[0] > 0) ? (e.Args[0] - 1) : mo.CountInv("WW_SelectedRecipe");
            WW_Crafting.TryCraft(mo, idx);
        }
        else if (e.Name == "ww_build_barricade")
        {
            WW_Construction.TryBuildBarricade(mo);
        }
        else if (e.Name == "ww_build_campfire")
        {
            WW_Construction.TryBuildCampfire(mo);
        }
        else if (e.Name == "ww_use_salve")
        {
            if (mo.CountInv("WW_SalveKit") <= 0)
            {
                Notify("No Frontier Salve! Gather 2 Desert Sage and press [J] to craft.", 95);
            }
            else if (mo.Health >= 100)
            {
                Notify("Health already full!", 65);
            }
            else
            {
                mo.TakeInventory("WW_SalveKit", 1);
                mo.GiveBody(40, 100);
                mo.A_StartSound("misc/i_pkup", CHAN_AUTO, CHANF_UI, 0.8);
                Notify("Applied Frontier Salve (+40 HP).", 85);
            }
        }
        else if (e.Name == "ww_journal")
        {
            if (mo.CountInv("WW_ShowJournal") > 0) mo.TakeInventory("WW_ShowJournal", 1);
            else mo.GiveInventory("WW_ShowJournal", 1);
            mo.A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.45);
        }
        else if (e.Name == "ww_travel")
        {
            // Args: [0]=destMapNum (1..4), [1]=travelPos (0..4)
            int dest = e.Args[0];
            int pos = e.Args[1];
            String nextMap = "WW01";
            if (dest == 2) nextMap = "WW02";
            else if (dest == 3) nextMap = "WW03";
            else if (dest == 4) nextMap = "WW04";
            Level.ChangeLevel(nextMap, pos, CHANGELEVEL_NOINTERMISSION);
        }
        else if (e.Name == "ww_diag")
        {
            // Count live world objects on current map for deterministic browser persistence QA!
            int veins = 0, depleted = 0, barricades = 0, campfires = 0;
            ThinkerIterator it = ThinkerIterator.Create("Actor");
            Actor a;
            while ((a = Actor(it.Next())) != null)
            {
                if (a is "WW_ResourceNode")
                {
                    if (WW_ResourceNode(a).depleted) depleted++;
                    else veins++;
                }
                else if (a is "WW_PlacedBarricade" && a.Health > 0) barricades++;
                else if (a is "WW_PlacedCampfire") campfires++;
            }
            String mn = Level.MapName;
            Console.Printf(
                "[WW_DIAG] MAP=%s POS=%d,%d HP=%d WOOD=%d IRON=%d SILVER=%d BRIM=%d HERB=%d SHARD=%d " ..
                "BKIT=%d CKIT=%d SALVE=%d SLVRND=%d CASH=%d STASHW=%d " ..
                "SC_SHAFT=%d SC_LIFT=%d SC_CRYPT=%d CL_OUT=%d CL_RIFT=%d CL_CHAP=%d " ..
                "NODES=%d DEPL=%d BARR=%d CAMP=%d",
                mn, int(mo.pos.x), int(mo.pos.y), mo.Health,
                mo.CountInv("WW_MatWood"), mo.CountInv("WW_MatIron"), mo.CountInv("WW_MatSilver"),
                mo.CountInv("WW_MatBrimstone"), mo.CountInv("WW_MatHerbs"), mo.CountInv("WW_MatShard"),
                mo.CountInv("WW_BarricadeKit"), mo.CountInv("WW_CampfireKit"), mo.CountInv("WW_SalveKit"),
                mo.CountInv("WW_SilverRounds"), mo.CountInv("WW_BountyCash"), mo.CountInv("WW_StashWood"),
                mo.CountInv("WW_Shortcut_Shaft"), mo.CountInv("WW_Shortcut_Lift"), mo.CountInv("WW_Shortcut_Crypt"),
                mo.CountInv("WW_Cleared_Outlaws"), mo.CountInv("WW_Cleared_Rift"), mo.CountInv("WW_Cleared_Chapel"),
                veins, depleted, barricades, campfires
            );
        }
    }
}
