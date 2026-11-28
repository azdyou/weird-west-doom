#!/usr/bin/env python3
"""
Generates 5 authentic, multi-track General MIDI (.mid, SMF Type 1) Spaghetti-Western
and Frontier compositions for THE COWBOY GAME.

Plays natively through GZDoom 4.11.3 WASM's built-in Nuked OPL3 / ADLMIDI synthesizer
at 44.1 kHz stereo with zero external codecs or soundfonts required:
  1. SpiritRiders-Telecasted.mid  — COW01 (Red Mesa Showdown) & FOD10 main theme
  2. fistit.mid                   — FOD01..FOD09 Fistful frontier town theme
  3. D_DM2TTL.mid                 — Title screen lone-gunslinger overture
  4. D_DM2INT.mid                 — Intermission saloon ragtime bounty tally
  5. D_READ_M.mid                 — Campfire sunset guitar & harmonica ballad
"""
import os
import struct

TPQ = 480  # ticks per quarter note


def vlq(val: int) -> bytes:
    """Encode an unsigned int as MIDI Variable-Length Quantity."""
    val = max(0, int(val))
    out = [val & 0x7F]
    val >>= 7
    while val:
        out.append((val & 0x7F) | 0x80)
        val >>= 7
    out.reverse()
    return bytes(out)


class MidiTrack:
    def __init__(self, name: str = "", channel: int = 0, program: int | None = None,
                 volume: int = 100, pan: int = 64):
        self.events: list[tuple[int, int, bytes]] = []  # (tick, order, raw_bytes)
        if name:
            nb = name.encode("ascii", "ignore")
            self.events.append((0, 0, b"\xFF\x03" + vlq(len(nb)) + nb))
        if program is not None and channel != 9:
            self.events.append((0, 1, bytes([0xC0 | (channel & 0xF), program & 0x7F])))
        if channel >= 0:
            self.events.append((0, 2, bytes([0xB0 | (channel & 0xF), 7, max(0, min(127, volume))])))
            self.events.append((0, 3, bytes([0xB0 | (channel & 0xF), 10, max(0, min(127, pan))])))
        self.channel = channel

    def tempo(self, tick: int, bpm: float):
        us_per_beat = int(round(60_000_000 / bpm))
        self.events.append((tick, 0, b"\xFF\x51\x03" + struct.pack(">I", us_per_beat)[1:]))

    def note(self, beat: float, pitch: int, dur_beats: float, vel: int = 92):
        t0 = int(round(beat * TPQ))
        t1 = max(t0 + 10, int(round((beat + dur_beats) * TPQ)))
        ch = self.channel & 0xF
        p = max(0, min(127, pitch))
        v = max(1, min(127, vel))
        self.events.append((t0, 20, bytes([0x90 | ch, p, v])))
        self.events.append((t1, 10, bytes([0x80 | ch, p, 0])))

    def chord(self, beat: float, pitches: list[int], dur_beats: float, vel: int = 80, strum: float = 0.0):
        for idx, p in enumerate(pitches):
            self.note(beat + idx * strum, p, max(0.05, dur_beats - idx * strum), vel)

    def to_bytes(self) -> bytes:
        self.events.sort(key=lambda e: (e[0], e[1]))
        body = bytearray()
        prev = 0
        for tick, _ord, raw in self.events:
            body.extend(vlq(tick - prev))
            body.extend(raw)
            prev = tick
        # End of track
        body.extend(b"\x00\xFF\x2F\x00")
        return b"MTrk" + struct.pack(">I", len(body)) + bytes(body)


def build_smf(tracks: list[MidiTrack]) -> bytes:
    hdr = b"MThd" + struct.pack(">IHHH", 6, 1, len(tracks), TPQ)
    return hdr + b"".join(t.to_bytes() for t in tracks)


