// ============================================================================
// THE WEIRD WEST — DBP30: THE MAGNIFICENT FIVE Authentic Western Enemies,
// Props & Pickups (Collision-Safe MF** Sprites & 26000-series DoomEdNums)
// Credit: DBP30: The Magnificent Five team (Doomer Boards Projects, 2020)
// ============================================================================

// ---- 1. Cowboy Outlaw (Replaces Zombieman 3004 in MF01..MF05; also patrols WW02!) ----
class MF_Outlaw : Actor
{
    Default
    {
        Health 35;
        Radius 20;
        Height 56;
        Speed 9;
        PainChance 190;
        Monster;
        +FLOORCLIP;
        SeeSound "mf/outlaw/sight";
        AttackSound "mf/outlaw/shot";
        PainSound "mf/outlaw/pain";
        DeathSound "mf/outlaw/death";
        ActiveSound "mf/outlaw/active";
        Tag "Black Hand Outlaw";
        Obituary "%o was gunned down by a Black Hand Outlaw.";
        DropItem "WW_DropGold", 90;
    }
    States
    {
    Spawn:
        MFPS AB 10 A_Look();
        Loop;
    See:
        MFPS AABBCCDD 4 A_Chase();
        Loop;
    Missile:
        MFPS E 10 A_FaceTarget();
        MFPS F 8 A_PosAttack();
        MFPS E 8;
        Goto See;
    Pain:
        MFPS G 3;
        MFPS G 3 A_Pain();
        Goto See;
    Death:
        MFPS H 5;
        MFPS I 5 A_Scream();
        MFPS J 5 A_NoBlocking();
        MFPS K 5;
        MFPS L -1;
        Stop;
    }
}

// ---- 2. Renegade Shotgun Deputy (Replaces Shotgunguy 9 in MF01..MF05) ----
class MF_RenegadeDeputy : Actor
{
    Default
    {
        Health 50;
        Radius 20;
        Height 56;
        Speed 9;
        PainChance 170;
        Monster;
        +FLOORCLIP;
        SeeSound "mf/outlaw/sight";
        AttackSound "mf/deputy/shot";
        PainSound "mf/outlaw/pain";
        DeathSound "mf/outlaw/death";
        ActiveSound "mf/outlaw/active";
        Tag "Renegade Deputy";
        Obituary "%o took buckshot from a Renegade Deputy.";
        DropItem "WW_DropGold", 110;
    }
    States
    {
    Spawn:   MFSP AB 10 A_Look(); Loop;
    See:     MFSP AABBCCDD 3 A_Chase(); Loop;
    Missile:
        MFSP E 10 A_FaceTarget();
        MFSP F 10 Bright A_SPosAttackUseAtkSound();
        MFSP E 10;
        Goto See;
    Pain:    MFSP G 3; MFSP G 3 A_Pain(); Goto See;
    Death:   MFPS H 5; MFPS I 5 A_Scream(); MFPS J 5 A_NoBlocking(); MFPS K 5; MFPS L -1; Stop;
    }
}

// ---- 3. Sombrero Gatling Bandito (Replaces Chaingunguy 65 in MF01..MF05) ----
class MF_GatlingBandito : Actor
{
    Default
    {
        Health 85;
        Radius 20;
        Height 56;
        Speed 8;
        PainChance 140;
        Monster;
        +FLOORCLIP;
        SeeSound "mf/outlaw/sight";
        AttackSound "mf/outlaw/shot";
        PainSound "mf/outlaw/pain";
        DeathSound "mf/outlaw/death";
        ActiveSound "mf/outlaw/active";
        Tag "Sombrero Gatling Bandito";
        Obituary "%o was shredded by a Gatling Bandito.";
        DropItem "WW_DropGold", 160;
    }
    States
    {
    Spawn:   MFCP AB 10 A_Look(); Loop;
    See:     MFCP AABBCCDD 3 A_Chase(); Loop;
    Missile:
        MFCP E 10 A_FaceTarget();
        MFCP FE 4 Bright A_CPosAttack();
        MFCP F 1 A_CPosRefire();
        Goto Missile+1;
    Pain:    MFCP G 3; MFCP G 3 A_Pain(); Goto See;
    Death:   MFCP H 5; MFCP I 5 A_Scream(); MFCP J 5 A_NoBlocking(); MFCP KLM 5; MFCP N -1; Stop;
    }
}

