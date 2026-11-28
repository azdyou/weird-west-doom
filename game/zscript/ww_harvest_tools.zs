// ============================================================================
// THE WEIRD WEST — Real Standing Tree Chopping, Pickaxe Ore Mining,
// Wood-Chip & Rock-Shard Particles, and Guns of Eschaton Mechanical Revolver
// ============================================================================

// ---- Visual Wood-Chip & Rock-Spark Impact Debris Particles ----
class WW_WoodChip : Actor
{
    Default
    {
        Radius 3;
        Height 4;
        Scale 0.35;
        Gravity 0.65;
        +NOBLOCKMAP;
        +MISSILE;
        +DONTSPLASH;
        -NOGRAVITY;
    }
    States
    {
    Spawn:
        WWLO A 18;
        WWLO A 6 A_FadeOut(0.2);
        Loop;
    }
}

class WW_RockShard : Actor
{
    Default
    {
        Radius 3;
        Height 4;
        Scale 0.32;
        Gravity 0.75;
        +NOBLOCKMAP;
        +MISSILE;
        +DONTSPLASH;
        -NOGRAVITY;
    }
    States
    {
    Spawn:
        WWIO A 16;
        WWIO A 6 A_FadeOut(0.25);
        Loop;
    }
}

class WW_BrassCasing : Actor
{
    Default
    {
        Radius 2;
        Height 3;
        Scale 0.25;
        Gravity 0.8;
        +NOBLOCKMAP;
        +BOUNCEONFLOORS;
        BounceFactor 0.45;
    }
    States
    {
    Spawn:
        MFCL A 35;
        MFCL A 8 A_FadeOut(0.15);
        Loop;
    }
}

// ============================================================================
// REAL STANDING MULTI-SPECIES CHOPPABLE TREES
// Healthy Standing -> Notched Damage -> Visible Falling Sequence -> Persistent Stump + Cut Logs!
// ============================================================================
class WW_HarvestTree : Actor
{
    int treeHP;
    int maxTreeHP;
    int woodYield;
    bool isFelled;
    string speciesName;

    property TreeHP: maxTreeHP;
    property WoodYield: woodYield;
    property SpeciesName: speciesName;

    Default
    {
        Radius 18;
        Height 128;
        +SOLID;
        +SHOOTABLE;
        +NOBLOOD;
        +DONTTHRUST;
        Health 9999;
        Mass 999999;
        WW_HarvestTree.TreeHP 4;
        WW_HarvestTree.WoodYield 3;
        WW_HarvestTree.SpeciesName "Pine Tree";
    }

    override void PostBeginPlay()
    {
        Super.PostBeginPlay();
        treeHP = maxTreeHP;
        isFelled = false;
    }

    override int DamageMobj(Actor inflictor, Actor source, int damage, Name mod, int flags, double angle)
    {
        // Only take real felling damage from the Woodcutter's Axe ('WWAxe' damage type)!
        if (isFelled) return 0;
        if (mod != 'WWAxe')
        {
            if (source && source.player)
            {
                let st = WW_PlayerState.Get(source);
                if (st) st.Toast("Equip your Woodcutter's Axe [Slot 8] to chop down trees!", 70);
            }
            return 0;
        }

        ChopHit(source);
        return 0;
    }

