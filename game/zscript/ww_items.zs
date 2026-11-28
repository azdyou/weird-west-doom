// ============================================================================
// THE WEIRD WEST — Item Catalog & Persistent Player State Carrier
// Deus Ex Inventory Mod rules: 1-slot weapons/tools, expanded stack caps (99/250).
// Stored on PlayerPawn as an Inventory carrier so GZDoom automatically persists
// ALL inventory, shared stash, Kenshi world states, quests, and cylinder chambers
// across BOTH Hub map transitions AND Save/Load!
// ============================================================================

const WW_INV_SLOTS = 36;
const WW_STASH_SLOTS = 36;

// Item IDs (1..24)
enum EWWItemId
{
    WWI_NONE = 0,
    WWI_PEACEKEEPER = 1,
    WWI_WOODAXE = 2,
    WWI_PICKAXE = 3,
    WWI_AMMO_LEAD = 4,
    WWI_AMMO_SILVER = 5,
    WWI_AMMO_SALT = 6,
    WWI_TIMBER = 7,
    WWI_IRON_ORE = 8,
    WWI_SILVER_ORE = 9,
    WWI_COAL = 10,
    WWI_DESERT_HERB = 11,
    WWI_CURSED_BONE = 12,
    WWI_SNAKE_OIL = 13,
    WWI_ROAST_RATION = 14,
    WWI_WHISKEY = 15,
    WWI_KIT_CAMPFIRE = 16,
    WWI_KIT_WORKBENCH = 17,
    WWI_KIT_STASH = 18,
    WWI_KIT_BARRICADE = 19,
    WWI_KIT_BEDROLL = 20,
    WWI_BOUNTY_WRNT = 21,
    WWI_RIFT_RELIC = 22,
    WWI_GOLD_BAG = 23,
    WWI_CRYPT_KEY = 24
};

// Categories matching Fallout NV iAssist + Deus Ex organization
enum EWWCategory
{
    WWCAT_ALL = 0,
    WWCAT_WEAPONS = 1,
    WWCAT_AMMO = 2,
    WWCAT_AID = 3,
    WWCAT_RESOURCES = 4,
    WWCAT_KITS = 5,
    WWCAT_QUEST = 6
};

class WW_ItemDB
{
    static clearscope string GetName(int id)
    {
        switch (id)
        {
            case WWI_PEACEKEEPER:   return "Eschaton Peacekeeper .45";
            case WWI_WOODAXE:       return "Woodcutter's Axe";
            case WWI_PICKAXE:       return "Miner's Iron Pickaxe";
            case WWI_AMMO_LEAD:     return ".45 Lead Cartridges";
            case WWI_AMMO_SILVER:   return "Silver-Cast Bullets";
            case WWI_AMMO_SALT:     return "Consecrated Salt Rounds";
            case WWI_TIMBER:        return "Cut Frontier Timber";
            case WWI_IRON_ORE:      return "Raw Iron Ore";
            case WWI_SILVER_ORE:    return "Black Hollow Silver Ore";
            case WWI_COAL:          return "Black Anthracite Coal";
            case WWI_DESERT_HERB:   return "Redbone Sage Herb";
            case WWI_CURSED_BONE:   return "Cursed Occult Bone";
            case WWI_SNAKE_OIL:     return "Snake Oil Healing Tonic";
            case WWI_ROAST_RATION:  return "Roast Turkey Ration";
            case WWI_WHISKEY:       return "Roy's Frontier Whiskey";
            case WWI_KIT_CAMPFIRE:  return "Campfire Kit";
            case WWI_KIT_WORKBENCH: return "Workbench Kit";
            case WWI_KIT_STASH:     return "Safe-Zone Stash Kit";
            case WWI_KIT_BARRICADE: return "Timber Barricade Kit";
            case WWI_KIT_BEDROLL:   return "Canvas Bedroll Kit";
            case WWI_BOUNTY_WRNT:   return "Outlaw Bounty Warrant";
            case WWI_RIFT_RELIC:    return "Black Hollow Rift Relic";
            case WWI_GOLD_BAG:      return "Frontier Gold Pouch";
            case WWI_CRYPT_KEY:     return "Weeping Cross Crypt Key";
        }
        return "Empty";
    }

