// ============================================================================
// THE WEIRD WEST — Interactive 2D-Sprite NPCs, Persistent Stash, Trail Gates
// & Unlockable Dark-Souls-Style Interconnected Shortcuts
// ============================================================================

class WW_FriendlyNPC : Actor
{
    Default
    {
        Radius 22;
        Height 56;
        +SOLID
        +FRIENDLY
        +DONTTHRUST
        +NOTAUTOAIMED
        +INVULNERABLE
        -COUNTKILL
    }
}

class WW_SheriffHarlan : WW_FriendlyNPC
{
    int dialogueIdx;
    Default { Tag "Sheriff Harlan (Bounties & Intel)"; }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        A_Face(user);

        // Pay out any completed bounties first!
        if (user.CountInv("WW_Cleared_Outlaws") > 0 && user.CountInv("WW_Paid_Outlaws") == 0)
        {
            user.GiveInventory("WW_Paid_Outlaws", 1);
            user.GiveInventory("WW_BountyCash", 150);
            user.GiveInventory("Clip", 30);
            user.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Sheriff Harlan: 'Fine shooting at Redbone Ridge! Here's USD 150 & 30 rounds.'", 160);
            return true;
        }
        if (user.CountInv("WW_Cleared_Chapel") > 0 && user.CountInv("WW_Paid_Chapel") == 0)
        {
            user.GiveInventory("WW_Paid_Chapel", 1);
            user.GiveInventory("WW_BountyCash", 200);
            user.GiveInventory("WW_MatSilver", 2);
            user.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.85);
            WeirdWestHandler.Notify("Sheriff Harlan: 'That preacher at Weeping Cross is gone! Take USD 200 & 2 Silver.'", 160);
            return true;
        }
        if (user.CountInv("WW_Cleared_Rift") > 0 && user.CountInv("WW_Paid_Rift") == 0)
        {
            user.GiveInventory("WW_Paid_Rift", 1);
            user.GiveInventory("WW_BountyCash", 300);
            user.GiveInventory("WW_SilverRounds", 24);
            user.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.9);
            WeirdWestHandler.Notify("Sheriff Harlan: 'You sealed Blackvein Rift?! Dustwater owes you! +USD 300 & Silver Rounds.'", 175);
            return true;
        }

        // Cycle helpful frontier intel
        A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.5);
        int step = dialogueIdx % 3;
        dialogueIdx++;
        if (step == 0)
            WeirdWestHandler.Notify("Sheriff Harlan: 'West road hits Redbone Badlands. Outlaws dug in on the north mesa.'", 155);
        else if (step == 1)
            WeirdWestHandler.Notify("Sheriff Harlan: 'North road runs to Blackvein Mine. Miners woke something ungodly down deep.'", 155);
        else
            WeirdWestHandler.Notify("Sheriff Harlan: 'East lies Weeping Cross Cemetery. Hooded folk chant there after dusk.'", 155);
        return true;
    }

    States
    {
    Spawn:
        SHRF A -1;
        Stop;
    }
}

class WW_TraderSilas : WW_FriendlyNPC
{
    Default { Tag "Trader Silas (Frontier Supplies - USD 35)"; }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        A_Face(user);
        int cash = user.CountInv("WW_BountyCash");
        if (cash < 35)
        {
            WeirdWestHandler.Notify("Trader Silas: 'Need USD 35 for a supply pack (ammo + timber + iron + brimstone).'", 130);
            return true;
        }
        user.TakeInventory("WW_BountyCash", 35);
        user.GiveInventory("Clip", 24);
        user.GiveInventory("Shell", 6);
        user.GiveInventory("WW_MatWood", 2);
        user.GiveInventory("WW_MatIron", 1);
        user.GiveInventory("WW_MatBrimstone", 1);
        user.A_StartSound("misc/i_pkup", CHAN_AUTO, CHANF_UI, 0.85);
        WeirdWestHandler.Notify("Trader Silas: 'Pleasure doin' business! +24 Bullets, +6 Shells, +2 Wood, +1 Iron/Brim.'", 145);
        return true;
    }

    States
    {
    Spawn:
        BEGR A -1;
        Stop;
    }
}

class WW_ProspectorBoone : WW_FriendlyNPC
{
    int tipIdx;
    Default { Tag "Old Prospector Boone (Mining & Shortcuts)"; }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        A_Face(user);
        A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.5);
        int t = tipIdx % 3;
        tipIdx++;
        if (t == 0)
            WeirdWestHandler.Notify("Boone: 'Hit ore veins with [E] or your whip! Mine Silver in Blackvein to forge Silver Rounds.'", 155);
        else if (t == 1)
            WeirdWestHandler.Notify("Boone: 'There's a Rescue Lift deep in Blackvein Mine that pops right up onto Dustwater Bluff!'", 155);
        else
            WeirdWestHandler.Notify("Boone: 'Use the Workbench ([K]/[J]) to craft Barricades ([B]) & Campfires ([N]) before heading out.'", 155);
        return true;
    }

    States
    {
    Spawn:
        BEGR B -1;
        Stop;
    }
}