# Note helper: D4 = 62, A4 = 69, C4 = 60
def build_spirit_riders() -> bytes:
    """
    COW01 (Red Mesa Showdown) & FOD10 — Iconic Spaghetti-Western Showdown in D minor (116 BPM).
    Galloping acoustic steel guitar, haunting lone whistle, Mariachi trumpet fanfare,
    harmonica swells, driving upright bass, desert strings, and cavalry snare drums.
    """
    t_meta = MidiTrack("Meta", channel=-1)
    t_meta.tempo(0, 116)

    t_gtr  = MidiTrack("Western Guitar",  channel=0, program=25, volume=96, pan=44)   # Steel Guitar
    t_whis = MidiTrack("Lone Whistle",    channel=1, program=78, volume=106, pan=68)  # Whistle
    t_trp  = MidiTrack("Mariachi Brass",  channel=2, program=56, volume=94, pan=84)   # Trumpet
    t_harm = MidiTrack("Frontier Harp",   channel=3, program=22, volume=86, pan=50)   # Harmonica
    t_bass = MidiTrack("Canyon Bass",     channel=4, program=32, volume=104, pan=64)  # Acoustic Bass
    t_str  = MidiTrack("Desert Strings",  channel=5, program=48, volume=70, pan=64)   # String Ensemble
    t_drm  = MidiTrack("Cavalry Drums",   channel=9, program=None, volume=98, pan=64)

    # 32-bar progression (128 beats), looping seamlessly:
    # Section A (bars 0..15): Dm - Dm - Bb - C | Dm - Dm - F - A7 (x2)
    # Section B (bars 16..31): Gm - Dm - Bb - A7 | Gm - Dm - C - A7 (x2)
    prog_a = [
        ("Dm", 50, [50, 57, 62, 65]), ("Dm", 50, [50, 57, 62, 65]),
        ("Bb", 46, [46, 53, 58, 62]), ("C",  48, [48, 55, 60, 64]),
        ("Dm", 50, [50, 57, 62, 65]), ("Dm", 50, [50, 57, 62, 65]),
        ("F",  53, [53, 57, 60, 65]), ("A7", 45, [45, 52, 57, 61]),
    ]
    prog_b = [
        ("Gm", 43, [43, 50, 55, 58]), ("Dm", 50, [50, 57, 62, 65]),
        ("Bb", 46, [46, 53, 58, 62]), ("A7", 45, [45, 52, 57, 61]),
        ("Gm", 43, [43, 50, 55, 58]), ("Dm", 50, [50, 57, 62, 65]),
        ("C",  48, [48, 55, 60, 64]), ("A7", 45, [45, 52, 57, 61]),
    ]
    bars = prog_a + prog_a + prog_b + prog_b  # 32 bars = 128 beats

    for bar_idx, (cname, root, ch_notes) in enumerate(bars):
        b = bar_idx * 4.0
        fifth = root + 7

        # Galloping upright bass (D - A - D - A gallop)
        t_bass.note(b + 0.0, root - 12, 0.75, 102)
        t_bass.note(b + 1.0, fifth - 12, 0.45, 86)
        t_bass.note(b + 1.5, root - 12, 0.45, 92)
        t_bass.note(b + 2.0, root - 12, 0.75, 100)
        t_bass.note(b + 3.0, fifth - 12, 0.45, 84)
        t_bass.note(b + 3.5, root - 12, 0.45, 90)

        # Twangy Western guitar galloping arpeggio + strum
        t_gtr.chord(b + 0.0, ch_notes, 0.7, 84, strum=0.04)
        t_gtr.note(b + 1.0, ch_notes[1], 0.4, 72)
        t_gtr.note(b + 1.5, ch_notes[2], 0.4, 78)
        t_gtr.chord(b + 2.0, ch_notes, 0.7, 82, strum=0.04)
        t_gtr.note(b + 3.0, ch_notes[3], 0.4, 76)
        t_gtr.note(b + 3.5, ch_notes[2], 0.4, 72)

        # Desert strings pad on every bar
        t_str.chord(b + 0.0, [n + 12 for n in ch_notes[:3]], 3.85, 56)

        # Cavalry galloping drums (Kick 36, Snare 38, Hi-Hat 42, Tambourine 54, Tom 45)
        t_drm.note(b + 0.0, 36, 0.25, 104)
        t_drm.note(b + 0.5, 42, 0.20, 62)
        t_drm.note(b + 1.0, 38, 0.25, 92)
        t_drm.note(b + 1.5, 38, 0.20, 66)
        t_drm.note(b + 1.75, 38, 0.20, 74)
        t_drm.note(b + 2.0, 36, 0.25, 100)
        t_drm.note(b + 2.5, 54, 0.20, 70)
        t_drm.note(b + 3.0, 38, 0.25, 94)
        t_drm.note(b + 3.5, 45, 0.25, 80)
        if bar_idx % 8 == 0:
            t_drm.note(b + 0.0, 49, 0.8, 90)  # Crash on section start

    # Section A1 (bars 0..7): Iconic Leone-style lone Whistle motif!
    whistle_a = [
        (0.0, 74, 0.75), (0.75, 77, 0.25), (1.0, 81, 1.5), (2.5, 79, 0.5), (3.0, 77, 0.9),
        (4.0, 74, 2.0),  (6.5, 72, 0.5),  (7.0, 74, 0.9),
        (8.0, 70, 1.5),  (9.5, 74, 0.5),  (10.0, 77, 1.5), (11.5, 76, 0.5),
        (12.0, 72, 1.75),(14.0, 76, 1.75),
        (16.0, 74, 0.75),(16.75, 77, 0.25),(17.0, 81, 1.5),(18.5, 82, 0.5),(19.0, 81, 0.9),
        (20.0, 77, 1.5), (21.5, 74, 1.5),
        (24.0, 77, 1.5), (25.5, 81, 1.5), (27.0, 79, 0.9),
        (28.0, 76, 2.0), (30.0, 73, 1.75),
    ]
    for beat, p, d in whistle_a:
        t_whis.note(beat, p, d, 102)
        # Repeat in Section A2 (bars 8..15) with Harmonica harmony a 3rd below!
        t_whis.note(beat + 32.0, p, d, 104)
        t_harm.note(beat + 32.0, p - 12, d, 84)

    # Section B1 & B2 (bars 16..31): Heroic Mariachi Trumpet showdown fanfare!
    trumpet_b = [
        (0.0, 79, 0.75), (0.75, 79, 0.25), (1.0, 82, 1.5), (2.5, 79, 0.5), (3.0, 77, 0.9),
        (4.0, 74, 1.5),  (5.5, 77, 0.5),  (6.0, 81, 1.75),
        (8.0, 82, 1.5),  (9.5, 81, 0.5),  (10.0, 79, 0.9), (11.0, 77, 0.9),
        (12.0, 76, 2.0), (14.0, 73, 1.75),
        (16.0, 79, 0.75),(16.75, 82, 0.25),(17.0, 86, 1.5),(18.5, 84, 0.5),(19.0, 82, 0.9),
        (20.0, 81, 1.5), (21.5, 77, 0.5), (22.0, 74, 1.75),
        (24.0, 79, 1.25),(25.5, 76, 1.25),(27.0, 72, 0.9),
        (28.0, 73, 1.75),(30.0, 76, 1.75),
    ]
    for beat, p, d in trumpet_b:
        t_trp.note(64.0 + beat, p, d, 98)
        t_trp.note(96.0 + beat, p, d, 102)
        t_harm.note(96.0 + beat, p - 12, d, 86)

    return build_smf([t_meta, t_gtr, t_whis, t_trp, t_harm, t_bass, t_str, t_drm])