    void ChopHit(Actor chopper)
    {
        if (isFelled) return;
        treeHP--;
        A_StartSound("ww/axe/chop", CHAN_BODY);

        // Burst visible wood chips outward!
        for (int i = 0; i < 6; i++)
        {
            let chip = Spawn("WW_WoodChip", Pos + (FRandom(-10, 10), FRandom(-10, 10), FRandom(24, 52)));
            if (chip)
            {
                chip.vel = (FRandom(-4.5, 4.5), FRandom(-4.5, 4.5), FRandom(2.5, 6.5));
            }
        }

        let st = WW_PlayerState.Get(chopper);
        if (treeHP > 0)
        {
            // Move into notched/damaged frame!
            SetStateLabel("Damaged");
            if (st)
                st.Toast(String.Format("Chopping %s (%d/%d hits left)", speciesName, treeHP, maxTreeHP), 60);
        }
        else
        {
            // FELL THE TREE! Visible multi-frame falling sequence -> persistent Stump + cut timber logs!
            isFelled = true;
            bShootable = false;
            bSolid = true;
            A_SetSize(14, 24); // Shrink hitbox to persistent Stump height!
            A_StartSound("ww/tree/fall", CHAN_AUTO);
            SetStateLabel("Felling");

            // Drop physical Timber Log pickups around the cut stump!
            for (int i = 0; i < woodYield; i++)
            {
                double ang = FRandom(0, 360);
                double dist = FRandom(26, 48);
                let log = Spawn("WW_DropTimber", Pos + (cos(ang) * dist, sin(ang) * dist, 14));
                if (log)
                {
                    log.vel = (cos(ang) * 2.2, sin(ang) * 2.2, 3.8);
                }
            }
            if (st)
            {
                st.treesChopped++;
                st.GrantXP(15);
                st.Toast(String.Format("Felled %s! +%d Timber Logs dropped around the stump.", speciesName, woodYield), 120);
            }
        }
    }

    States
    {
    Spawn:
        WWTP A -1;
        Stop;
    Damaged:
        WWTP B -1;
        Stop;
    Felling:
        WWTP B 5;
        WWTP C 6;
        WWTP D 6;
        WWTP E 8 A_StartSound("ww/build/wood", CHAN_BODY);
        WWTP F -1;
        Stop;
    }
}

class WW_PineTree : WW_HarvestTree
{
    Default
    {
        Scale 1.15;
        WW_HarvestTree.TreeHP 4;
        WW_HarvestTree.WoodYield 3;
        WW_HarvestTree.SpeciesName "Mountain Pine";
    }
    States
    {
    Spawn:   WWTP A -1; Stop;
    Damaged: WWTP B -1; Stop;
    Felling:
        WWTP B 4;
        WWTP C 6;
        WWTP D 6;
        WWTP E 8 A_StartSound("ww/build/wood", CHAN_BODY);
        WWTP F -1;
        Stop;
    }
}

class WW_OakTree : WW_HarvestTree
{
    Default
    {
        Scale 1.18;
        WW_HarvestTree.TreeHP 5;
        WW_HarvestTree.WoodYield 4;
        WW_HarvestTree.SpeciesName "Cottonwood Oak";
    }
    States
    {
    Spawn:   WWTO A -1; Stop;
    Damaged: WWTO B -1; Stop;
    Felling:
        WWTO B 4;
        WWTO C 6;
        WWTO D 6;
        WWTO E 8 A_StartSound("ww/build/wood", CHAN_BODY);
        WWTO F -1;
        Stop;
    }
}

class WW_JuniperTree : WW_HarvestTree
{
    Default
    {
        Scale 1.12;
        WW_HarvestTree.TreeHP 3;
        WW_HarvestTree.WoodYield 2;
        WW_HarvestTree.SpeciesName "High-Desert Juniper";
    }
    States
    {
    Spawn:   WWTJ A -1; Stop;
    Damaged: WWTJ B -1; Stop;
    Felling:
        WWTJ B 4;
        WWTJ C 6;
        WWTJ D 6;
        WWTJ E 8 A_StartSound("ww/build/wood", CHAN_BODY);
        WWTJ F -1;
        Stop;
    }
}

// Survivalism's Authentic 11-Frame Falling Gnarled Dead Tree (NTRE A..K -> Clean Stump K!)
class WW_DeadTree : WW_HarvestTree
{
    Default
    {
        Scale 1.05;
        WW_HarvestTree.TreeHP 3;
        WW_HarvestTree.WoodYield 2;
        WW_HarvestTree.SpeciesName "Gnarled Deadwood";
    }
    States
    {
    Spawn:   NTRE A -1; Stop;
    Damaged: NTRE B -1; Stop;
    Felling:
        NTRE C 3;
        NTRE D 3;
        NTRE E 3;
        NTRE F 3;
        NTRE G 3;
        NTRE H 3;
        NTRE I 3;
        NTRE J 4 A_StartSound("ww/build/wood", CHAN_BODY);
        NTRE K -1;
        Stop;
    }
}

