// ============================================================================
// THE WEIRD WEST — Expanded 2D Horror Bestiary + Outlaw Bosses + Kenshi Town
// Sheriff Deputies (Realm667 + Survivalism + DBP30 Retro 2D Sprites!)
// ============================================================================

// ---- 1. Redbone Outlaw Boss (WW02 Bounty Target — triggers Kenshi World State!) ----
class WW_RedboneBoss : MF_GatlingBandito
{
    Default
    {
        Health 380;
        Scale 1.15;
        +BOSS;
        Tag "Redbone Jack (Canyon Outlaw Boss)";
        Obituary "%o was cut down by Redbone Jack.";
        DropItem "WW_DropGold", 255;
    }
}

// ---- 2. Black Hollow Rift Guardian (WW03 Boss — Realm667 TorturedSoul ZScript) ----
class WW_RiftGuardian : TorturedSoul
{
    Default
    {
        Health 650;
        Scale 1.2;
        +BOSS;
        DamageFactor "WWSilver", 2.5;
        DamageFactor "WWSalt", 2.0;
        Tag "Black Hollow Rift Guardian";
        Obituary "%o was consumed by the Black Hollow Rift Guardian.";
        DropItem "WW_DropSilver", 255;
    }
}

// ---- 3. Weeping Cross Grave Shade (WW04 — Realm667 Nightshade ZScript) ----
class WW_GraveShade : Nightshade
{
    Default
    {
        Health 95;
        DamageFactor "WWSilver", 2.5;
        DamageFactor "WWSalt", 2.8;
        Tag "Weeping Cross Shade";
        DropItem "WW_DropBone", 180;
    }
}

// ---- 4. Desert Ghoul (WW02 / WW04 — Survivalism 2D Mummy/Ghoul!) ----
class WW_DesertGhoul : Actor
{
    Default
    {
        Health 90;
        Radius 20;
        Height 56;
        Speed 9;
        PainChance 150;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.4;
        DamageFactor "WWSalt", 1.8;
        SeeSound "grunt/sight";
        PainSound "grunt/pain";
        DeathSound "grunt/death";
        Tag "Sun-Baked Canyon Ghoul";
        Obituary "%o was torn apart by a Canyon Ghoul.";
        DropItem "WW_DropBone", 140;
    }
    States
    {
    Spawn:  GHUL AB 10 A_Look(); Loop;
    See:    GHUL AABBEEFF 3 A_Chase(); Loop;
    Melee:
        GHUL GH 6 A_FaceTarget();
        GHUL I 6 A_CustomMeleeAttack(14, "skeleton/melee");
        Goto See;
    Pain:   GHUL J 4 A_Pain(); Goto See;
    Death:  GHUL K 6; GHUL L 6 A_Scream(); GHUL M 6 A_NoBlocking(); GHUL NO 6; GHUL P -1; Stop;
    }
}

// ---- 5. Death Incarnate Skeleton Outlaw (WW03 / WW04 — Survivalism 2D Revenant!) ----
class WW_DeathIncarnate : Actor
{
    Default
    {
        Health 165;
        Radius 20;
        Height 56;
        Speed 11;
        PainChance 110;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.6;
        DamageFactor "WWSalt", 2.0;
        SeeSound "skeleton/sight";
        PainSound "skeleton/pain";
        DeathSound "skeleton/death";
        Tag "Black Hollow Bone Revenant";
        Obituary "%o was blasted by a Bone Revenant.";
        DropItem "WW_DropBone", 200;
    }
    States
    {
    Spawn:   INCA AB 10 A_Look(); Loop;
    See:     INCA AABBCC 3 A_Chase(); Loop;
    Melee:
        INCA G 6 A_FaceTarget();
        INCA H 6 A_CustomMeleeAttack(18, "skeleton/melee");
        Goto See;
    Missile:
        INCA I 8 A_FaceTarget();
        INCA J 8 Bright A_SpawnProjectile("DoomImpBall", 36);
        Goto See;
    Pain:    INCA K 4 A_Pain(); Goto See;
    Death:   INCA L 6; INCA M 6 A_Scream(); INCA N 6 A_NoBlocking(); INCA OP 6; INCA Q -1; Stop;
    }
}

// ---- 6. Night Shadow Stalker (WW04 — Survivalism Red-Eyed Shadow!) ----
class WW_ShadowStalker : Actor
{
    Default
    {
        Health 110;
        Radius 20;
        Height 56;
        Speed 12;
        PainChance 140;
        RenderStyle "Translucent";
        Alpha 0.78;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.5;
        DamageFactor "WWSalt", 3.0;
        SeeSound "imp/sight";
        PainSound "imp/pain";
        DeathSound "imp/death";
        Tag "Midnight Shadow Stalker";
        Obituary "%o was ambushed in the dark by a Shadow Stalker.";
        DropItem "WW_DropBone", 160;
    }
    States
    {
    Spawn:   SHDW AB 10 A_Look(); Loop;
    See:     SHDW AABBCCDD 3 A_Chase(); Loop;
    Missile:
        SHDW E 6 A_FaceTarget();
        SHDW F 6 Bright A_SpawnProjectile("DoomImpBall", 34);
        Goto See;
    Pain:    SHDW G 4 A_Pain(); Goto See;
    Death:   SHDW H 6; SHDW I 6 A_Scream(); SHDW J 6 A_NoBlocking(); SHDW KLM 5; SHDW N -1; Stop;
    }
}

// ---- 7. Cursed Cemetery Hellhound (WW02 / WW04 — Survivalism Rottweiler!) ----
class WW_HellHound : Actor
{
    Default
    {
        Health 70;
        Radius 18;
        Height 40;
        Speed 13;
        PainChance 180;
        Monster;
        +FLOORCLIP;
        DamageFactor "WWSilver", 2.0;
        SeeSound "demon/sight";
        PainSound "demon/pain";
        DeathSound "demon/death";
        Tag "Blighted Frontier Hound";
        Obituary "%o was mauled by a Blighted Hound.";
    }
    States
    {
    Spawn:  ROTD AB 10 A_Look(); Loop;
    See:    ROTD AABBCCDD 2 A_Chase(); Loop;
    Melee:
        ROTD EF 5 A_FaceTarget();
        ROTD G 5 A_CustomMeleeAttack(12, "demon/melee");
        Goto See;
    Pain:   ROTD H 4 A_Pain(); Goto See;
    Death:  ROTD I 6; ROTD J 6 A_Scream(); ROTD K 6 A_NoBlocking(); ROTD K -1; Stop;
    }
}

// ---- 8. Kenshi World State Dynamic Town Patrol Deputy (Spawns in Dustwater as Town Liberates!) ----
class WW_TownDeputy : Actor
{
    Default
    {
        Health 180;
        Radius 20;
        Height 56;
        Speed 8;
        Monster;
        +FRIENDLY;
        +FLOORCLIP;
        Tag "Dustwater Patrol Deputy";
    }
    States
    {
    Spawn:   MFSP AB 14 A_Look(); Loop;
    See:     MFSP AABBCCDD 4 A_Chase(); Loop;
    Missile:
        MFSP E 10 A_FaceTarget();
        MFSP F 8 Bright A_SPosAttackUseAtkSound();
        Goto See;
    Pain:    MFSP G 4; Goto See;
    Death:   MFPS H 6; MFPS I 6; MFPS J 6 A_NoBlocking(); MFPS KL 6; Stop;
    }
}