// ---- 4. Frontier Desperado (Replaces Demon 3002 & Spectre 58 in MF01..MF05) ----
class MF_Desperado : Actor
{
    Default
    {
        Health 130;
        Radius 20;
        Height 56;
        Speed 11;
        PainChance 160;
        Monster;
        +FLOORCLIP;
        SeeSound "mf/desperado/sight";
        AttackSound "mf/desperado/atk";
        PainSound "mf/desperado/pain";
        DeathSound "mf/desperado/death";
        Tag "Frontier Desperado";
        Obituary "%o was carved up by a Frontier Desperado.";
    }
    States
    {
    Spawn:  MFSG AB 10 A_Look(); Loop;
    See:    MFSG AABBCCDD 2 Fast A_Chase(); Loop;
    Melee:
        MFSG EF 7 Fast A_FaceTarget();
        MFSG G 7 Fast A_SargAttack();
        Goto See;
    Pain:   MFSG H 2 Fast; MFSG H 2 Fast A_Pain(); Goto See;
    Death:  MFSG I 8; MFSG J 8 A_Scream(); MFSG K 4; MFSG L 4 A_NoBlocking(); MFSG M 4; MFSG N -1; Stop;
    }
}

class MF_ShadowDesperado : MF_Desperado
{
    Default { RenderStyle "OptFuzzy"; Alpha 0.5; Tag "Phantom Desperado"; }
}

// ---- 5. Hat-Wearing Desert Demon (Replaces Imp 3001 in MF01..MF05) ----
class MF_DesertDemon : Actor
{
    Default
    {
        Health 65;
        Radius 20;
        Height 56;
        Speed 9;
        PainChance 180;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.5;
        DamageFactor "WWSalt", 1.8;
        SeeSound "mf/demon/sight";
        PainSound "mf/outlaw/pain";
        DeathSound "mf/demon/death";
        Tag "Badlands Fire Demon";
        Obituary "%o was scorched by a Badlands Fire Demon.";
        DropItem "WW_DropBone", 90;
    }
    States
    {
    Spawn:   MFTR AB 10 A_Look(); Loop;
    See:     MFTR AABBCCDD 3 A_Chase(); Loop;
    Melee:
    Missile:
        MFTR EF 8 A_FaceTarget();
        MFTR G 6 A_TroopAttack();
        Goto See;
    Pain:    MFTR H 2; MFTR H 2 A_Pain(); Goto See;
    Death:   MFTR I 8; MFTR J 8 A_Scream(); MFTR K 6; MFTR L 6 A_NoBlocking(); MFTR M -1; Stop;
    }
}

// ---- 6. Weird-West Hat Caco (Replaces Cacodemon 3005) ----
class MF_OutlawCaco : Actor
{
    Default
    {
        Health 360;
        Radius 31;
        Height 56;
        Speed 8;
        PainChance 128;
        Monster;
        +FLOAT;
        +NOGRAVITY;
        DamageFactor "WWSilver", 2.5;
        SeeSound "caco/sight";
        PainSound "caco/pain";
        DeathSound "caco/death";
        Tag "Cursed Canyon Maw";
    }
    States
    {
    Spawn:   MFHD A 10 A_Look(); Loop;
    See:     MFHD A 3 A_Chase(); Loop;
    Missile: MFHD BC 5 A_FaceTarget(); MFHD D 5 Bright A_HeadAttack(); Goto See;
    Pain:    MFHD E 3; MFHD E 3 A_Pain(); MFHD F 6; Goto See;
    Death:   MFHD G 8; MFHD H 8 A_Scream(); MFHD IJ 8; MFHD K 8 A_NoBlocking(); MFHD L -1 A_SetFloorClip(); Stop;
    }
}

// ---- 7. Brimstone Elemental (Replaces Pain Elemental 71) ----
class MF_BrimstoneElemental : Actor
{
    Default
    {
        Health 360;
        Radius 31;
        Height 56;
        Speed 8;
        PainChance 128;
        Monster;
        +FLOAT;
        +NOGRAVITY;
        DamageFactor "WWSilver", 2.5;
        SeeSound "pain/sight";
        PainSound "pain/pain";
        DeathSound "pain/death";
        Tag "Brimstone Elemental";
    }
    States
    {
    Spawn:   MFPA A 10 A_Look(); Loop;
    See:     MFPA AABBCC 3 A_Chase(); Loop;
    Missile: MFPA DE 5 A_FaceTarget(); MFPA F 5 Bright A_HeadAttack(); Goto See;
    Pain:    MFPA G 6; MFPA G 6 A_Pain(); Goto See;
    Death:   MFPA H 8 Bright; MFPA I 8 Bright A_Scream(); MFPA J 8 Bright A_NoBlocking(); MFPA K 8 Bright; Stop;
    }
}