def build_fistit() -> bytes:
    """
    FOD01..FOD09 (A Fistful of GZDoom Frontier Towns) — Dusty Frontier Saloon & Patrol Theme
    in A minor (126 BPM): Honky-Tonk Piano, Banjo, Steel Guitar, Harmonica, Upright Bass, Drums.
    """
    t_meta = MidiTrack("Meta", channel=-1)
    t_meta.tempo(0, 126)

    t_pno  = MidiTrack("Saloon Piano",  channel=0, program=3,   volume=94, pan=48)   # Honky-Tonk Piano
    t_bnj  = MidiTrack("Frontier Banjo",channel=1, program=105, volume=92, pan=82)   # Banjo
    t_harm = MidiTrack("Outlaw Harp",   channel=2, program=22,  volume=98, pan=64)   # Harmonica
    t_gtr  = MidiTrack("Rhythm Guitar", channel=3, program=25,  volume=84, pan=38)   # Steel Guitar
    t_bass = MidiTrack("Upright Bass",  channel=4, program=32,  volume=104, pan=64)  # Acoustic Bass
    t_drm  = MidiTrack("Frontier Drums",channel=9, program=None,volume=94, pan=64)

    # 24-bar progression (96 beats): Am - Am - F - G | Am - C - Dm - E7 (x3)
    prog = [
        (45, [57, 60, 64]), (45, [57, 60, 64]), (41, [53, 57, 60]), (43, [55, 59, 62]),
        (45, [57, 60, 64]), (48, [60, 64, 67]), (50, [62, 65, 69]), (40, [52, 56, 59, 62]),
    ] * 3

    for idx, (root, triad) in enumerate(prog):
        b = idx * 4.0
        # Boom-chick frontier upright bass
        t_bass.note(b + 0.0, root, 0.8, 102)
        t_bass.note(b + 1.0, root + 7, 0.4, 82)
        t_bass.note(b + 2.0, root, 0.8, 98)
        t_bass.note(b + 3.0, root + 5, 0.45, 86)
        t_bass.note(b + 3.5, root + 7, 0.45, 88)

        # Honky-tonk offbeat saloon chords
        t_pno.chord(b + 0.5, triad, 0.4, 78)
        t_pno.chord(b + 1.5, triad, 0.4, 80)
        t_pno.chord(b + 2.5, triad, 0.4, 78)
        t_pno.chord(b + 3.5, triad, 0.4, 84)

        # Rolling Banjo 8th-note Western picking
        pat = [triad[0], triad[1], triad[2], triad[1], triad[0] + 12, triad[2], triad[1], triad[2]]
        for step, p in enumerate(pat):
            t_bnj.note(b + step * 0.5, p, 0.42, 74 if step % 2 else 88)

        # Rhythm guitar strum
        t_gtr.chord(b + 0.0, triad, 0.85, 76, strum=0.03)
        t_gtr.chord(b + 2.0, triad, 0.85, 76, strum=0.03)

        # Train-beat frontier drums
        t_drm.note(b + 0.0, 36, 0.25, 100)
        t_drm.note(b + 0.5, 42, 0.2, 64)
        t_drm.note(b + 1.0, 38, 0.25, 90)
        t_drm.note(b + 1.5, 42, 0.2, 66)
        t_drm.note(b + 2.0, 36, 0.25, 96)
        t_drm.note(b + 2.5, 38, 0.2, 70)
        t_drm.note(b + 3.0, 38, 0.25, 92)
        t_drm.note(b + 3.5, 42, 0.2, 68)

    # Bluesy frontier harmonica lead across all 3 choruses
    harp_phrase = [
        (0.0, 69, 0.75), (0.75, 72, 0.25), (1.0, 76, 1.5), (2.5, 75, 0.5), (3.0, 72, 0.9),
        (4.0, 69, 1.75), (6.0, 67, 0.75),  (7.0, 69, 0.9),
        (8.0, 65, 1.5),  (9.5, 69, 0.5),   (10.0, 72, 1.5),
        (12.0, 74, 1.5), (13.5, 72, 0.5),  (14.0, 71, 1.75),
        (16.0, 69, 0.75),(16.75, 72, 0.25),(17.0, 76, 1.5),(18.5, 79, 0.5),(19.0, 76, 0.9),
        (20.0, 72, 1.5), (21.5, 76, 0.5),  (22.0, 79, 1.75),
        (24.0, 77, 1.5), (25.5, 74, 1.25), (27.0, 72, 0.9),
        (28.0, 71, 1.75),(30.0, 68, 1.75),
    ]
    for rep in range(3):
        off = rep * 32.0
        for beat, p, d in harp_phrase:
            t_harm.note(off + beat, p + (12 if rep == 2 else 0), d, 98)

    return build_smf([t_meta, t_pno, t_bnj, t_harm, t_gtr, t_bass, t_drm])