// ============================================================================
// REAL PICKAXE-MINABLE MULTI-STAGE ORE VEINS (Iron, Silver, Coal)
// Full Vein -> Cracked Half-Mined Vein -> Depleted Rubble + Physical Ore Drops!
// ============================================================================
class WW_OreVein : Actor
{
    int veinHP;
    int maxVeinHP;
    string veinName;
    string dropClass;
    int oreYield;

    property VeinHP: maxVeinHP;
    property VeinName: veinName;
    property DropClass: dropClass;
    property OreYield: oreYield;

    Default
    {
        Radius 22;
        Height 54;
        +SOLID;
        +SHOOTABLE;
        +NOBLOOD;
        +DONTTHRUST;
        Health 9999;
        Mass 999999;
        WW_OreVein.VeinHP 4;
        WW_OreVein.VeinName "Iron Ore Vein";
        WW_OreVein.DropClass "WW_DropIron";
        WW_OreVein.OreYield 3;
    }

    override void PostBeginPlay()
    {
        Super.PostBeginPlay();
        veinHP = maxVeinHP;
    }

    override int DamageMobj(Actor inflictor, Actor source, int damage, Name mod, int flags, double angle)
    {
        if (veinHP <= 0) return 0;
        if (mod != 'WWPickaxe')
        {
            if (source && source.player)
            {
                let st = WW_PlayerState.Get(source);
                if (st) st.Toast("Equip your Miner's Pickaxe [Slot 9] to mine mineral veins!", 70);
            }
            return 0;
        }
        MineHit(source);
        return 0;
    }

    void MineHit(Actor miner)
    {
        if (veinHP <= 0) return;
        veinHP--;
        A_StartSound("ww/pick/clang", CHAN_BODY);

        // Burst visible rock shards & metallic sparks!
        for (int i = 0; i < 6; i++)
        {
            let sh = Spawn("WW_RockShard", Pos + (FRandom(-12, 12), FRandom(-12, 12), FRandom(16, 40)));
            if (sh) sh.vel = (FRandom(-5, 5), FRandom(-5, 5), FRandom(3, 7));
        }

        // Drop one ore piece mid-mining on halfway strike too!
        if (veinHP == maxVeinHP / 2)
        {
            SetStateLabel("Cracked");
            double ang = FRandom(0, 360);
            let piece = Spawn(dropClass, Pos + (cos(ang) * 26, sin(ang) * 26, 16));
            if (piece) piece.vel = (cos(ang) * 2.5, sin(ang) * 2.5, 4.0);
        }

        let st = WW_PlayerState.Get(miner);
        if (veinHP > 0)
        {
            if (st) st.Toast(String.Format("Mining %s (%d/%d strikes left)", veinName, veinHP, maxVeinHP), 60);
        }
        else
        {
            bShootable = false;
            A_SetSize(18, 16);
            A_StartSound("ww/rock/break", CHAN_AUTO);
            SetStateLabel("Depleted");

            for (int i = 0; i < oreYield; i++)
            {
                double ang = FRandom(0, 360);
                double dist = FRandom(24, 44);
                let piece = Spawn(dropClass, Pos + (cos(ang) * dist, sin(ang) * dist, 14));
                if (piece) piece.vel = (cos(ang) * 2.4, sin(ang) * 2.4, 4.2);
            }
            if (st)
            {
                st.oresMined++;
                st.GrantXP(18);
                st.Toast(String.Format("Mined %s! +%d Ore chunks dropped.", veinName, oreYield + 1), 120);
            }
        }
    }