// ---- 8. Frontier Bull Brute (Replaces HellKnight 69 / Baron 3003) ----
class MF_BullBrute : Actor
{
    Default
    {
        Health 460;
        Radius 24;
        Height 64;
        Speed 9;
        PainChance 60;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.2;
        SeeSound "knight/sight";
        PainSound "knight/pain";
        DeathSound "knight/death";
        Tag "Cursed Frontier Minotaur";
        DropItem "WW_DropBone", 180;
    }
    States
    {
    Spawn:   MFB2 AB 10 A_Look(); Loop;
    See:     MFB2 AABBCCDD 3 A_Chase(); Loop;
    Melee:
    Missile: MFB2 EF 8 A_FaceTarget(); MFB2 G 8 A_BruisAttack(); Goto See;
    Pain:    MFB2 H 2; MFB2 H 2 A_Pain(); Goto See;
    Death:   MFB2 I 8; MFB2 J 8 A_Scream(); MFB2 K 8; MFB2 L 8 A_NoBlocking(); MFB2 MN 8; MFB2 O -1; Stop;
    }
}

// ---- 9. Heavy Frontier Cannonier (Replaces Mancubus 67) ----
class MF_Cannonier : Actor
{
    Default
    {
        Health 520;
        Radius 44;
        Height 64;
        Speed 8;
        PainChance 80;
        Monster;
        +FLOORCLIP;
        SeeSound "fatso/sight";
        PainSound "fatso/pain";
        DeathSound "fatso/death";
        Tag "Heavy Iron Cannonier";
        DropItem "WW_DropGold", 200;
    }
    States
    {
    Spawn:   MFFT AB 15 A_Look(); Loop;
    See:     MFFT AABBCCDDEEFF 4 A_Chase(); Loop;
    Missile:
        MFFT G 16 A_FatRaise();
        MFFT H 10 Bright A_FatAttack1();
        MFFT IG 5 A_FaceTarget();
        MFFT H 10 Bright A_FatAttack2();
        MFFT IG 5 A_FaceTarget();
        MFFT H 10 Bright A_FatAttack3();
        MFFT IG 5;
        Goto See;
    Pain:    MFFT J 3; MFFT J 3 A_Pain(); Goto See;
    Death:   MFFT K 6; MFFT L 6 A_Scream(); MFFT M 6 A_NoBlocking(); MFFT NOPQRS 6; MFFT T -1; Stop;
    }
}

// ---- 10. Mechanical Spider Outlaw (Replaces Arachnotron 68) ----
class MF_ArachnoOutlaw : Actor
{
    Default
    {
        Health 420;
        Radius 48;
        Height 64;
        Speed 10;
        PainChance 120;
        Monster;
        +FLOORCLIP;
        SeeSound "baby/sight";
        PainSound "baby/pain";
        DeathSound "baby/death";
        Tag "Steam-Spider Automaton";
    }
    States
    {
    Spawn:   MFBS AB 10 A_Look(); Loop;
    See:     MFBS A 10; MFBS AABBCCDDEEFF 3 A_Chase(); Loop;
    Missile: MFBS A 16 Bright A_FaceTarget(); MFBS G 4 Bright A_BspiAttack(); MFBS H 4 Bright; MFBS H 1 Bright A_SpidRefire(); Goto Missile+1;
    Pain:    MFBS I 3; MFBS I 3 A_Pain(); Goto See;
    Death:   MFBS J 14 A_Scream(); MFBS K 7 A_NoBlocking(); MFBS LMNO 7; MFBS P -1; Stop;
    }
}

// ---- 11. Black-Hat Necromancer (Replaces Archvile 64) ----
class MF_CursedGunslinger : Actor
{
    Default
    {
        Health 600;
        Radius 20;
        Height 56;
        Speed 12;
        PainChance 25;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.5;
        DamageFactor "WWSalt", 2.0;
        SeeSound "vile/sight";
        PainSound "vile/pain";
        DeathSound "vile/death";
        Tag "Black-Hat Hexer";
        DropItem "WW_DropBone", 255;
    }
    States
    {
    Spawn:   MFVL AB 10 A_Look(); Loop;
    See:     MFVL AABBCC 3 A_Chase(); Loop;
    Missile:
        MFVL G 0 Bright A_VileStart();
        MFVL G 10 Bright A_FaceTarget();
        MFVL H 8 Bright A_VileTarget();
        MFVL IJKLMN 8 Bright A_FaceTarget();
        MFVL O 8 Bright A_VileAttack();
        MFVL P 20 Bright;
        Goto See;
    Pain:    MFVL Q 5; MFVL Q 5 A_Pain(); Goto See;
    Death:   MFVL Q 7; MFVL R 7 A_Scream(); MFVL S 7 A_NoBlocking(); MFVL TUVWXY 7; MFVL Z -1; Stop;
    }
}

