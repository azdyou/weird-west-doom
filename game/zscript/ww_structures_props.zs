// ============================================================================
// THE WEIRD WEST — Interactive Frontier Structures, Stations, Directional
// Signposts (ZERO Teleporters!), Cemetery/Mine/Wilderness 2D Props & Flora
// ============================================================================

// ---- Base Interactive World Object ----
class WW_Interactable : Actor
{
    string promptText;
    property PromptText: promptText;

    Default
    {
        Radius 22;
        Height 44;
        +SOLID;
        WW_Interactable.PromptText "Interact [E]";
    }
}

// ---- Crafting Workbench (opens Real Interactive Graphical Crafting UI!) ----
class WW_Workbench : WW_Interactable
{
    Default
    {
        Radius 26;
        Height 48;
        Scale 1.05;
        WW_Interactable.PromptText "[E] Frontier Crafting Workbench (Ammo, Tools, Tonics & Kits)";
    }
    States { Spawn: WWWB A -1; Stop; }
}

// ---- Blacksmith Forge Anvil (opens Crafting UI focused on Forging/Silver) ----
class WW_Anvil : WW_Interactable
{
    Default
    {
        Radius 20;
        Height 42;
        Scale 1.0;
        WW_Interactable.PromptText "[E] Blacksmith Forge & Anvil (Cast Silver & Iron Gear)";
    }
    States { Spawn: WWAN A -1; Stop; }
}

// ---- Blood West Safe-Zone Shared Stash Chest (opens 2-Pane Stash Transfer UI!) ----
class WW_StashChest : WW_Interactable
{
    bool isOpen;
    Default
    {
        Radius 22;
        Height 36;
        Scale 1.0;
        WW_Interactable.PromptText "[E] Safe-Zone Shared Stash Chest (2-Pane Transfer & iAssist Store)";
    }
    void SetOpenVisual(bool o)
    {
        isOpen = o;
        if (o) SetStateLabel("OpenState");
        else SetStateLabel("Spawn");
    }
    States
    {
    Spawn:     WWCH A -1; Stop;
    OpenState: WWCH B -1; Stop;
    }
}

// ---- Lootable Frontier Supply Crate / Outlaw Footlocker ----
class WW_LootContainer : WW_Interactable
{
    bool looted;
    int lootTier; // 0=Town/Canyon Supply, 1=Mine Supply, 2=Occult Crypt
    property LootTier: lootTier;

    Default
    {
        Radius 20;
        Height 34;
        Scale 0.95;
        WW_LootContainer.LootTier 0;
        WW_Interactable.PromptText "[E] Search Frontier Supply Chest";
    }

    void OpenLoot(Actor mo)
    {
        if (looted)
        {
            let st = WW_PlayerState.Get(mo);
            if (st) st.Toast("This supply chest is already empty.", 60);
            return;
        }
        looted = true;
        SetStateLabel("Opened");
        let st = WW_PlayerState.Get(mo);
        if (!st) return;
        mo.A_StartSound("ww/loot", CHAN_ITEM);
        if (lootTier == 0)
        {
            st.AddItem(WWI_AMMO_LEAD, 8);
            st.AddItem(WWI_SNAKE_OIL, 1);
            st.AddItem(WWI_TIMBER, 2);
            st.dollars += 15;
            st.Toast("Looted Supply Chest: +8 .45 Lead, +1 Snake Oil, +2 Timber, +$15!", 110);
        }
        else if (lootTier == 1)
        {
            st.AddItem(WWI_IRON_ORE, 3);
            st.AddItem(WWI_SILVER_ORE, 2);
            st.AddItem(WWI_COAL, 3);
            st.AddItem(WWI_AMMO_SILVER, 4);
            st.Toast("Looted Miner's Locker: +3 Iron, +2 Silver Ore, +3 Coal, +4 Silver Bullets!", 110);
        }
        else
        {
            st.AddItem(WWI_CURSED_BONE, 3);
            st.AddItem(WWI_AMMO_SALT, 6);
            st.AddItem(WWI_SNAKE_OIL, 2);
            st.AddItem(WWI_CRYPT_KEY, 1);
            st.Toast("Looted Crypt Reliquary: +3 Cursed Bone, +6 Salt Rounds, +2 Snake Oil, Crypt Key!", 120);
        }
        promptText = "Empty Frontier Chest (Searched)";
    }

    States
    {
    Spawn:  WWCH A -1; Stop;
    Opened: WWCH B -1; Stop;
    }
}

class WW_MineLocker : WW_LootContainer { Default { WW_LootContainer.LootTier 1; WW_Interactable.PromptText "[E] Search Prospector's Footlocker"; } }
class WW_CryptReliquary : WW_LootContainer { Default { WW_LootContainer.LootTier 2; WW_Interactable.PromptText "[E] Search Occult Reliquary"; } }

// ---- Survivalism Animated Burning Campfire (LOG2 B..H flames + healing warmth + cooking!) ----
class WW_Campfire : WW_Interactable
{
    int healTick;
    Default
    {
        Radius 18;
        Height 26;
        Scale 1.0;
        WW_Interactable.PromptText "[E] Frontier Campfire (Cook Rations, Brew Tonics & Warmth)";
    }