    States
    {
    Spawn:    WWIR A -1; Stop;
    Cracked:  WWIR B -1; Stop;
    Depleted: WWIR C -1; Stop;
    }
}

class WW_IronVein : WW_OreVein
{
    Default
    {
        Scale 1.05;
        WW_OreVein.VeinHP 4;
        WW_OreVein.VeinName "Iron Ore Deposit";
        WW_OreVein.DropClass "WW_DropIron";
        WW_OreVein.OreYield 2;
    }
    States { Spawn: WWIR A -1; Stop; Cracked: WWIR B -1; Stop; Depleted: WWIR C -1; Stop; }
}

class WW_SilverVein : WW_OreVein
{
    Default
    {
        Scale 1.05;
        WW_OreVein.VeinHP 5;
        WW_OreVein.VeinName "Silver Quartz Vein";
        WW_OreVein.DropClass "WW_DropSilver";
        WW_OreVein.OreYield 2;
    }
    States { Spawn: WWSV A -1; Stop; Cracked: WWSV B -1; Stop; Depleted: WWSV C -1; Stop; }
}

class WW_CoalVein : WW_OreVein
{
    Default
    {
        Scale 1.0;
        WW_OreVein.VeinHP 3;
        WW_OreVein.VeinName "Black Coal Seam";
        WW_OreVein.DropClass "WW_DropCoal";
        WW_OreVein.OreYield 3;
    }
    States { Spawn: WWCL A -1; Stop; Cracked: WWCL B -1; Stop; Depleted: WWCL C -1; Stop; }
}

// ============================================================================
// EQUIPPED FIRST-PERSON SWINGING TOOLS (Slot 8: Woodcutter's Axe, Slot 9: Pickaxe)
// Uses Survivalism's real 11-frame AXEG A..K and matching forged PKXG A..K sprites!
// ============================================================================
class WW_AxePuff : BulletPuff
{
    Default
    {
        DamageType 'WWAxe';
        +PUFFONACTORS;
        +ALWAYSPUFF;
    }
}

class WW_PickPuff : BulletPuff
{
    Default
    {
        DamageType 'WWPickaxe';
        +PUFFONACTORS;
        +ALWAYSPUFF;
    }
}

class WW_WoodAxe : Weapon
{
    Default
    {
        Weapon.SlotNumber 8;
        Weapon.SlotPriority 1;
        Weapon.SelectionOrder 2500;
        Weapon.Kickback 80;
        Tag "Woodcutter's Axe";
        +WEAPON.MELEEWEAPON;
        +WEAPON.NOAUTOFIRE;
    }

    action void A_WWChopSwing()
    {
        A_StartSound("ww/axe/swish", CHAN_WEAPON);
        A_CustomPunch(22, true, CPF_NOTURN, "WW_AxePuff", 96, 0, 0, "ArmorBonus", "ww/axe/chop");
    }

    States
    {
    Spawn:
        AXEP A -1;
        Stop;
    Select:
        AXEG A 1 A_Raise(12);
        Loop;
    Deselect:
        AXEG A 1 A_Lower(12);
        Loop;
    Ready:
        AXEG A 1 A_WeaponReady();
        Loop;
    Fire:
        AXEG B 2;
        AXEG C 2;
        AXEG D 2;
        AXEG E 2;
        AXEG F 2;
        AXEG G 2 A_WWChopSwing();
        AXEG H 3;
        AXEG I 3;
        AXEG J 2;
        AXEG K 2;
        AXEG A 4 A_ReFire();
        Goto Ready;
    }
}

class WW_MiningPickaxe : Weapon
{
    Default
    {
        Weapon.SlotNumber 9;
        Weapon.SlotPriority 1;
        Weapon.SelectionOrder 2600;
        Weapon.Kickback 70;
        Tag "Miner's Iron Pickaxe";
        +WEAPON.MELEEWEAPON;
        +WEAPON.NOAUTOFIRE;
    }