// ---- 12. BLACK HAND BURT — THE MAGNIFICENT FIVE FINAL BOSS (MF05 Corbucci, 2000 HP per DEHACKED!) ----
class MF_BlackHandBurt : Actor
{
    Default
    {
        Health 2000;
        Radius 36;
        Height 96;
        Speed 14;
        PainChance 20;
        Monster;
        +BOSS;
        +MISSILEMORE;
        +FLOORCLIP;
        +NORADIUSDMG;
        +DONTMORPH;
        DamageFactor "WWSilver", 1.8;
        SeeSound "mf/burt/sight";
        PainSound "cyber/pain";
        DeathSound "mf/burt/death";
        Tag "Black Hand Burt (Outlaw Kingpin)";
        Obituary "%o fell in a high-noon duel against Black Hand Burt.";
        DropItem "WW_DropGold", 255;
    }
    States
    {
    Spawn:   MFCY AB 10 A_Look(); Loop;
    See:     MFCY AABBCCDD 3 A_Chase(); Loop;
    Missile:
        MFCY E 8 A_FaceTarget();
        MFCY F 10 A_CyberAttack();
        MFCY E 10 A_FaceTarget();
        MFCY F 10 A_CyberAttack();
        MFCY E 10 A_FaceTarget();
        MFCY F 10 A_CyberAttack();
        Goto See;
    Pain:    MFCY G 8 A_Pain(); Goto See;
    Death:
        MFCY H 10;
        MFCY I 10 A_Scream();
        MFCY JKL 10;
        MFCY M 10 A_NoBlocking();
        MFCY NO 10;
        MFCY P 20;
        MFCY P -1 A_BossDeath();
        Stop;
    }
}

// ---- DBP30 Western Props (Reusable in BOTH MF01..MF05 AND WW01..WW04!) ----
class MF_TNTBarrel : Actor
{
    Default { Health 20; Radius 12; Height 42; +SOLID; +SHOOTABLE; +NOBLOOD; +ACTIVATEMCROSS; +DONTGIB; +OLDRADIUSDMG; DeathSound "world/barrelx"; }
    States
    {
    Spawn: MFBR AB 6; Loop;
    Death:
        MFBX A 5 Bright;
        MFBX B 5 Bright A_Scream();
        MFBX C 5 Bright;
        MFBX D 5 Bright A_Explode();
        MFBX E 8 Bright;
        Stop;
    }
}

