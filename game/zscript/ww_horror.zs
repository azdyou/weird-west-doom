// ============================================================================
// THE WEIRD WEST — Curated 2D-Sprite Frontier Outlaws & Cosmic Horror Bosses
// ============================================================================
// Strictly enforces ART_DIRECTION.md:
//   - 100% classic 2D directional pixel sprites (Doom/Blood/Daggerfall look)
//   - ZERO 3D character models!
//   - Combines Fistful 2D Outlaws (BNDT, RWDY, GNSL) with Realm667 2D Horrors
//     (UndeadPriest, UndeadHunter, Thrall, Nightshade, TorturedSoul, Shade).

class WW_OutlawShot : FastProjectile
{
    Default
    {
        Radius 4;
        Height 4;
        Speed 34;
        Damage 5;
        RenderStyle "Add";
        SeeSound "weapons/shotgf";
        DeathSound "whip/hit";
    }
    States
    {
    Spawn:
        WWSV A 1 Bright;
        Loop;
    Death:
        TNT1 A 1;
        Stop;
    }
}

// 2D-Sprite Frontier Outlaw Bandito (Redbone Badlands)
class WW_FrontierBandito : Actor
{
    Default
    {
        Tag "Redbone Bandito";
        Health 70;
        Radius 20;
        Height 56;
        Speed 8;
        PainChance 150;
        Monster;
        +FLOORCLIP
        SeeSound "cowboy/sight2";
        PainSound "impdie1";
        DeathSound "impdie2";
        Obituary "%o was gunned down by a Redbone Bandito.";
        DropItem "Clip";
    }
    States
    {
    Spawn:
        BNDT AB 10 A_Look();
        Loop;
    See:
        BNDT AABBCCDD 4 A_Chase();
        Loop;
    Missile:
        BNDT E 10 A_FaceTarget();
        BNDT F 6 Bright
        {
            A_FaceTarget();
            A_StartSound("weapons/shotgf", CHAN_WEAPON);
            A_SpawnProjectile("WW_OutlawShot", 36, 0, FRandom(-3.0, 3.0));
        }
        BNDT E 8;
        Goto See;
    Pain:
        BNDT G 4 A_Pain();
        Goto See;
    Death:
        BNDT H 5 A_Scream();
        BNDT I 5 A_NoBlocking();
        BNDT JKL 5;
        BNDT M -1;
        Stop;
    }
}

// 2D-Sprite Frontier Gunslinger Elite (Redbone Outlaw Camp Captain)
class WW_FrontierGunman : Actor
{
    Default
    {
        Tag "Redbone Gunslinger";
        Health 120;
        Radius 20;
        Height 56;
        Speed 10;
        PainChance 110;
        Monster;
        +FLOORCLIP
        SeeSound "cowboy/sight2";
        PainSound "impdie1";
        DeathSound "impdie3";
        Obituary "%o lost a quickdraw to a Redbone Gunslinger.";
        DropItem "Shell";
    }
    States
    {
    Spawn:
        GNSL AB 10 A_Look();
        Loop;
    See:
        GNSL AABBCCDD 3 A_Chase();
        Loop;
    Missile:
        GNSL E 8 A_FaceTarget();
        GNSL F 4 Bright
        {
            A_FaceTarget();
            A_StartSound("revolver/fire", CHAN_WEAPON);
            A_SpawnProjectile("WW_OutlawShot", 38, 0, -2.5);
        }
        GNSL F 4 Bright
        {
            A_FaceTarget();
            A_StartSound("revolver/fire", CHAN_WEAPON);
            A_SpawnProjectile("WW_OutlawShot", 38, 0, 2.5);
        }
        GNSL E 10;
        Goto See;
    Pain:
        GNSL G 4 A_Pain();
        Goto See;
    Death:
        GNSL H 5 A_Scream();
        GNSL I 5 A_NoBlocking();
        GNSL JKL 5;
        GNSL M -1;
        Stop;
    }
}

// Cosmic-Horror Boss of Blackvein Sunken Hollow (Realm667 TorturedSoul 2D sprite!)
class WW_RiftGuardian : TorturedSoul
{
    Default
    {
        Tag "Sunken Rift Guardian";
        Health 520;
        Scale 1.25;
        Speed 7;
        PainChance 70;
        +BOSS
        +MISSILEMORE
        Obituary "%o was consumed by the Sunken Rift Guardian of Blackvein Mine.";
    }
}

// Note: WW_CursedPreacher inherits from DECORATE actor UndeadPriest,
// so it is defined in DECORATE (loaded cleanly alongside Realm667 actors).

// Ambient 2D Frontier Wildlife (Buzzard perched or circling in Badlands/Cemetery!)
class WW_DesertBuzzard : Actor
{
    Default
    {
        Tag "Desert Buzzard";
        Radius 16;
        Height 24;
        +NOGRAVITY
        +FLOAT
        -SOLID
        -COUNTKILL
    }
    States
    {
    Spawn:
        BBRD ABCD 6;
        Loop;
    }
}