    static clearscope string GetIcon(int id)
    {
        switch (id)
        {
            case WWI_PEACEKEEPER:   return "WWI_REV";
            case WWI_WOODAXE:       return "WWI_AXE";
            case WWI_PICKAXE:       return "WWI_PICK";
            case WWI_AMMO_LEAD:     return "WWI_LEAD";
            case WWI_AMMO_SILVER:   return "WWI_SILV";
            case WWI_AMMO_SALT:     return "WWI_SALT";
            case WWI_TIMBER:        return "WWI_WOOD";
            case WWI_IRON_ORE:      return "WWI_IRON";
            case WWI_SILVER_ORE:    return "WWI_SORE";
            case WWI_COAL:          return "WWI_COAL";
            case WWI_DESERT_HERB:   return "WWI_HERB";
            case WWI_CURSED_BONE:   return "WWI_BONE";
            case WWI_SNAKE_OIL:     return "WWI_TONC";
            case WWI_ROAST_RATION:  return "WWI_FOOD";
            case WWI_WHISKEY:       return "WWI_WHIS";
            case WWI_KIT_CAMPFIRE:  return "WWI_CAMP";
            case WWI_KIT_WORKBENCH: return "WWI_WORK";
            case WWI_KIT_STASH:     return "WWI_CHST";
            case WWI_KIT_BARRICADE: return "WWI_BARR";
            case WWI_KIT_BEDROLL:   return "WWI_BED";
            case WWI_BOUNTY_WRNT:   return "WWI_WRNT";
            case WWI_RIFT_RELIC:    return "WWI_RELC";
            case WWI_GOLD_BAG:      return "WWI_GOLD";
            case WWI_CRYPT_KEY:     return "WWI_KEY";
        }
        return "";
    }

    static clearscope int GetCategory(int id)
    {
        switch (id)
        {
            case WWI_PEACEKEEPER:
            case WWI_WOODAXE:
            case WWI_PICKAXE:       return WWCAT_WEAPONS;
            case WWI_AMMO_LEAD:
            case WWI_AMMO_SILVER:
            case WWI_AMMO_SALT:     return WWCAT_AMMO;
            case WWI_SNAKE_OIL:
            case WWI_ROAST_RATION:
            case WWI_WHISKEY:       return WWCAT_AID;
            case WWI_TIMBER:
            case WWI_IRON_ORE:
            case WWI_SILVER_ORE:
            case WWI_COAL:
            case WWI_DESERT_HERB:
            case WWI_CURSED_BONE:   return WWCAT_RESOURCES;
            case WWI_KIT_CAMPFIRE:
            case WWI_KIT_WORKBENCH:
            case WWI_KIT_STASH:
            case WWI_KIT_BARRICADE:
            case WWI_KIT_BEDROLL:   return WWCAT_KITS;
            case WWI_BOUNTY_WRNT:
            case WWI_RIFT_RELIC:
            case WWI_GOLD_BAG:
            case WWI_CRYPT_KEY:     return WWCAT_QUEST;
        }
        return WWCAT_ALL;
    }

    static clearscope string GetCatName(int cat)
    {
        switch (cat)
        {
            case WWCAT_ALL:       return "ALL";
            case WWCAT_WEAPONS:   return "WEAPONS";
            case WWCAT_AMMO:      return "AMMO";
            case WWCAT_AID:       return "AID";
            case WWCAT_RESOURCES: return "MATERIALS";
            case WWCAT_KITS:      return "CAMP KITS";
            case WWCAT_QUEST:     return "OCCULT/QUEST";
        }
        return "ALL";
    }