// ============================================================================
// PERSISTENT HUB STASH CHEST (Dustwater Crossing)
// ============================================================================
class WW_StashChest : Actor
{
    Default
    {
        Tag "Frontier Stash Chest (Persistent Storage)";
        Radius 26;
        Height 34;
        +SOLID
        +DONTTHRUST
        +NOGRAVITY
    }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        int carried = user.CountInv("WW_MatWood") + user.CountInv("WW_MatIron") +
                      user.CountInv("WW_MatSilver") + user.CountInv("WW_MatBrimstone") +
                      user.CountInv("WW_MatHerbs") + user.CountInv("WW_MatShard");
        int stored  = user.CountInv("WW_StashWood") + user.CountInv("WW_StashIron") +
                      user.CountInv("WW_StashSilver") + user.CountInv("WW_StashBrimstone") +
                      user.CountInv("WW_StashHerbs") + user.CountInv("WW_StashShard");

        if (carried > 0)
        {
            int w = user.CountInv("WW_MatWood");      if (w > 0) { user.TakeInventory("WW_MatWood", w);      user.GiveInventory("WW_StashWood", w); }
            int i = user.CountInv("WW_MatIron");      if (i > 0) { user.TakeInventory("WW_MatIron", i);      user.GiveInventory("WW_StashIron", i); }
            int s = user.CountInv("WW_MatSilver");    if (s > 0) { user.TakeInventory("WW_MatSilver", s);    user.GiveInventory("WW_StashSilver", s); }
            int b = user.CountInv("WW_MatBrimstone"); if (b > 0) { user.TakeInventory("WW_MatBrimstone", b); user.GiveInventory("WW_StashBrimstone", b); }
            int h = user.CountInv("WW_MatHerbs");     if (h > 0) { user.TakeInventory("WW_MatHerbs", h);     user.GiveInventory("WW_StashHerbs", h); }
            int e = user.CountInv("WW_MatShard");     if (e > 0) { user.TakeInventory("WW_MatShard", e);     user.GiveInventory("WW_StashShard", e); }
            A_StartSound("revolver/close", CHAN_BODY, 0, 0.85);
            WeirdWestHandler.Notify("Stored " .. carried .. " materials in Persistent Stash Chest (Use again to withdraw).", 130);
        }
        else if (stored > 0)
        {
            int w = user.CountInv("WW_StashWood");      if (w > 0) { user.TakeInventory("WW_StashWood", w);      user.GiveInventory("WW_MatWood", w); }
            int i = user.CountInv("WW_StashIron");      if (i > 0) { user.TakeInventory("WW_StashIron", i);      user.GiveInventory("WW_MatIron", i); }
            int s = user.CountInv("WW_StashSilver");    if (s > 0) { user.TakeInventory("WW_StashSilver", s);    user.GiveInventory("WW_MatSilver", s); }
            int b = user.CountInv("WW_StashBrimstone"); if (b > 0) { user.TakeInventory("WW_StashBrimstone", b); user.GiveInventory("WW_MatBrimstone", b); }
            int h = user.CountInv("WW_StashHerbs");     if (h > 0) { user.TakeInventory("WW_StashHerbs", h);     user.GiveInventory("WW_MatHerbs", h); }
            int e = user.CountInv("WW_StashShard");     if (e > 0) { user.TakeInventory("WW_StashShard", e);     user.GiveInventory("WW_MatShard", e); }
            A_StartSound("revolver/open", CHAN_BODY, 0, 0.85);
            WeirdWestHandler.Notify("Withdrew all " .. stored .. " materials from Persistent Stash Chest!", 125);
        }
        else
        {
            WeirdWestHandler.Notify("Stash Chest is empty. Gather wood, ore, or herbs to store safely here.", 110);
        }
        return true;
    }

    States
    {
    Spawn:
        WWST A -1;
        Stop;
    }
}

// ============================================================================
// FRONTIER TRAIL SIGNPOST / OPEN-WORLD REGION TRANSITION PORTAL
// ============================================================================
// Args[0] = Destination map index (1=WW01, 2=WW02, 3=WW03, 4=WW04)
// Args[1] = Destination Player1Start travelPos tag (0..4)
class WW_TrailSign : Actor
{
    int cooldownTics;
    Default
    {
        Tag "Frontier Trail";
        Radius 24;
        Height 64;
        +SOLID
        +DONTTHRUST
        +NOGRAVITY
    }

    clearscope static String DestName(int mapIdx)
    {
        if (mapIdx == 1) return "Dustwater Crossing (Hub)";
        if (mapIdx == 2) return "Redbone Badlands";
        if (mapIdx == 3) return "Blackvein Mine & Sunken Hollow";
        if (mapIdx == 4) return "Weeping Cross Cemetery";
        return "Frontier";
    }

    clearscope static String DestLump(int mapIdx)
    {
        if (mapIdx == 1) return "WW01";
        if (mapIdx == 2) return "WW02";
        if (mapIdx == 3) return "WW03";
        if (mapIdx == 4) return "WW04";
        return "WW01";
    }

    override void PostBeginPlay()
    {
        super.PostBeginPlay();
        cooldownTics = 35; // Prevent instant bounce-back on spawn
    }

