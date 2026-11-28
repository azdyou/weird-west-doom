// ============================================================================
// THE WEIRD WEST — Named Frontier NPCs, Fallout: New Vegas Branching Dialogue,
// Skill Checks ([Barter/Guns/Lore/Survival]), Frontier Bartering & Bounties
// ============================================================================

enum EWWNpcId
{
    WWNPC_SHERIFF = 1,
    WWNPC_ADA = 2,
    WWNPC_DOC = 3,
    WWNPC_PREACHER = 4,
    WWNPC_JED = 5
};

class WW_TownNPC : WW_Interactable
{
    int npcId;
    string npcName;
    string npcRole;

    property NpcId: npcId;
    property NpcName: npcName;
    property NpcRole: npcRole;

    Default
    {
        Radius 20;
        Height 56;
        +SOLID;
        +FLOORCLIP;
        WW_TownNPC.NpcId WWNPC_SHERIFF;
        WW_TownNPC.NpcName "Sheriff Silas Vance";
        WW_TownNPC.NpcRole "Town Marshal & Bounty Board";
        WW_Interactable.PromptText "[E] Talk to Sheriff Silas Vance";
    }

    States
    {
    Spawn:
        MFSP A 20;
        MFSP B 20;
        Loop;
    }
}

class WW_SheriffVance : WW_TownNPC
{
    Default
    {
        WW_TownNPC.NpcId WWNPC_SHERIFF;
        WW_TownNPC.NpcName "Sheriff Silas Vance";
        WW_TownNPC.NpcRole "Dustwater Marshal — Bounties & Frontier Law";
        WW_Interactable.PromptText "[E] Talk to Sheriff Silas Vance (Bounties & Frontier Intel)";
    }
    States { Spawn: MFSP A 24; MFSP B 24; Loop; }
}

class WW_BlacksmithAda : WW_TownNPC
{
    Default
    {
        WW_TownNPC.NpcId WWNPC_ADA;
        WW_TownNPC.NpcName "Ada Holloway";
        WW_TownNPC.NpcRole "Blacksmith, Gunsmith & Frontier Trader";
        WW_Interactable.PromptText "[E] Talk / Barter with Ada Holloway (Blacksmith & Shop)";
    }
    States { Spawn: MFPS A 26; MFPS B 26; Loop; }
}

class WW_DocReed : WW_TownNPC
{
    Default
    {
        WW_TownNPC.NpcId WWNPC_DOC;
        WW_TownNPC.NpcName "Doc Harlan Reed";
        WW_TownNPC.NpcRole "Sawbones & Apothecary";
        WW_Interactable.PromptText "[E] Talk to Doc Harlan Reed (Healing, Tonics & Barter)";
    }
    States { Spawn: MFL1 A -1; Stop; }
}

class WW_PreacherCaleb : WW_TownNPC
{
    Default
    {
        WW_TownNPC.NpcId WWNPC_PREACHER;
        WW_TownNPC.NpcName "Preacher Caleb Cross";
        WW_TownNPC.NpcRole "Occult Scholar & Weeping Cross Survivor";
        WW_Interactable.PromptText "[E] Talk to Preacher Caleb Cross (Occult Lore & Silver)";
    }
    States { Spawn: MFVL A 24; MFVL B 24; Loop; }
}

class WW_MinerJed : WW_TownNPC
{
    Default
    {
        WW_TownNPC.NpcId WWNPC_JED;
        WW_TownNPC.NpcName "Jed Cooper";
        WW_TownNPC.NpcRole "Black Hollow Mine Prospector";
        WW_Interactable.PromptText "[E] Talk to Miner Jed Cooper (Mine Intel & Ores)";
    }
    States { Spawn: MFS1 A -1; Stop; }
}

// ============================================================================
// Crafting Recipe Registry (12 Genuine Frontier Recipes)
// ============================================================================
class WW_RecipeDB
{
    static clearscope int Count() { return 12; }