    static clearscope int GetMaxStack(int id)
    {
        // Deus Ex Inventory Mod style: weapons/tools take 1 slot (stack 1),
        // ammo/resources/consumables have generous expanded stacks!
        int c = GetCategory(id);
        if (c == WWCAT_WEAPONS) return 1;
        if (c == WWCAT_AMMO) return 250;
        if (c == WWCAT_RESOURCES) return 99;
        if (c == WWCAT_AID) return 50;
        if (c == WWCAT_KITS) return 20;
        return 50;
    }

    static clearscope int GetValue(int id)
    {
        switch (id)
        {
            case WWI_PEACEKEEPER:   return 120;
            case WWI_WOODAXE:       return 35;
            case WWI_PICKAXE:       return 45;
            case WWI_AMMO_LEAD:     return 2;
            case WWI_AMMO_SILVER:   return 8;
            case WWI_AMMO_SALT:     return 7;
            case WWI_TIMBER:        return 4;
            case WWI_IRON_ORE:      return 7;
            case WWI_SILVER_ORE:    return 18;
            case WWI_COAL:          return 6;
            case WWI_DESERT_HERB:   return 8;
            case WWI_CURSED_BONE:   return 15;
            case WWI_SNAKE_OIL:     return 24;
            case WWI_ROAST_RATION:  return 18;
            case WWI_WHISKEY:       return 14;
            case WWI_KIT_CAMPFIRE:  return 25;
            case WWI_KIT_WORKBENCH: return 55;
            case WWI_KIT_STASH:     return 45;
            case WWI_KIT_BARRICADE: return 22;
            case WWI_KIT_BEDROLL:   return 28;
            case WWI_BOUNTY_WRNT:   return 0;
            case WWI_RIFT_RELIC:    return 150;
            case WWI_GOLD_BAG:      return 30;
            case WWI_CRYPT_KEY:     return 0;
        }
        return 1;
    }

    static clearscope string GetDesc(int id)
    {
        switch (id)
        {
            case WWI_PEACEKEEPER:   return "Single-action six-shooter (1 slot). Manual hammer cock, 6 individual chambers, Lead/Silver/Salt ammo.";
            case WWI_WOODAXE:       return "Heavy frontier axe (1 slot). Equip [Slot 8] to chop standing Pine, Oak, Juniper & Dead trees into logs.";
            case WWI_PICKAXE:       return "Forged miner's pick (1 slot). Equip [Slot 9] to mine Iron, Silver & Coal rock veins.";
            case WWI_AMMO_LEAD:     return "Standard .45 brass cartridges for the Eschaton Peacekeeper. Press [G] to switch loaded round type.";
            case WWI_AMMO_SILVER:   return "Hand-cast silver rounds. Deals 2.5x holy damage vs Undead, Cultists, Preachers & Rift Horrors.";
            case WWI_AMMO_SALT:     return "Rock salt & consecrated ash shells. Violently staggers Shades, Demons & spectral beasts.";
            case WWI_TIMBER:        return "Fresh-cut logs felled from frontier trees. Essential for campfires, workbenches, barricades & tools.";
            case WWI_IRON_ORE:      return "Rust-red iron ore mined from canyon & Black Hollow veins. Used for bullets, tools & chests.";
            case WWI_SILVER_ORE:    return "Lustrous silver seam from Black Hollow Mine. Smelt at a Workbench to cast Silver Bullets.";
            case WWI_COAL:          return "Dense black coal mined underground. Fuels campfires, forging, and black-powder cartridges.";
            case WWI_DESERT_HERB:   return "Bitter desert sage harvested from canyon scrub. Brew into Snake Oil Tonic or eat raw (+8 HP).";
            case WWI_CURSED_BONE:   return "Rune-etched bone from cemetery horrors. Grind with coal for Consecrated Salt Rounds.";
            case WWI_SNAKE_OIL:     return "Frontier restorative tonic. Use to recover +35 HP and steady your gun hand.";
            case WWI_ROAST_RATION:  return "Hot camp-roasted turkey dinner. Use to recover +45 HP and +15 Armor.";
            case WWI_WHISKEY:       return "Strong amber rye from Roy's Saloon. Restores +20 HP and boosts nerve (+15 Armor).";
            case WWI_KIT_CAMPFIRE:  return "Use to place a burning frontier Campfire in the world. Warms, heals, and cooks rations.";
            case WWI_KIT_WORKBENCH: return "Use to build a Crafting Workbench. Interact [E] to craft ammo, tools, tonics & camp kits.";
            case WWI_KIT_STASH:     return "Use to build an Iron-Bound Stash Chest linked to your Dustwater Safe-Zone Shared Stash.";
            case WWI_KIT_BARRICADE: return "Use to erect a solid Spiked Timber Barricade blocking enemy fire and chargers.";
            case WWI_KIT_BEDROLL:   return "Use to unroll a Canvas Bedroll. Interact [E] to rest, fully heal, and shift day/night.";
            case WWI_BOUNTY_WRNT:   return "Sheriff Vance's stamped frontier bounty sheet: Redbone Boss, Rift Guardian, Preacher & Black Hand Burt.";
            case WWI_RIFT_RELIC:    return "Pulsing blue crystal shard torn from the Black Hollow Rift. Valuable to Preacher Caleb & Ada.";
            case WWI_GOLD_BAG:      return "Heavy sack of frontier gold coins. Use to bank +$30 directly into your frontier purse.";
            case WWI_CRYPT_KEY:     return "Rusted iron key to Weeping Cross mausoleums and the subterranean path to Tempio Del Diablo.";
        }
        return "";
    }