    override void Tick()
    {
        super.Tick();
        if (cooldownTics > 0) cooldownTics--;
    }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn") || cooldownTics > 0) return false;
        int dest = Args[0];
        int pos = Args[1];
        if (dest < 1 || dest > 4) return false;
        user.A_StartSound("DoorCloseHeavy", CHAN_AUTO, CHANF_UI, 0.7);
        Level.ChangeLevel(DestLump(dest), pos, CHANGELEVEL_NOINTERMISSION);
        return true;
    }

    States
    {
    Spawn:
        WWSN A -1;
        Stop;
    }
}

// ============================================================================
// DARK-SOULS-STYLE UNLOCKABLE INTERCONNECTED SHORTCUT GATE / LIFT
// ============================================================================
// Args[0] = shortcutId (1=Canyon Shaft WW02<->WW03, 2=Bluff Lift WW03<->WW01, 3=Crypt Crack WW04<->WW03)
// Args[1] = canUnlockHere (1 = unlock side, 0 = locked from other side!)
// Args[2] = destMapNum (1..4)
// Args[3] = destTravelPos (0..4)
class WW_ShortcutGate : Actor
{
    Default
    {
        Tag "Frontier Shortcut Gate";
        Radius 28;
        Height 64;
        +SOLID
        +DONTTHRUST
        +NOGRAVITY
    }

    clearscope static String ShortcutToken(int sid)
    {
        if (sid == 1) return "WW_Shortcut_Shaft";
        if (sid == 2) return "WW_Shortcut_Lift";
        return "WW_Shortcut_Crypt";
    }

    clearscope static String ShortcutName(int sid)
    {
        if (sid == 1) return "Canyon Ventilation Shaft (Badlands <-> Mine)";
        if (sid == 2) return "Dustwater Bluff Rescue Lift (Mine <-> Hub)";
        return "Sunken Crypt Tunnel (Cemetery <-> Mine)";
    }

    void RefreshState(Actor mo)
    {
        if (!mo) return;
        if (mo.CountInv(ShortcutToken(Args[0])) > 0)
            SetStateLabel("Unlocked");
        else
            SetStateLabel("Locked");
    }

    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        int sid = Args[0];
        String tok = ShortcutToken(sid);
        bool unlocked = (user.CountInv(tok) > 0);

        if (!unlocked)
        {
            if (Args[1] == 1)
            {
                user.GiveInventory(tok, 1);
                SetStateLabel("Unlocked");
                A_StartSound("DoorCloseHeavy", CHAN_BODY, 0, 1.0);
                user.A_StartSound("draw/bell", CHAN_AUTO, CHANF_UI, 0.85);
                WeirdWestHandler.Notify("SHORTCUT UNLOCKED: " .. ShortcutName(sid) .. "! Press [E] again to travel.", 165);
                return true;
            }
            else
            {
                A_StartSound("revolver/dry", CHAN_BODY, 0, 0.9);
                WeirdWestHandler.Notify("Locked from the other side! (" .. ShortcutName(sid) .. ")", 135);
                return true;
            }
        }

        // Already unlocked -> traverse immediately!
        int dest = Args[2];
        int pos = Args[3];
        if (dest >= 1 && dest <= 4)
        {
            user.A_StartSound("DoorCloseHeavy", CHAN_AUTO, CHANF_UI, 0.75);
            Level.ChangeLevel(WW_TrailSign.DestLump(dest), pos, CHANGELEVEL_NOINTERMISSION);
        }
        return true;
    }

    States
    {
    Spawn:
    Locked:
        WWSH A -1;
        Stop;
    Unlocked:
        WWSH B -1 Bright;
        Stop;
    }
}

// ============================================================================
// ENVIRONMENTAL STORYTELLING LORE NOTES & OCCULT RELICS
// ============================================================================
class WW_LoreNote : Actor
{
    Default
    {
        Tag "Weathered Frontier Note";
        Radius 20;
        Height 32;
        +DONTTHRUST
        +NOGRAVITY
    }
    override bool Used(Actor user)
    {
        if (!user || !(user is "PlayerPawn")) return false;
        A_StartSound("switches/normbutn", CHAN_AUTO, CHANF_UI, 0.6);
        int id = Args[0];
        if (id == 1)
            WeirdWestHandler.Notify("Journal: 'Redbone outlaws dug into an air shaft north of camp — it drops straight into Blackvein.'", 165);
        else if (id == 2)
            WeirdWestHandler.Notify("Miner's Log: 'We struck silver at Level 3... then the rock started whispering. Seal the Rift!'", 165);
        else if (id == 3)
            WeirdWestHandler.Notify("Chapel Ledger: 'Brother Malachi heard the voices from the mine crypt. Ordinary lead barely slows them — use SILVER.'", 170);
        else
            WeirdWestHandler.Notify("Dustwater Notice: 'Gather Timber, Iron & Silver. Use Workbench ([K]/[J]) and Stash Chest in town.'", 155);
        return true;
    }
    States
    {
    Spawn:
        WWRL A -1;
        Stop;
    }
}