def build_title_overture() -> bytes:
    """D_DM2TTL — Slow brooding High-Noon overture in D minor (84 BPM)."""
    t_meta = MidiTrack("Meta", channel=-1)
    t_meta.tempo(0, 84)
    t_bell = MidiTrack("Church Bell",    channel=0, program=14, volume=92, pan=74)  # Tubular Bells
    t_gtr  = MidiTrack("Nylon Guitar",   channel=1, program=24, volume=96, pan=44)
    t_whis = MidiTrack("Lone Whistle",   channel=2, program=78, volume=102, pan=64)
    t_str  = MidiTrack("Horizon Strings",channel=3, program=48, volume=74, pan=64)

    chords = [
        [50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 64], [45, 52, 57, 61],
        [50, 57, 62, 65], [43, 50, 55, 58], [46, 53, 58, 62], [45, 52, 57, 61],
    ] * 2
    for i, ch in enumerate(chords):
        b = i * 4.0
        if i % 2 == 0:
            t_bell.note(b, ch[0] + 12, 3.5, 88)
        t_str.chord(b, [n + 12 for n in ch[:3]], 3.9, 64)
        for s in range(4):
            t_gtr.note(b + s, ch[s % len(ch)], 0.9, 84)
    mel = [
        (0, 74, 1.5), (1.5, 77, 0.5), (2, 81, 2.0), (4, 79, 1.5), (5.5, 77, 0.5), (6, 74, 2.0),
        (8, 72, 1.5), (9.5, 76, 0.5), (10, 79, 2.0), (12, 76, 2.0), (14, 73, 2.0),
        (16, 74, 1.5), (17.5, 77, 0.5), (18, 81, 2.0), (20, 82, 1.5), (21.5, 79, 0.5), (22, 77, 2.0),
        (24, 74, 1.5), (25.5, 77, 0.5), (26, 79, 2.0), (28, 76, 2.0), (30, 73, 2.0),
    ]
    for b, p, d in mel:
        t_whis.note(b, p, d, 96)
        t_whis.note(b + 32, p, d, 98)
    return build_smf([t_meta, t_bell, t_gtr, t_whis, t_str])