    action void A_WWPickSwing()
    {
        A_StartSound("ww/axe/swish", CHAN_WEAPON);
        A_CustomPunch(24, true, CPF_NOTURN, "WW_PickPuff", 96, 0, 0, "ArmorBonus", "ww/pick/clang");
    }

    States
    {
    Spawn:
        PKXP A -1;
        Stop;
    Select:
        PKXG A 1 A_Raise(12);
        Loop;
    Deselect:
        PKXG A 1 A_Lower(12);
        Loop;
    Ready:
        PKXG A 1 A_WeaponReady();
        Loop;
    Fire:
        PKXG B 2;
        PKXG C 2;
        PKXG D 2;
        PKXG E 2;
        PKXG F 2;
        PKXG G 2 A_WWPickSwing();
        PKXG H 3;
        PKXG I 3;
        PKXG J 2;
        PKXG K 2;
        PKXG A 4 A_ReFire();
        Goto Ready;
    }
}

// ============================================================================
// GUNS OF ESCHATON MECHANICAL SINGLE-ACTION REVOLVER (Slot 2)
// - Manual single-action hammer cocking (Alt-Fire OR first Fire pull)
// - 6 individual tracked chambers: Empty / Lead .45 / Silver / Salt / Spent Brass
// - Per-chamber brass casing ejection & single-round loading on [R] (Reload)
// - Press [G] to switch chamber ammo type (.45 Lead / Silver / Consecrated Salt)
// ============================================================================
class WW_SilverPuff : BulletPuff
{
    Default { DamageType 'WWSilver'; +PUFFONACTORS; RenderStyle "Add"; }
}

class WW_SaltPuff : BulletPuff
{
    Default { DamageType 'WWSalt'; +PUFFONACTORS; +FORCEPAIN; }
}

class WW_Peacekeeper : Weapon
{
    Default
    {
        Weapon.SlotNumber 2;
        Weapon.SlotPriority 2;
        Weapon.SelectionOrder 900;
        Tag "Eschaton Peacekeeper .45";
        +WEAPON.NOAUTOFIRE;
        +WEAPON.AMMO_OPTIONAL;
    }

    action void A_WWMannualCock()
    {
        let st = WW_PlayerState.Get(self);
        if (!st) return;
        if (!st.hammerCocked)
        {
            // Rotating the cylinder advances to the next chamber on single-action cock!
            st.cylIndex = (st.cylIndex + 1) % 6;
            st.hammerCocked = true;
            A_StartSound("ww/revolver/cock", CHAN_WEAPON);
            string chLabel = "EMPTY";
            int c = st.chamber[st.cylIndex];
            if (c == 1) chLabel = ".45 LEAD";
            else if (c == 2) chLabel = "SILVER";
            else if (c == 3) chLabel = "SALT";
            else if (c == 4) chLabel = "SPENT CASING";
            st.Toast(String.Format("Hammer Cocked — Chamber %d: %s", st.cylIndex + 1, chLabel), 45);
        }
    }

    action void A_WWFireChamber()
    {
        let st = WW_PlayerState.Get(self);
        if (!st) return;

        // If hammer is NOT cocked yet, first pull cocks the single-action hammer!
        if (!st.hammerCocked)
        {
            A_WWMannualCock();
            return;
        }

        st.hammerCocked = false;
        int cur = st.chamber[st.cylIndex];

        if (cur == 0 || cur == 4)
        {
            // Dry-fire click on empty or spent chamber!
            A_StartSound("ww/ui/click", CHAN_WEAPON);
            st.Toast(cur == 4
                ? "CLICK! Spent casing under hammer — press [R] to eject & load!"
                : "CLICK! Empty chamber — press [R] to load a round!", 65);
            return;
        }

        // LIVE ROUND FIRED! Mark this exact chamber SPENT (4)!
        st.chamber[st.cylIndex] = 4;
        A_StartSound("ww/revolver/shot", CHAN_WEAPON);
        A_GunFlash();
        A_AlertMonsters();

        if (cur == 1)
        {
            // .45 Lead Cartridge — heavy single-action frontier punch
            A_FireBullets(1.2, 1.2, 1, 42, "BulletPuff", FBF_NORANDOM);
        }
        else if (cur == 2)
        {
            // Silver Bullet — devastating vs Undead & Weird West Horrors (2.5x via WWSilver!)
            A_FireBullets(0.9, 0.9, 1, 56, "WW_SilverPuff", FBF_NORANDOM);
        }
        else if (cur == 3)
        {
            // Consecrated Salt — staggered spread blast vs Shades/Demons
            A_FireBullets(3.5, 2.2, 4, 18, "WW_SaltPuff", FBF_NORANDOM);
        }
    }