    override void Tick()
    {
        Super.Tick();
        healTick++;
        if (healTick >= 70)
        {
            healTick = 0;
            // Warm nearby player slowly (+2 HP up to 100)
            for (int i = 0; i < MAXPLAYERS; i++)
            {
                if (!playeringame[i] || !players[i].mo) continue;
                let p = players[i].mo;
                if (Distance3D(p) < 120 && p.health > 0 && p.health < 100)
                    p.GiveBody(2, 100);
            }
        }
    }

    States
    {
    Spawn:
        LOG2 B 5 Bright;
        LOG2 C 5 Bright;
        LOG2 D 5 Bright;
        LOG2 E 5 Bright;
        LOG2 F 5 Bright;
        LOG2 G 5 Bright;
        LOG2 H 5 Bright;
        Loop;
    }
}

// ---- Buildable Frontier Canvas Bedroll (Rest, Heal & Advance Time of Day) ----
class WW_Bedroll : WW_Interactable
{
    Default
    {
        Radius 22;
        Height 12;
        -SOLID;
        WW_Interactable.PromptText "[E] Canvas Bedroll (Rest to Full Health & Advance Day/Night)";
    }

    void RestPlayer(Actor mo)
    {
        if (!mo) return;
        let st = WW_PlayerState.Get(mo);
        mo.GiveBody(100, 100);
        mo.A_StartSound("ww/quest/up", CHAN_ITEM);
        if (st)
        {
            st.timeOfDay = (st.timeOfDay + 1) % 4;
            string tod = "High Noon";
            if (st.timeOfDay == 0) tod = "Frontier Dawn";
            else if (st.timeOfDay == 2) tod = "Red Canyon Sunset";
            else if (st.timeOfDay == 3) tod = "Moonlit Midnight";
            st.Toast(String.Format("Rested on Bedroll — Health restored to 100%%! Time: %s", tod), 120);
        }
    }

    States { Spawn: WWBD A -1; Stop; }
}

// ---- Buildable Spiked Timber Barricade (Solid Combat Cover!) ----
class WW_Barricade : Actor
{
    Default
    {
        Radius 26;
        Height 48;
        Health 220;
        Mass 99999;
        +SOLID;
        +SHOOTABLE;
        +NOBLOOD;
        +DONTTHRUST;
        Scale 1.1;
    }
    States
    {
    Spawn:
        WWBR A -1;
        Stop;
    Death:
        WWBR A 4 A_StartSound("ww/build/wood", CHAN_BODY);
        Stop;
    }
}

// ---- READABLE DIRECTIONAL SIGNPOST (ZERO TELEPORTATION! Geographic Directions Only!) ----
class WW_Signpost : WW_Interactable
{
    int signId;
    property SignId: signId;

    Default
    {
        Radius 14;
        Height 64;
        Scale 1.05;
        WW_Signpost.SignId 0;
        WW_Interactable.PromptText "[E] Read Trail Signpost";
    }

    override void PostBeginPlay()
    {
        Super.PostBeginPlay();
        if (args[0] > 0) signId = args[0];
    }

    string GetDirections()
    {
        switch (signId)
        {
            case 0: return "DUSTWATER CROSSROADS: NORTH -> Redbone Canyon & Pine Ridge | SOUTH -> Weeping Cross Cemetery | WEST -> Sunrise Road (MF01) | EAST -> Rio Lobo Border Pass (MF04)";
            case 1: return "NORTH CANYON GATE: Follow the red dirt road ahead to enter Redbone Canyon & Pine Ridge (WW02). Watch for outlaw camps & timber groves!";
            case 2: return "SOUTH CEMETERY ROAD: Follow the iron-fenced trail ahead to reach Weeping Cross Cemetery (WW04). Bring Silver Bullets!";
            case 3: return "WEST FRONTIER ROAD: Follow the wagon road ahead to ride into Sunrise Territory (DBP30 MF01 — The Magnificent Five)!";
            case 4: return "EAST BORDER PASS: Follow the canyon road ahead toward Assault on Rio Lobo (MF04) & Black Hand Burt's stronghold in Corbucci (MF05)!";
            case 5: return "REDBONE CANYON FORK: EAST -> Black Hollow Mine Entrance (WW03) | SOUTHWEST -> Chaco Canyon Pass (MF03) | SOUTH -> Dustwater Crossing (WW01)";
            case 6: return "BLACK HOLLOW MINE SIGN: DANGER — Deep Shafts! Equip Pickaxe [Slot 9] for Iron/Silver veins. Deep East Tunnel connects toward Weeping Cross!";
            case 7: return "WEEPING CROSS CEMETERY: NORTH GATE -> Dustwater Road (WW01) | CRYPT STAIRS -> Subterranean Trail to Tempio Del Diablo (MF02)";
        }
        return "FRONTIER TRAIL SIGN: Follow the physical road and landmarks to neighboring territories.";
    }