class MF_CoveredWagon  : Actor { Default { Radius 34; Height 68; +SOLID; } States { Spawn: MFWG A -1; Stop; } }
class MF_PokerTable    : Actor { Default { Radius 20; Height 34; +SOLID; } States { Spawn: MFT1 A -1; Stop; } }
class MF_PokerTableBtl : Actor { Default { Radius 20; Height 36; +SOLID; } States { Spawn: MFT2 A -1; Stop; } }
class MF_Cactus1       : Actor { Default { Radius 14; Height 64; +SOLID; } States { Spawn: MFC1 A -1; Stop; } }
class MF_CactusTall    : Actor { Default { Radius 16; Height 84; +SOLID; } States { Spawn: MFC2 A -1; Stop; } }
class MF_CactusFlower  : Actor { Default { Radius 12; Height 42; +SOLID; } States { Spawn: MFC3 A -1; Stop; } }
class MF_RecliningCow  : Actor { Default { Radius 16; Height 28; +SOLID; } States { Spawn: MFL1 A -1; Stop; } }
class MF_FlourSack     : Actor { Default { Radius 14; Height 34; +SOLID; } States { Spawn: MFFL A -1; Stop; } }
class MF_CarvedPillar  : Actor { Default { Radius 16; Height 58; +SOLID; } States { Spawn: MFPL A -1; Stop; } }
class MF_Siesta1       : Actor { Default { Radius 16; Height 32; +SOLID; } States { Spawn: MFS1 A -1; Stop; } }
class MF_Siesta2       : Actor { Default { Radius 16; Height 44; +SOLID; } States { Spawn: MFS2 A -1; Stop; } }
class MF_TelegraphPole : Actor { Default { Radius 14; Height 108; +SOLID; } States { Spawn: MFTL A -1; Stop; } }
class MF_GraveCross    : Actor { Default { Radius 12; Height 54; +SOLID; } States { Spawn: MFCR A -1; Stop; } }
class MF_ShrineCross   : Actor { Default { Radius 16; Height 72; +SOLID; } States { Spawn: MFEL A -1; Stop; } }
class MF_OakBarrel     : Actor { Default { Radius 14; Height 36; +SOLID; } States { Spawn: MFOK A -1; Stop; } }
class MF_BayHorse      : Actor { Default { Radius 22; Height 56; +SOLID; } States { Spawn: MFH1 A -1; Stop; } }
class MF_PintoHorse    : Actor { Default { Radius 22; Height 56; +SOLID; } States { Spawn: MFH2 A -1; Stop; } }
class MF_Vulture       : Actor { Default { Radius 14; Height 28; -SOLID; } States { Spawn: MFVT A -1; Stop; } }
class MF_FrontierDog   : Actor { Default { Radius 14; Height 30; +SOLID; } States { Spawn: MFDG A -1; Stop; } }
class MF_HangingBucket : Actor { Default { Radius 12; Height 36; +SPAWNCEILING; +NOGRAVITY; } States { Spawn: MFHB A -1; Stop; } }
class MF_OccultSkull   : Actor { Default { Radius 14; Height 32; -SOLID; } States { Spawn: MFSK A -1; Stop; } }

// ---- DBP30 Western Pickups (integrated seamlessly with Weird West Inventory + Health!) ----
class MF_SnakeOilPickup : CustomInventory
{
    Default { Inventory.PickupMessage "Picked up Snake Oil (+5 HP + Satchel)"; }
    States
    {
    Spawn: MFB1 A -1; Stop;
    Pickup:
        TNT1 A 0 { A_GiveInventory("Health", 5); let st = WW_PlayerState.Get(self); if (st) st.AddItem(WWI_SNAKE_OIL, 1); }
        Stop;
    }
}

class MF_HorseshoePickup : ArmorBonus
{
    Default { Inventory.PickupMessage "Picked up a Lucky Horseshoe (+5 Armor)"; Armor.SaveAmount 5; }
    States { Spawn: MFBH A -1; Stop; }
}

class MF_CarrotsPickup : Health
{
    Default { Inventory.Amount 12; Inventory.PickupMessage "Ate some tasty Frontier Carrots (+12 HP)"; }
    States { Spawn: MFCT A -1; Stop; }
}

class MF_TurkeyPickup : CustomInventory
{
    Default { Inventory.PickupMessage "Picked up Roast Turkey Dinner (+25 HP + Satchel)"; }
    States
    {
    Spawn: MFTK A -1; Stop;
    Pickup:
        TNT1 A 0 { A_GiveInventory("Health", 25); let st = WW_PlayerState.Get(self); if (st) st.AddItem(WWI_ROAST_RATION, 1); }
        Stop;
    }
}

class MF_GoldBagPickup : CustomInventory
{
    Default { Inventory.PickupMessage "Picked up a Bag of Frontier Gold (+$30)"; }
    States
    {
    Spawn: MFGD A -1; Stop;
    Pickup:
        TNT1 A 0 { let st = WW_PlayerState.Get(self); if (st) { st.dollars += 30; st.AddItem(WWI_GOLD_BAG, 1); } }
        Stop;
    }
}

class MF_StoveArmorPickup : GreenArmor
{
    Default { Inventory.PickupMessage "Got an Iron Stove Cover (100 Armor)"; }
    States { Spawn: MFA1 A -1; Stop; }
}

class MF_SteelPlatePickup : BlueArmor
{
    Default { Inventory.PickupMessage "Got a Steel Chestplate (200 Armor)"; }
    States { Spawn: MFA2 A -1; Stop; }
}

class MF_SaddlebagPickup : CustomInventory
{
    Default { Inventory.PickupMessage "Looted Frontier Saddlebag (+12 .45 Lead, +4 Silver Bullets)"; }
    States
    {
    Spawn: MFBK A -1; Stop;
    Pickup:
        TNT1 A 0 { let st = WW_PlayerState.Get(self); if (st) { st.AddItem(WWI_AMMO_LEAD, 12); st.AddItem(WWI_AMMO_SILVER, 4); } }
        Stop;
    }
}