    action void A_WWReloadStep()
    {
        // Guns of Eschaton individual chamber-by-chamber eject & load!
        let st = WW_PlayerState.Get(self);
        if (!st) return;
        st.hammerCocked = false;

        // 1. First look for a SPENT casing to eject (1 casing per Reload press/cycle)
        for (int k = 0; k < 6; k++)
        {
            int idx = (st.cylIndex + k) % 6;
            if (st.chamber[idx] == 4)
            {
                st.chamber[idx] = 0;
                st.cylIndex = idx;
                A_StartSound("ww/revolver/eject", CHAN_WEAPON);
                let cas = Spawn("WW_BrassCasing", Pos + (0, 0, 38));
                if (cas) cas.vel = (FRandom(-2, 2), FRandom(-2, 2), FRandom(2, 4));
                st.Toast(String.Format("Ejected spent brass casing from Chamber %d (press [R] again to load)", idx + 1), 60);
                return;
            }
        }

        // 2. Otherwise load ONE live round of selectedAmmoType into the next EMPTY chamber!
        int itemId = WWI_AMMO_LEAD;
        string aname = ".45 Lead";
        if (st.selectedAmmoType == 2) { itemId = WWI_AMMO_SILVER; aname = "Silver Bullet"; }
        else if (st.selectedAmmoType == 3) { itemId = WWI_AMMO_SALT; aname = "Salt Round"; }

        for (int k = 0; k < 6; k++)
        {
            int idx = (st.cylIndex + k) % 6;
            if (st.chamber[idx] == 0)
            {
                if (st.RemoveItem(itemId, 1))
                {
                    st.chamber[idx] = st.selectedAmmoType;
                    st.cylIndex = idx;
                    A_StartSound("ww/revolver/load", CHAN_WEAPON);
                    st.Toast(String.Format("Loaded 1x %s into Chamber %d", aname, idx + 1), 60);
                }
                else
                {
                    A_StartSound("ww/ui/click", CHAN_WEAPON);
                    st.Toast(String.Format("No %s left! Press [G] to switch ammo or craft at Workbench.", aname), 70);
                }
                return;
            }
        }

        st.Toast("All 6 Peacekeeper chambers are loaded! Right-click or Fire to cock hammer.", 55);
    }

    States
    {
    Spawn:
        MFBK A -1;
        Stop;
    Select:
        MFP1 A 1 A_Raise(12);
        Loop;
    Deselect:
        MFP1 A 1 A_Lower(12);
        Loop;
    Ready:
        MFP1 A 1 A_WeaponReady(WRF_ALLOWRELOAD);
        Loop;
    Fire:
        MFP1 A 2 A_WWFireChamber();
        MFP1 B 3;
        MFP1 C 4;
        MFP1 B 3;
        MFP1 A 4;
        Goto Ready;
    AltFire:
        MFP1 B 3 A_WWMannualCock();
        MFP1 A 5;
        Goto Ready;
    Reload:
        MFP1 C 4 A_WWReloadStep();
        MFP1 B 4;
        MFP1 A 5;
        Goto Ready;
    Flash:
        MFPF A 3 Bright A_Light2();
        Goto LightDone;
    }
}