    static clearscope string GetPickupClass(int id)
    {
        switch (id)
        {
            case WWI_TIMBER:      return "WW_DropTimber";
            case WWI_IRON_ORE:    return "WW_DropIron";
            case WWI_SILVER_ORE:  return "WW_DropSilver";
            case WWI_COAL:        return "WW_DropCoal";
            case WWI_DESERT_HERB: return "WW_DropHerb";
            case WWI_CURSED_BONE: return "WW_DropBone";
            case WWI_SNAKE_OIL:   return "WW_DropSnakeOil";
            case WWI_GOLD_BAG:    return "WW_DropGold";
            default:              return "WW_DropGeneric";
        }
    }
}

// ============================================================================
// Persistent Player State Inventory Carrier (survives Hub Travel + Save/Load!)
// ============================================================================
class WW_PlayerState : Inventory
{
    bool initialized;

    // 36-slot Grid Inventory (1-slot weapons + expanded stack sizes)
    int invId[WW_INV_SLOTS];
    int invQty[WW_INV_SLOTS];

    // 36-slot Blood West Shared Safe-Zone Stash (accessible at Dustwater & built chests)
    int stashId[WW_STASH_SLOTS];
    int stashQty[WW_STASH_SLOTS];

    // RPG Stats, Purse, Skills (Fallout New Vegas skill checks)
    int dollars;
    int xp;
    int playerLevel;
    int skillGuns;
    int skillBarter;
    int skillLore;
    int skillSurvival;

    // Kenshi Faction & Territory World States (lasting consequences across maps)
    int repTown;        // Dustwater Settlers
    int repOutlaws;     // Black Hand / Redbone Bandits
    int repMiners;      // Black Hollow Prospectors
    int repOccult;      // Cursed Flock / Rift
    int bossRedboneDead;
    int bossRiftDead;
    int bossPreacherDead;
    int bossBurtDead;
    int bountyClaimedMask; // bit 1=Redbone, 2=Rift, 4=Preacher, 8=BlackHandBurt
    int outlawKills;
    int horrorKills;
    int townProsperity; // 0=Besieged, 1=Guarded, 2=Prospering, 3=Liberated Frontier