def build_intermission_rag() -> bytes:
    """D_DM2INT — Upbeat Saloon Ragtime Bounty Tally in G major (134 BPM)."""
    t_meta = MidiTrack("Meta", channel=-1)
    t_meta.tempo(0, 134)
    t_pno  = MidiTrack("Ragtime Piano", channel=0, program=3,   volume=100, pan=54)
    t_bnj  = MidiTrack("Saloon Banjo",  channel=1, program=105, volume=88,  pan=78)
    t_bass = MidiTrack("Rag Bass",      channel=2, program=32,  volume=98,  pan=64)
    t_drm  = MidiTrack("Rag Drums",     channel=9, program=None,volume=86,  pan=64)

    prog = [
        (43, [55, 59, 62]), (43, [55, 59, 62]), (48, [60, 64, 67]), (48, [60, 64, 67]),
        (50, [62, 66, 69]), (43, [55, 59, 62]), (45, [57, 61, 64]), (50, [62, 66, 69]),
    ] * 2
    for i, (r, ch) in enumerate(prog):
        b = i * 4.0
        t_bass.note(b + 0, r, 0.5, 98)
        t_bass.note(b + 2, r + 7, 0.5, 92)
        t_pno.chord(b + 1, ch, 0.45, 86)
        t_pno.chord(b + 3, ch, 0.45, 86)
        for s in range(8):
            t_bnj.note(b + s * 0.5, ch[s % 3] + (12 if s == 4 else 0), 0.35, 80)
        t_drm.note(b + 0, 36, 0.2, 92)
        t_drm.note(b + 1, 38, 0.2, 82)
        t_drm.note(b + 2, 36, 0.2, 88)
        t_drm.note(b + 3, 38, 0.2, 86)
    rag_mel = [
        (0, 71, 0.5), (0.5, 74, 0.5), (1.0, 79, 0.75), (1.75, 78, 0.25), (2.0, 79, 1.0), (3.0, 74, 0.75),
        (4, 71, 0.5), (4.5, 74, 0.5), (5.0, 76, 1.0),  (6.0, 74, 1.5),
        (8, 72, 0.5), (8.5, 76, 0.5), (9.0, 79, 1.0),  (10.0, 81, 0.75), (11.0, 79, 0.75),
        (12, 76, 1.0),(13.0, 72, 1.0),(14.0, 74, 1.5),
        (16, 78, 0.5),(16.5, 81, 0.5),(17.0, 83, 1.0), (18.0, 81, 1.0),  (19.0, 78, 0.75),
        (20, 79, 1.0),(21.0, 74, 1.0),(22.0, 71, 1.5),
        (24, 73, 0.5),(24.5, 76, 0.5),(25.0, 81, 1.5), (28.0, 78, 1.0),  (29.0, 74, 1.0), (30.0, 79, 1.75),
    ]
    for rep in range(2):
        for b, p, d in rag_mel:
            t_pno.note(rep * 32 + b, p, d, 102)
    return build_smf([t_meta, t_pno, t_bnj, t_bass, t_drm])


