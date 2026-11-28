// ============================================================================
// THE WEIRD WEST — Persistent Single-Player World Construction
// ============================================================================
// Inspired by Survivalism's CBox & Doom of the Dead barricades.
// Constructed structures spawn directly into the UDMF Hub map and persist
// across leaving/re-entering regions AND F5/F9 Save/Load!

class WW_PlacedBarricade : Actor
{
    Default
    {
        Tag "Timber Barricade";
        Radius 30;
        Height 52;
        Health 400;
        Mass 0x7FFFFFFF;
        +SOLID
        +SHOOTABLE
        +NOBLOOD
        +CANPASS
        +DONTTHRUST
        +NOTAUTOAIMED
        -COUNTKILL
    }
    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        // Allow player to inspect or salvage undamaged barricade back into kit? Keep simple: show durability!
        WeirdWestHandler.Notify("Timber Barricade (" .. Health .. "/400 HP) — Blocks outlaw & monster attacks.", 90);
        return true;
    }
    States
    {
    Spawn:
        WWBC A -1;
        Stop;
    Death:
        WWBC A 4 A_StartSound("whip/hit", CHAN_BODY, 0, 0.9);
        TNT1 A 1;
        Stop;
    }
}

class WW_PlacedCampfire : Actor
{
    int healTicker;
    Default
    {
        Tag "Field Campfire";
        Radius 18;
        Height 26;
        +DONTTHRUST
        +NOTAUTOAIMED
        -SOLID
    }
    override void Tick()
    {
        super.Tick();
        healTicker++;
        if (healTicker >= 55)
        {
            healTicker = 0;
            let p = players[0];
            if (p && p.mo && p.mo.Health > 0 && p.mo.Health < 75 && Distance3D(p.mo) <= 140.0)
            {
                p.mo.GiveBody(4, 75);
            }
        }
    }
    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        if (user.Health < 75)
        {
            user.GiveBody(10, 75);
            WeirdWestHandler.Notify("Warmed by Field Campfire (+10 HP). Restores health up to 75.", 95);
        }
        else
        {
            WeirdWestHandler.Notify("Field Campfire burning steadily — lights dark mines & heals up to 75 HP.", 95);
        }
        return true;
    }
    States
    {
    Spawn:
        WWCF AB 8 Bright;
        Loop;
    }
}

class WW_Construction play
{
    static bool TryBuildBarricade(Actor mo)
    {
        if (!mo) return false;
        if (mo.CountInv("WW_BarricadeKit") <= 0)
        {
            WeirdWestHandler.Notify("No Barricade Kit! Craft one (3 Timber + 1 Iron) via [K]/[J].", 105);
            return false;
        }
        double dist = 76.0;
        Vector3 target = (
            mo.pos.x + cos(mo.angle) * dist,
            mo.pos.y + sin(mo.angle) * dist,
            mo.pos.z
        );
        Actor b = Actor.Spawn("WW_PlacedBarricade", target);
        if (!b || !b.TestMobjLocation())
        {
            if (b) b.Destroy();
            WeirdWestHandler.Notify("Not enough open room to build Timber Barricade here!", 90);
            return false;
        }
        b.angle = mo.angle;
        mo.TakeInventory("WW_BarricadeKit", 1);
        mo.A_StartSound("revolver/close", CHAN_AUTO, 0, 0.95);
        WeirdWestHandler.Notify("Built Timber Barricade! (Persists across travel & saves)", 115);
        return true;
    }

    static bool TryBuildCampfire(Actor mo)
    {
        if (!mo) return false;
        if (mo.CountInv("WW_CampfireKit") <= 0)
        {
            WeirdWestHandler.Notify("No Campfire Kit! Craft one (2 Timber + 1 Brimstone) via [K]/[J].", 105);
            return false;
        }
        double dist = 64.0;
        Vector3 target = (
            mo.pos.x + cos(mo.angle) * dist,
            mo.pos.y + sin(mo.angle) * dist,
            mo.pos.z
        );
        Actor c = Actor.Spawn("WW_PlacedCampfire", target);
        if (!c)
        {
            WeirdWestHandler.Notify("Cannot place Field Campfire here!", 85);
            return false;
        }
        mo.TakeInventory("WW_CampfireKit", 1);
        mo.A_StartSound("world/largefire", CHAN_AUTO, 0, 0.75);
        WeirdWestHandler.Notify("Built Field Campfire! Stand close to warm up & recover HP.", 115);
        return true;
    }
}
