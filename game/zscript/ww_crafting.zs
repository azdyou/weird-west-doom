// ============================================================================
// THE WEIRD WEST — Single-Player Frontier Crafting & Workbench System
// ============================================================================
// Inspired by Survivalism & LiTDoom Recombiner, streamlined into 8 high-impact
// gunslinger survival recipes — zero chore bloat!

class WW_Crafting play
{
    clearscope static String RecipeLabel(int idx)
    {
        switch (idx)
        {
            case 0: return "[1] +24 Bullets (1 Iron+1 Brim)";
            case 1: return "[2] +8 Shells (1 Iron+1 Brim)";
            case 2: return "[3] Salve +40HP (2 Sage)";
            case 3: return "[4] +2 Dynamite (1 Wood+2 Brim)";
            case 4: return "[5] Barricade Kit (3 Wood+1 Iron)";
            case 5: return "[6] Campfire Kit (2 Wood+1 Brim)";
            case 6: return "[7] +12 Silver Rnd (1 Silv+1 Brim)";
            case 7: return "[8] Silver Ward (1 Silv+1 Shard)";
        }
        return "Unknown Recipe";
    }

    static bool TryCraft(Actor mo, int idx)
    {
        if (!mo) return false;
        int wood   = mo.CountInv("WW_MatWood");
        int iron   = mo.CountInv("WW_MatIron");
        int silver = mo.CountInv("WW_MatSilver");
        int brim   = mo.CountInv("WW_MatBrimstone");
        int herbs  = mo.CountInv("WW_MatHerbs");
        int shards = mo.CountInv("WW_MatShard");

        if (idx == 0)
        {
            if (iron < 1 || brim < 1) { WeirdWestHandler.Notify("Need 1 Iron + 1 Brimstone for Cartridges.", 90); return false; }
            mo.TakeInventory("WW_MatIron", 1); mo.TakeInventory("WW_MatBrimstone", 1);
            mo.GiveInventory("Clip", 24);
            mo.A_StartSound("revolver/load", CHAN_AUTO, CHANF_UI, 0.9);
            WeirdWestHandler.Notify("Crafted +24 Cartridges!", 95);
            return true;
        }
        if (idx == 1)
        {
            if (iron < 1 || brim < 1) { WeirdWestHandler.Notify("Need 1 Iron + 1 Brimstone for Shells.", 90); return false; }
            mo.TakeInventory("WW_MatIron", 1); mo.TakeInventory("WW_MatBrimstone", 1);
            mo.GiveInventory("Shell", 8);
            mo.A_StartSound("revolver/load", CHAN_AUTO, CHANF_UI, 0.9);
            WeirdWestHandler.Notify("Crafted +8 Buckshot Shells!", 95);
            return true;
        }
        if (idx == 2)
        {
            if (herbs < 2) { WeirdWestHandler.Notify("Need 2 Desert Sage for Frontier Salve.", 90); return false; }
            mo.TakeInventory("WW_MatHerbs", 2);
            mo.GiveInventory("WW_SalveKit", 1);
            mo.A_StartSound("misc/i_pkup", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Crafted +1 Frontier Salve! Press [H] to heal +40 HP.", 105);
            return true;
        }
        if (idx == 3)
        {
            if (wood < 1 || brim < 2) { WeirdWestHandler.Notify("Need 1 Timber + 2 Brimstone for Dynamite.", 90); return false; }
            mo.TakeInventory("WW_MatWood", 1); mo.TakeInventory("WW_MatBrimstone", 2);
            mo.GiveInventory("RocketAmmo", 2);
            mo.A_StartSound("revolver/close", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Crafted +2 Dynamite Bundles!", 95);
            return true;
        }
        if (idx == 4)
        {
            if (wood < 3 || iron < 1) { WeirdWestHandler.Notify("Need 3 Timber + 1 Iron for Timber Barricade.", 90); return false; }
            mo.TakeInventory("WW_MatWood", 3); mo.TakeInventory("WW_MatIron", 1);
            mo.GiveInventory("WW_BarricadeKit", 1);
            mo.A_StartSound("revolver/close", CHAN_AUTO, CHANF_UI, 0.9);
            WeirdWestHandler.Notify("Crafted Timber Barricade Kit! Press [B] to build anywhere.", 115);
            return true;
        }
        if (idx == 5)
        {
            if (wood < 2 || brim < 1) { WeirdWestHandler.Notify("Need 2 Timber + 1 Brimstone for Field Campfire.", 90); return false; }
            mo.TakeInventory("WW_MatWood", 2); mo.TakeInventory("WW_MatBrimstone", 1);
            mo.GiveInventory("WW_CampfireKit", 1);
            mo.A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Crafted Field Campfire Kit! Press [N] to build anywhere.", 115);
            return true;
        }
        if (idx == 6)
        {
            if (silver < 1 || brim < 1) { WeirdWestHandler.Notify("Need 1 Silver + 1 Brimstone for Silvered Rounds.", 90); return false; }
            mo.TakeInventory("WW_MatSilver", 1); mo.TakeInventory("WW_MatBrimstone", 1);
            mo.GiveInventory("WW_SilverRounds", 12);
            mo.GiveInventory("Clip", 18);
            mo.A_StartSound("draw/target", CHAN_AUTO, CHANF_UI, 0.9);
            WeirdWestHandler.Notify("Forged +12 Silvered Occult Rounds (2x dmg vs horrors) + 18 Bullets!", 125);
            return true;
        }
        if (idx == 7)
        {
            if (silver < 1 || shards < 1) { WeirdWestHandler.Notify("Need 1 Silver + 1 Eldritch Shard for Occult Ward.", 90); return false; }
            mo.TakeInventory("WW_MatSilver", 1); mo.TakeInventory("WW_MatShard", 1);
            mo.GiveInventory("GreenArmor", 1);
            mo.GiveBody(25, 100);
            mo.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Forged Eldritch Silver Ward! (+Armor & +25 HP)", 120);
            return true;
        }
        return false;
    }
}

// Physical Frontier Workbench placed in Dustwater Crossing Yard (and optional field workshops)
class WW_Workbench : Actor
{
    Default
    {
        Tag "Frontier Workbench";
        Radius 28;
        Height 40;
        +SOLID
        +DONTTHRUST
        +NOGRAVITY
    }
    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        int idx = user.CountInv("WW_SelectedRecipe");
        if (!WW_Crafting.TryCraft(user, idx))
        {
            // Helpful hint on how to switch recipe right at the bench
            WeirdWestHandler.Notify("Workbench: " .. WW_Crafting.RecipeLabel(idx) .. " | [K] Next Recipe, [E]/[J] Craft", 125);
        }
        return true;
    }
    States
    {
    Spawn:
        WWWB A -1;
        Stop;
    }
}