    // Exploration & Survival Telemetry
    int discoveredMapsMask; // bit 0..8 = WW01..WW04, MF01..MF05
    int treesChopped;
    int oresMined;
    int itemsCrafted;
    int structuresBuilt;
    int timeOfDay;          // 0=Morning, 1=High Noon, 2=Sunset, 3=Midnight
    int intelFlags;         // bit 1=Ada Silver Recipe, 2=Jed Tunnel Lore, 4=Caleb Rift Lore, 8=Vance Bonus Bounty

    // Guns of Eschaton Peacekeeper 6-Chamber Revolver State
    // Chamber values: 0=Empty, 1=Lead .45, 2=Silver, 3=Consecrated Salt, 4=Spent Brass Casing
    int chamber[6];
    int cylIndex;
    bool hammerCocked;
    int selectedAmmoType;   // 1=Lead, 2=Silver, 3=Salt

    // Recent status toast message
    string lastToast;
    int toastTimer;

    Default
    {
        Inventory.MaxAmount 1;
        +INVENTORY.UNDROPPABLE;
        +INVENTORY.UNTOSSABLE;
        +INVENTORY.HUBPOWER;
        +INVENTORY.PERSISTENTPOWER;
    }

    static clearscope WW_PlayerState Find(Actor mo)
    {
        if (!mo) return null;
        return WW_PlayerState(mo.FindInventory("WW_PlayerState"));
    }

    static WW_PlayerState Get(Actor mo)
    {
        if (!mo) return null;
        let st = WW_PlayerState(mo.FindInventory("WW_PlayerState"));
        if (!st)
        {
            mo.GiveInventory("WW_PlayerState", 1);
            st = WW_PlayerState(mo.FindInventory("WW_PlayerState"));
        }
        if (st && !st.initialized)
        {
            st.InitDefaults();
        }
        return st;
    }

    void InitDefaults()
    {
        initialized = true;
        dollars = 85;
        xp = 0;
        playerLevel = 1;
        skillGuns = 42;
        skillBarter = 36;
        skillLore = 35;
        skillSurvival = 40;

        repTown = 25;
        repOutlaws = -35;
        repMiners = 15;
        repOccult = -50;
        townProsperity = 0;
        timeOfDay = 1; // High Noon start in Dustwater

        // Load Peacekeeper cylinder: 4 Lead + 2 Silver ready in the 6 chambers!
        chamber[0] = 1;
        chamber[1] = 1;
        chamber[2] = 1;
        chamber[3] = 1;
        chamber[4] = 2;
        chamber[5] = 2;
        cylIndex = 0;
        hammerCocked = false;
        selectedAmmoType = 1;

        // Starter frontier satchel (Deus Ex 1-slot tools/weapons + starter supplies)
        AddItem(WWI_PEACEKEEPER, 1);
        AddItem(WWI_WOODAXE, 1);
        AddItem(WWI_PICKAXE, 1);
        AddItem(WWI_AMMO_LEAD, 24);
        AddItem(WWI_AMMO_SILVER, 6);
        AddItem(WWI_AMMO_SALT, 6);
        AddItem(WWI_SNAKE_OIL, 2);
        AddItem(WWI_ROAST_RATION, 1);
        AddItem(WWI_TIMBER, 4);
        AddItem(WWI_IRON_ORE, 2);
        AddItem(WWI_COAL, 2);
        AddItem(WWI_BOUNTY_WRNT, 1);

        // Starter Blood West Shared Safe-Zone Stash in Dustwater Crossing!
        AddStash(WWI_TIMBER, 6);
        AddStash(WWI_IRON_ORE, 4);
        AddStash(WWI_SILVER_ORE, 2);
        AddStash(WWI_COAL, 3);
        AddStash(WWI_DESERT_HERB, 3);
        AddStash(WWI_SNAKE_OIL, 2);
        AddStash(WWI_AMMO_LEAD, 18);
        AddStash(WWI_KIT_CAMPFIRE, 1);

        Toast("Welcome to Dustwater Crossing! [I] Satchel | [8] Axe | [9] Pickaxe | [2] Peacekeeper | [J] Journal");
    }