    States { Spawn: WWSG A -1; Stop; }
}

// ---- Physical Frontier Return Trail Arch (placed at road entry of MF01..MF05) ----
class WW_FrontierReturnArch : WW_Interactable
{
    Default
    {
        Radius 22;
        Height 72;
        -SOLID;
        Scale 1.15;
        WW_Interactable.PromptText "[E] Return along Frontier Trail to Dustwater Crossing (WW01)";
    }
    States { Spawn: WWGA A -1 Bright; Stop; }
}

// ---- Harvestable Wild Berry Bush & Redbone Sage Herb ----
class WW_HerbBush : WW_Interactable
{
    bool picked;
    Default
    {
        Radius 14;
        Height 24;
        -SOLID;
        Scale 1.1;
        WW_Interactable.PromptText "[E] Harvest Redbone Sage Herb";
    }
    void Harvest(Actor mo)
    {
        if (picked) return;
        picked = true;
        let st = WW_PlayerState.Get(mo);
        if (st)
        {
            st.AddItem(WWI_DESERT_HERB, 2);
            mo.A_StartSound("ww/loot", CHAN_ITEM);
            st.Toast("Harvested +2 Redbone Sage Herb!", 80);
        }
        Destroy();
    }
    States { Spawn: BPLN A -1; Stop; }
}

// ---- Pure 2D Retro Atmospheric Props (Cemetery, Mine, Town & Wilderness Clutter!) ----
class WW_Tombstone1 : Actor { Default { Radius 14; Height 46; +SOLID; Scale 1.05; } States { Spawn: WWTM A -1; Stop; } }
class WW_Tombstone2 : Actor { Default { Radius 14; Height 52; +SOLID; Scale 1.05; } States { Spawn: WWTM B -1; Stop; } }
class WW_Tombstone3 : Actor { Default { Radius 14; Height 44; +SOLID; Scale 1.05; } States { Spawn: WWTM C -1; Stop; } }
class WW_OilLantern : Actor { Default { Radius 10; Height 34; -SOLID; Scale 0.95; } States { Spawn: WWLN AB 8 Bright; Loop; } }
class WW_MineCart   : Actor { Default { Radius 24; Height 40; +SOLID; Scale 1.1; } States { Spawn: WWMC A -1; Stop; } }
class WW_BonePile   : Actor { Default { Radius 14; Height 14; -SOLID; Scale 1.0; } States { Spawn: WWBN A -1; Stop; } }

// Survivalism Daggerfall / NecroRocks / Dead Swamp Flora Props
class WW_Bush1      : Actor { Default { Radius 14; Height 28; -SOLID; Scale 1.0; } States { Spawn: BUSN A -1; Stop; } }
class WW_DesertShrub: Actor { Default { Radius 12; Height 28; -SOLID; Scale 1.1; } States { Spawn: DFFA C -1; Stop; } }
class WW_WildFlower : Actor { Default { Radius 10; Height 22; -SOLID; Scale 1.1; } States { Spawn: DFFA X -1; Stop; } }
class WW_Fern       : Actor { Default { Radius 12; Height 20; -SOLID; Scale 1.1; } States { Spawn: DFFB R -1; Stop; } }
class WW_SwampTree1 : Actor { Default { Radius 18; Height 108; +SOLID; Scale 1.05; } States { Spawn: NTRF A -1; Stop; } }
class WW_SwampTree2 : Actor { Default { Radius 18; Height 112; +SOLID; Scale 1.05; } States { Spawn: NTRK A -1; Stop; } }
class WW_FallenLog  : Actor { Default { Radius 20; Height 24; +SOLID; Scale 1.0; } States { Spawn: NTRI A -1; Stop; } }
class WW_OldStump   : Actor { Default { Radius 16; Height 26; +SOLID; Scale 1.0; } States { Spawn: NTRJ A -1; Stop; } }
class WW_BoulderRed : Actor { Default { Radius 22; Height 48; +SOLID; Scale 1.25; } States { Spawn: DFFB M -1; Stop; } }
class WW_BoulderGrey: Actor { Default { Radius 22; Height 44; +SOLID; Scale 1.2; } States { Spawn: DFFB C -1; Stop; } }
class WW_RockSpire  : Actor { Default { Radius 22; Height 82; +SOLID; Scale 1.3; } States { Spawn: DFFB A -1; Stop; } }
class WW_NecroRock1 : Actor { Default { Radius 20; Height 34; +SOLID; Scale 1.15; } States { Spawn: NROK A -1; Stop; } }
class WW_NecroRock2 : Actor { Default { Radius 20; Height 34; +SOLID; Scale 1.15; } States { Spawn: NROK D -1; Stop; } }
class WW_RootBoulder: Actor { Default { Radius 20; Height 44; +SOLID; Scale 1.15; } States { Spawn: DFFA Y -1; Stop; } }
class WW_DecidTree  : Actor { Default { Radius 18; Height 116; +SOLID; Scale 1.1; } States { Spawn: TREN A -1; Stop; } }
