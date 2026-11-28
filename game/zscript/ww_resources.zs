// ============================================================================
// THE WEIRD WEST — Single-Player Mining & Resource Gathering Nodes
// ============================================================================
// Inspired by Survivalism's MinableRock / MinableSilica, redesigned cleanly
// for single-player GZDoom ZScript with zero multiplayer ACS overhead:
//   - Press [E] near any node OR strike ore/timber nodes with Whip/Melee/Weapon!
//   - Nodes yield materials across 3 hits, spawn retro spark/chip bursts,
//     then enter a visually Depleted state that persists natively across
//     Hub Cluster travel and F5/F9 Save/Load!

class WW_ChipSpark : Actor
{
    Default
    {
        +NOBLOCKMAP
        +NOGRAVITY
        +CLIENTSIDEONLY
        Scale 0.35;
        RenderStyle "Add";
    }
    States
    {
    Spawn:
        TNT1 A 0;
        WWSV A 4 Bright A_FadeOut(0.18);
        Loop;
    }
}

class WW_ResourceNode : Actor
{
    int charges;
    bool depleted;
    String matClass;
    String matLabel;
    String harvestVerb;
    String harvestSnd;
    int yieldPerHit;

    Default
    {
        Radius 26;
        Height 44;
        Health 9999;
        Mass 0x7FFFFFFF;
        +SOLID
        +SHOOTABLE
        +NOBLOOD
        +DONTTHRUST
        +NOTAUTOAIMED
        -COUNTKILL
    }

    override void PostBeginPlay()
    {
        super.PostBeginPlay();
        if (charges <= 0 && !depleted) charges = 3;
        if (yieldPerHit <= 0) yieldPerHit = 1;
    }

    void HarvestBy(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return;
        if (depleted || charges <= 0)
        {
            WeirdWestHandler.Notify(matLabel .. " deposit is depleted.", 65);
            return;
        }

        charges--;
        user.GiveInventory(matClass, yieldPerHit);
        A_StartSound(harvestSnd, CHAN_BODY, 0, 0.85);

        // Retro spark/debris feedback
        for (int i = 0; i < 4; i++)
        {
            A_SpawnItemEx("WW_ChipSpark", FRandom(-10, 10), FRandom(-10, 10), FRandom(16, 36),
                          FRandom(-2.5, 2.5), FRandom(-2.5, 2.5), FRandom(1.5, 4.0));
        }

        if (charges <= 0)
        {
            depleted = true;
            bSolid = false;
            bShootable = false;
            SetStateLabel("Depleted");
            WeirdWestHandler.Notify(harvestVerb .. " +" .. yieldPerHit .. " " .. matLabel .. " (Deposit depleted)", 100);
        }
        else
        {
            WeirdWestHandler.Notify(harvestVerb .. " +" .. yieldPerHit .. " " .. matLabel .. " (" .. charges .. " left)", 85);
        }
    }

    override bool Used(Actor user)
    {
        HarvestBy(user);
        return true;
    }

    override int DamageMobj(Actor inflictor, Actor source, int damage, Name mod, int flags, double angle)
    {
        // Allow mining/chopping by melee/whip/close shot too (classic Survivalism feel!)
        if (!depleted && source && (source is "PlayerPawn") && Distance3D(source) <= 180.0)
        {
            HarvestBy(source);
        }
        return 0; // Never die through HP; managed cleanly via charges -> Depleted state!
    }
}

class WW_IronVein : WW_ResourceNode
{
    Default
    {
        Tag "Iron Ore Vein";
        Radius 28;
        Height 46;
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatIron";
        matLabel = "Iron Ore";
        harvestVerb = "Mined";
        harvestSnd = "weapons/shotgr";
        yieldPerHit = 1;
        charges = 3;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWIR A -1;
        Stop;
    Depleted:
        WWIR B -1;
        Stop;
    }
}

class WW_SilverVein : WW_ResourceNode
{
    Default
    {
        Tag "Silver Ore Vein";
        Radius 28;
        Height 46;
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatSilver";
        matLabel = "Silver Ore";
        harvestVerb = "Mined";
        harvestSnd = "weapons/shotgr";
        yieldPerHit = 1;
        charges = 3;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWSV A -1 Bright;
        Stop;
    Depleted:
        WWSV B -1;
        Stop;
    }
}

class WW_BrimstoneVein : WW_ResourceNode
{
    Default
    {
        Tag "Brimstone Deposit";
        Radius 26;
        Height 42;
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatBrimstone";
        matLabel = "Brimstone";
        harvestVerb = "Mined";
        harvestSnd = "weapons/shotgr";
        yieldPerHit = 1;
        charges = 3;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWBR A -1;
        Stop;
    Depleted:
        WWBR B -1;
        Stop;
    }
}

class WW_EldritchVein : WW_ResourceNode
{
    Default
    {
        Tag "Eldritch Crystal Fissure";
        Radius 26;
        Height 54;
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatShard";
        matLabel = "Eldritch Shard";
        harvestVerb = "Extracted";
        harvestSnd = "draw/target";
        yieldPerHit = 1;
        charges = 2;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWEL AB 14 Bright;
        Loop;
    Depleted:
        WWEL C -1;
        Stop;
    }
}

class WW_TimberPile : WW_ResourceNode
{
    Default
    {
        Tag "Frontier Timber Pile";
        Radius 28;
        Height 36;
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatWood";
        matLabel = "Timber";
        harvestVerb = "Gathered";
        harvestSnd = "whip/hit";
        yieldPerHit = 2;
        charges = 3;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWWD A -1;
        Stop;
    Depleted:
        WWWD B -1;
        Stop;
    }
}

class WW_SageBush : WW_ResourceNode
{
    Default
    {
        Tag "Desert Sage Cluster";
        Radius 22;
        Height 30;
        -SOLID
    }
    override void PostBeginPlay()
    {
        matClass = "WW_MatHerbs";
        matLabel = "Desert Sage";
        harvestVerb = "Picked";
        harvestSnd = "misc/i_pkup";
        yieldPerHit = 1;
        charges = 2;
        super.PostBeginPlay();
    }
    States
    {
    Spawn:
        WWHB A -1;
        Stop;
    Depleted:
        WWHB B -1;
        Stop;
    }
}