    void Toast(string msg, int tics = 140)
    {
        lastToast = msg;
        toastTimer = tics;
    }

    // ---- Inventory Grid Helpers ----
    clearscope int CountItem(int id)
    {
        int total = 0;
        for (int i = 0; i < WW_INV_SLOTS; i++)
            if (invId[i] == id) total += invQty[i];
        return total;
    }

    clearscope int CountStash(int id)
    {
        int total = 0;
        for (int i = 0; i < WW_STASH_SLOTS; i++)
            if (stashId[i] == id) total += stashQty[i];
        return total;
    }

    clearscope int CountWithStash(int id, bool includeStash)
    {
        int t = CountItem(id);
        if (includeStash) t += CountStash(id);
        return t;
    }

    bool AddItem(int id, int qty)
    {
        if (id == WWI_NONE || qty <= 0) return false;
        int cap = WW_ItemDB.GetMaxStack(id);
        int rem = qty;
        // 1. Top off existing stacks first
        for (int i = 0; i < WW_INV_SLOTS && rem > 0; i++)
        {
            if (invId[i] == id && invQty[i] < cap)
            {
                int add = min(rem, cap - invQty[i]);
                invQty[i] += add;
                rem -= add;
            }
        }
        // 2. Fill empty slots
        for (int i = 0; i < WW_INV_SLOTS && rem > 0; i++)
        {
            if (invId[i] == WWI_NONE)
            {
                int add = min(rem, cap);
                invId[i] = id;
                invQty[i] = add;
                rem -= add;
            }
        }
        return rem < qty;
    }

    bool RemoveItem(int id, int qty)
    {
        if (CountItem(id) < qty) return false;
        int rem = qty;
        for (int i = WW_INV_SLOTS - 1; i >= 0 && rem > 0; i--)
        {
            if (invId[i] == id)
            {
                int take = min(rem, invQty[i]);
                invQty[i] -= take;
                rem -= take;
                if (invQty[i] <= 0)
                {
                    invId[i] = WWI_NONE;
                    invQty[i] = 0;
                }
            }
        }
        return true;
    }

    bool RemoveWithStash(int id, int qty, bool includeStash)
    {
        if (CountWithStash(id, includeStash) < qty) return false;
        int rem = qty;
        for (int i = WW_INV_SLOTS - 1; i >= 0 && rem > 0; i--)
        {
            if (invId[i] == id)
            {
                int take = min(rem, invQty[i]);
                invQty[i] -= take;
                rem -= take;
                if (invQty[i] <= 0) { invId[i] = WWI_NONE; invQty[i] = 0; }
            }
        }
        if (includeStash && rem > 0)
        {
            for (int i = WW_STASH_SLOTS - 1; i >= 0 && rem > 0; i--)
            {
                if (stashId[i] == id)
                {
                    int take = min(rem, stashQty[i]);
                    stashQty[i] -= take;
                    rem -= take;
                    if (stashQty[i] <= 0) { stashId[i] = WWI_NONE; stashQty[i] = 0; }
                }
            }
        }
        return rem == 0;
    }

    bool AddStash(int id, int qty)
    {
        if (id == WWI_NONE || qty <= 0) return false;
        int cap = WW_ItemDB.GetMaxStack(id);
        int rem = qty;
        for (int i = 0; i < WW_STASH_SLOTS && rem > 0; i++)
        {
            if (stashId[i] == id && stashQty[i] < cap)
            {
                int add = min(rem, cap - stashQty[i]);
                stashQty[i] += add;
                rem -= add;
            }
        }
        for (int i = 0; i < WW_STASH_SLOTS && rem > 0; i++)
        {
            if (stashId[i] == WWI_NONE)
            {
                int add = min(rem, cap);
                stashId[i] = id;
                stashQty[i] = add;
                rem -= add;
            }
        }
        return rem < qty;
    }