    static clearscope string GetName(int idx)
    {
        switch (idx)
        {
            case 0:  return "Silver-Cast Bullets (x6)";
            case 1:  return "Consecrated Salt Rounds (x6)";
            case 2:  return ".45 Lead Cartridges (x12)";
            case 3:  return "Snake Oil Healing Tonic (x1)";
            case 4:  return "Roast Turkey Ration (x1)";
            case 5:  return "Frontier Campfire Kit (x1)";
            case 6:  return "Crafting Workbench Kit (x1)";
            case 7:  return "Safe-Zone Stash Chest Kit (x1)";
            case 8:  return "Spiked Timber Barricade Kit (x1)";
            case 9:  return "Canvas Bedroll Kit (x1)";
            case 10: return "Spare Woodcutter's Axe (x1)";
            case 11: return "Spare Miner's Pickaxe (x1)";
        }
        return "";
    }

    static clearscope int GetOutItem(int idx)
    {
        switch (idx)
        {
            case 0:  return WWI_AMMO_SILVER;
            case 1:  return WWI_AMMO_SALT;
            case 2:  return WWI_AMMO_LEAD;
            case 3:  return WWI_SNAKE_OIL;
            case 4:  return WWI_ROAST_RATION;
            case 5:  return WWI_KIT_CAMPFIRE;
            case 6:  return WWI_KIT_WORKBENCH;
            case 7:  return WWI_KIT_STASH;
            case 8:  return WWI_KIT_BARRICADE;
            case 9:  return WWI_KIT_BEDROLL;
            case 10: return WWI_WOODAXE;
            case 11: return WWI_PICKAXE;
        }
        return WWI_NONE;
    }

    static clearscope int GetOutQty(int idx)
    {
        if (idx == 0 || idx == 1) return 6;
        if (idx == 2) return 12;
        return 1;
    }

    static clearscope int GetIng1(int idx)
    {
        switch (idx)
        {
            case 0: return WWI_SILVER_ORE;
            case 1: return WWI_CURSED_BONE;
            case 2: return WWI_IRON_ORE;
            case 3: return WWI_DESERT_HERB;
            case 4: return WWI_DESERT_HERB;
            case 5: return WWI_TIMBER;
            case 6: return WWI_TIMBER;
            case 7: return WWI_TIMBER;
            case 8: return WWI_TIMBER;
            case 9: return WWI_TIMBER;
            case 10: return WWI_TIMBER;
            case 11: return WWI_TIMBER;
        }
        return WWI_NONE;
    }

    static clearscope int GetQty1(int idx)
    {
        switch (idx)
        {
            case 0: return 1;
            case 1: return 1;
            case 2: return 2;
            case 3: return 2;
            case 4: return 1;
            case 5: return 3;
            case 6: return 5;
            case 7: return 4;
            case 8: return 3;
            case 9: return 2;
            case 10: return 2;
            case 11: return 2;
        }
        return 1;
    }

    static clearscope int GetIng2(int idx)
    {
        switch (idx)
        {
            case 0: return WWI_COAL;
            case 1: return WWI_COAL;
            case 2: return WWI_COAL;
            case 3: return WWI_COAL;
            case 4: return WWI_TIMBER;
            case 5: return WWI_COAL;
            case 6: return WWI_IRON_ORE;
            case 7: return WWI_IRON_ORE;
            case 8: return WWI_NONE;
            case 9: return WWI_DESERT_HERB;
            case 10: return WWI_IRON_ORE;
            case 11: return WWI_IRON_ORE;
        }
        return WWI_NONE;
    }

    static clearscope int GetQty2(int idx)
    {
        switch (idx)
        {
            case 0: return 1;
            case 1: return 1;
            case 2: return 1;
            case 3: return 1;
            case 4: return 1;
            case 5: return 1;
            case 6: return 2;
            case 7: return 2;
            case 8: return 0;
            case 9: return 2;
            case 10: return 2;
            case 11: return 3;
        }
        return 0;
    }

    static clearscope string GetStationTag(int idx)
    {
        if (idx == 3 || idx == 4) return "Campfire / Bench";
        if (idx == 0 || idx == 1 || idx == 2) return "Forge / Bench";
        return "Workbench";
    }
}