def build_campfire_ballad() -> bytes:
    """D_READ_M — Sunset Campfire Guitar & Harmonica Ballad in E minor (92 BPM)."""
    t_meta = MidiTrack("Meta", channel=-1)
    t_meta.tempo(0, 92)
    t_gtr  = MidiTrack("Campfire Guitar", channel=0, program=24, volume=96, pan=48)
    t_harm = MidiTrack("Sunset Harp",     channel=1, program=22, volume=94, pan=68)
    t_str  = MidiTrack("Evening Strings", channel=2, program=48, volume=68, pan=64)

    prog = [
        [52, 59, 64, 67], [48, 55, 60, 64], [43, 50, 55, 59], [50, 57, 62, 66],
        [52, 59, 64, 67], [48, 55, 60, 64], [47, 54, 59, 63], [52, 59, 64, 67],
    ] * 2
    for i, ch in enumerate(prog):
        b = i * 4.0
        t_str.chord(b, [n + 12 for n in ch[:3]], 3.9, 60)
        for s in range(8):
            t_gtr.note(b + s * 0.5, ch[[0, 1, 2, 3, 2, 1, 2, 3][s]], 0.48, 82)
    mel = [
        (0, 76, 1.5), (1.5, 79, 0.5), (2, 78, 1.5), (3.5, 76, 0.5),
        (4, 72, 2.0), (6, 76, 1.5),   (8, 74, 2.0), (10, 71, 1.5),
        (12, 74, 1.5),(14, 78, 1.75), (16, 76, 1.5),(18, 79, 2.0),
        (20, 81, 1.5),(22, 79, 1.5),  (24, 78, 2.0),(26, 75, 1.5), (28, 76, 3.5),
    ]
    for rep in range(2):
        for b, p, d in mel:
            t_harm.note(rep * 32 + b, p, d, 92)
    return build_smf([t_meta, t_gtr, t_harm, t_str])


def generate_all(out_dir: str) -> dict[str, bytes]:
    os.makedirs(out_dir, exist_ok=True)
    tracks = {
        "SpiritRiders-Telecasted.mid": build_spirit_riders(),
        "fistit.mid":                  build_fistit(),
        "D_DM2TTL.mid":                build_title_overture(),
        "D_DM2INT.mid":                build_intermission_rag(),
        "D_READ_M.mid":                build_campfire_ballad(),
    }
    for name, data in tracks.items():
        p = os.path.join(out_dir, name)
        with open(p, "wb") as f:
            f.write(data)
        print(f"  Generated MIDI: {name:30s} ({len(data):6d} bytes)")
    return tracks


if __name__ == "__main__":
    generate_all("/opt/cowboy-work/working/midi")