    bool SplitSlot(int slot)
    {
        if (slot < 0 || slot >= WW_INV_SLOTS) return false;
        if (invId[slot] == WWI_NONE || invQty[slot] < 2) return false;
        int emptySlot = -1;
        for (int i = 0; i < WW_INV_SLOTS; i++)
        {
            if (invId[i] == WWI_NONE) { emptySlot = i; break; }
        }
        if (emptySlot < 0) return false;
        int half = invQty[slot] / 2;
        invQty[slot] -= half;
        invId[emptySlot] = invId[slot];
        invQty[emptySlot] = half;
        return true;
    }

    void SortAndStackInventory()
    {
        // Compact and merge identical stacks, sorted by Category then ItemID
        int counts[32];
        for (int i = 0; i < 32; i++) counts[i] = 0;
        for (int i = 0; i < WW_INV_SLOTS; i++)
        {
            if (invId[i] > 0 && invId[i] < 32)
                counts[invId[i]] += invQty[i];
            invId[i] = WWI_NONE;
            invQty[i] = 0;
        }
        for (int cat = WWCAT_WEAPONS; cat <= WWCAT_QUEST; cat++)
        {
            for (int id = 1; id <= 24; id++)
            {
                if (counts[id] > 0 && WW_ItemDB.GetCategory(id) == cat)
                    AddItem(id, counts[id]);
            }
        }
    }

    void SortAndStackStash()
    {
        int counts[32];
        for (int i = 0; i < 32; i++) counts[i] = 0;
        for (int i = 0; i < WW_STASH_SLOTS; i++)
        {
            if (stashId[i] > 0 && stashId[i] < 32)
                counts[stashId[i]] += stashQty[i];
            stashId[i] = WWI_NONE;
            stashQty[i] = 0;
        }
        for (int cat = WWCAT_WEAPONS; cat <= WWCAT_QUEST; cat++)
        {
            for (int id = 1; id <= 24; id++)
            {
                if (counts[id] > 0 && WW_ItemDB.GetCategory(id) == cat)
                    AddStash(id, counts[id]);
            }
        }
    }

    int DepositAllMaterialsToStash()
    {
        // Fallout NV iAssist "Store Crafting Materials" action
        int moved = 0;
        for (int i = 0; i < WW_INV_SLOTS; i++)
        {
            int id = invId[i];
            if (id != WWI_NONE && WW_ItemDB.GetCategory(id) == WWCAT_RESOURCES)
            {
                int q = invQty[i];
                if (AddStash(id, q))
                {
                    invId[i] = WWI_NONE;
                    invQty[i] = 0;
                    moved += q;
                }
            }
        }
        SortAndStackStash();
        return moved;
    }

    void GrantXP(int amount)
    {
        xp += amount;
        while (xp >= playerLevel * 120)
        {
            xp -= playerLevel * 120;
            playerLevel++;
            skillGuns += 6;
            skillBarter += 5;
            skillLore += 5;
            skillSurvival += 5;
            Toast(String.Format("LEVEL UP! Frontier Level %d (+Guns/Barter/Lore/Survival)", playerLevel), 160);
        }
    }

    void RecalcTownProsperity()
    {
        int bosses = bossRedboneDead + bossRiftDead + bossPreacherDead + bossBurtDead;
        if (bosses >= 4) townProsperity = 3;
        else if (bosses >= 2) townProsperity = 2;
        else if (bosses >= 1 || outlawKills >= 6) townProsperity = 1;
        else townProsperity = 0;
    }

    clearscope string GetTownStateName()
    {
        switch (townProsperity)
        {
            case 0: return "BESIEGED FRONTIER";
            case 1: return "FORTIFIED OUTPOST";
            case 2: return "THRIVING SETTLEMENT";
            case 3: return "LIBERATED FRONTIER";
        }
        return "FRONTIER";
    }

    void MarkMapDiscovered(string mname)
    {
        string u = mname.MakeUpper();
        int bit = -1;
        if (u == "WW01") bit = 0;
        else if (u == "WW02") bit = 1;
        else if (u == "WW03") bit = 2;
        else if (u == "WW04") bit = 3;
        else if (u == "MF01") bit = 4;
        else if (u == "MF02") bit = 5;
        else if (u == "MF03") bit = 6;
        else if (u == "MF04") bit = 7;
        else if (u == "MF05") bit = 8;
        if (bit >= 0) discoveredMapsMask |= (1 << bit);
    }

    clearscope int CountDiscoveredMaps()
    {
        int c = 0;
        for (int b = 0; b < 9; b++)
            if (discoveredMapsMask & (1 << b)) c++;
        return c;
    }
}

// ============================================================================
// Physical World Item Pickups (Dropped by Trees, Ore Veins, Enemies, or Player Drop)
// ============================================================================
class WW_WorldPickup : Actor
{
    int wwItemId;
    int wwQty;
    property WWItemId: wwItemId;
    property WWQty: wwQty;

    Default
    {
        Radius 16;
        Height 20;
        +SPECIAL;
        +NOGRAVITY;
        WW_WorldPickup.WWItemId WWI_TIMBER;
        WW_WorldPickup.WWQty 1;
    }

    override void PostBeginPlay()
    {
        Super.PostBeginPlay();
        bNoGravity = false;
    }

    override void Touch(Actor toucher)
    {
        if (!toucher || !toucher.player) return;
        let st = WW_PlayerState.Get(toucher);
        if (!st) return;
        if (st.AddItem(wwItemId, max(1, wwQty)))
        {
            toucher.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast(String.Format("+%d %s", max(1, wwQty), WW_ItemDB.GetName(wwItemId)), 80);
            Destroy();
        }
    }

    States
    {
    Spawn:
        WWLO A -1;
        Stop;
    }
}

class WW_DropTimber : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_TIMBER; WW_WorldPickup.WWQty 1; Scale 0.9; }
    States { Spawn: WWLO A -1; Stop; }
}

class WW_DropIron : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_IRON_ORE; WW_WorldPickup.WWQty 1; Scale 0.9; }
    States { Spawn: WWIO A -1; Stop; }
}

class WW_DropSilver : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_SILVER_ORE; WW_WorldPickup.WWQty 1; Scale 0.9; }
    States { Spawn: WWSO A -1; Stop; }
}

class WW_DropCoal : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_COAL; WW_WorldPickup.WWQty 1; Scale 0.9; }
    States { Spawn: WWCO A -1; Stop; }
}

class WW_DropHerb : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_DESERT_HERB; WW_WorldPickup.WWQty 1; Scale 0.95; }
    States { Spawn: WWHB A -1; Stop; }
}

class WW_DropBone : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_CURSED_BONE; WW_WorldPickup.WWQty 1; Scale 0.95; }
    States { Spawn: WWBK A -1; Stop; }
}

class WW_DropSnakeOil : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_SNAKE_OIL; WW_WorldPickup.WWQty 1; Scale 0.95; }
    States { Spawn: MFB1 A -1; Stop; }
}

class WW_DropGold : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_GOLD_BAG; WW_WorldPickup.WWQty 1; Scale 0.95; }
    States { Spawn: MFGD A -1; Stop; }
}

class WW_DropGeneric : WW_WorldPickup
{
    Default { WW_WorldPickup.WWItemId WWI_TIMBER; WW_WorldPickup.WWQty 1; Scale 0.85; }
    States { Spawn: MFBK A -1; Stop; }
}
