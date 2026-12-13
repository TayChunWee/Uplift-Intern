# -*- coding: utf-8 -*-
"""The sound-effect files in assets/sfx/, cut from CC0 packs on OpenGameArt.

The author asked the AI to choose them (2026-12-13: there were several hundred candidates, too many to audition
one by one). The AI cannot hear: it chose by what each file is called, by measurements (length, level, attack,
brightness, pitch movement) and by looking at spectrograms. The author then listened to the nineteen picks and
had ten replaced (tick, msg, drop, tool, the three gather sounds, miracle, warn, crisis); after a second
listening pass ten again (tick, msg, drop, tool, weapon, miracle, sparkle, warn, crisis, calm); after a third,
seven more (tick, drop, tool, the three gather sounds, miracle), and msg and sparkle went back to the synthesized
versions at the author's choice, so they have no file here. After a fourth pass the author took two of the
alternatives (gather.fauna, gather.mineral) and sent tick, tool, gather.flora and miracle back once more. What plays where is the SAMPLES table in
src/ui/audio.js; where each file came from is SFX in data/credits.js. Keep the three in step.

usage: python tools/sfx/build.py <folder with the downloaded packs (audition/files)> <out folder (assets/sfx)> [audition/sfx-alt]

Each file is cut to the sound itself (leading and trailing silence removed), given a short fade-out,
brought to a peak of -1 dBFS and encoded as mono mp3. The script prints the level of each result and the
gain that brings it to the target level for its kind of sound; those gains are copied into SAMPLES by hand.
"""
import array, math, os, subprocess, sys

SRC, OUT = sys.argv[1], sys.argv[2]
SR = 44100

# name | source file | target level (RMS of the sound, dB, before the effects bus) | options
#   end: keep only this many seconds of the sound; fade: fade-out length in seconds
PICKS = [
    ('tick',    'oga_51-ui-sound-effects-buttons-switches-and-clicks/rollover5.wav',                        -33, {}),
    ('refuse',  'oga_interface-sounds/error_006.ogg',                        -30, {}),
    ('drop',    'oga_interface-sounds/minimize_006.ogg',                     -30, {}),
    ('ratchet', 'oga_interface-sounds/scroll_005.ogg',                       -29, {'end': 0.42, 'fade': 0.05}),
    ('pop1',    'oga_pop-sounds/pop4.ogg',                    -27, {}),
    ('pop2',    'oga_pop-sounds/pop8.ogg',                    -27, {}),
    ('swing',   'oga_swishes-sound-pack/swish-3.wav',         -28, {}),
    ('clang',   'oga_metal-impact-sounds/clink3.wav',         -28, {}),
    ('bell',    'oga_bell-dingschimes/bell_ding3.wav',        -28, {'fade': 0.25}),
    ('twig',    'oga_75-cc0-breaking-falling-hit-sfx/bfh1_wood_breaking_03.ogg',            -30, {}),
    ('hop',     'oga_63-digital-sound-effects-lasers-phasers-space-etc/phaseJump2.mp3',                       -31, {}),
    ('rock',    'oga_75-cc0-breaking-falling-hit-sfx/bfh1_rock_falling_02.ogg',             -30, {}),
    ('unlock',  'oga_interface-sounds/confirmation_002.ogg',                 -28, {}),
    ('magic',   'oga_classic-fanfare-lick/fanfare_3.ogg',     -27, {'skip': 0.145, 'fade': 0.4}),
    ('scan',    'oga_interface-sounds/question_003.ogg',                     -29, {}),
    ('era',     'oga_win-jingle/WinVibraphone.ogg',           -25, {'fade': 0.4}),
    ('warn',    'oga_alertnotification-sound/alert.flac',     -28, {'fade': 0.1}),
    ('alarm',   'oga_short-alarm/alarm_0.ogg',                -28, {'fade': 0.15}),
    ('calm',    'oga_interface-sounds/confirmation_004.ogg',                 -28, {}),
]

# Alternatives the author can pick by ear on itch/update.html (step 0) instead of having the AI guess again.
# Built only when a third folder is given (audition/sfx-alt, not in Git, not shipped). Four per sound that is
# still open; when one is chosen it moves up into PICKS and its row here goes.
ALTS = [
    ('tick_b',    'oga_interface-sounds/maximize_008.ogg',                   -33, {}),
    ('tick_c',    'oga_51-ui-sound-effects-buttons-switches-and-clicks/switch21.wav',                       -33, {}),
    ('tick_d',    'oga_51-ui-sound-effects-buttons-switches-and-clicks/mouseclick1.wav',                    -34, {}),
    ('tick_e',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/dum.ogg',                            -33, {}),
    ('tool_b',    'oga_63-digital-sound-effects-lasers-phasers-space-etc/phaserUp3.mp3',                      -30, {}),
    ('tool_c',    'oga_50-rpg-sound-effects/metalPot3.ogg',   -29, {'fade': 0.1}),
    ('tool_d',    'oga_51-ui-sound-effects-buttons-switches-and-clicks/switch34.wav',                       -29, {}),
    ('tool_e',    'oga_85-short-music-jingles/jingles_SAX16.ogg', -29, {'fade': 0.08}),
    ('flora_b',   'oga_63-digital-sound-effects-lasers-phasers-space-etc/phaserUp5.mp3',                      -31, {}),
    ('flora_c',   'oga_interface-sounds/scratch_001.ogg',                    -31, {}),
    ('flora_d',   'oga_swishes-sound-pack/swish-9.wav',       -30, {}),
    ('flora_e',   'oga_50-rpg-sound-effects/handleSmallLeather2.ogg', -30, {}),
    ('miracle_b', 'oga_sci-fi-sounds/forceField_002.ogg',     -27, {'fade': 0.2}),
    ('miracle_c', 'oga_sci-fi-sounds/laserLarge_002.ogg',     -29, {'fade': 0.1}),
    ('miracle_d', 'oga_ui-sound-effects-button-clicks-user-feedback-notifications/ding_deep.ogg',                      -27, {'fade': 0.3}),
    ('miracle_e', 'oga_wind-whoosh-loop/wind woosh loop.ogg', -27, {'end': 1.3, 'fade': 0.6}),
]


def decode(path, extra=()):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, *extra, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                       stdout=subprocess.PIPE, check=True)
    a = array.array('h')
    a.frombytes(p.stdout[:len(p.stdout) // 2 * 2])
    return a


def level(a):
    pk = max(max(a), -min(a)) / 32768
    rms = math.sqrt(sum(x * x for x in a) / len(a)) / 32768
    return 20 * math.log10(pk), 20 * math.log10(rms)


def cut(name, src, target, opt, outdir):
    path = os.path.join(SRC, src)
    a = decode(path)
    pk = max(max(a), -min(a))
    th = pk * 10 ** (-45 / 20)
    start = next(i for i, x in enumerate(a) if abs(x) > th)
    stop = len(a) - next(i for i, x in enumerate(reversed(a)) if abs(x) > th)
    start = max(0, start - int(0.003 * SR))
    start += int(opt.get('skip', 0) * SR)  # a quiet lead-in the silence threshold does not catch
    stop = min(len(a), stop + int(0.01 * SR))
    if 'end' in opt:
        stop = min(stop, start + int(opt['end'] * SR))
    dur = (stop - start) / SR
    fade = min(opt.get('fade', 0.015), dur / 2)
    gain = 20 * math.log10(32768 * 10 ** (-1 / 20) / pk)
    af = 'atrim=start_sample=%d:end_sample=%d,asetpts=PTS-STARTPTS,volume=%.2fdB,afade=t=out:st=%.4f:d=%.4f' % (
        start, stop, gain, dur - fade, fade)
    out = os.path.join(outdir, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vn', '-ac', '1', '-ar', str(SR), '-af', af,
                    '-c:a', 'libmp3lame', '-q:a', '3', '-map_metadata', '-1', out], check=True)
    pk2, rms2 = level(decode(out))
    g = min(10 ** ((target - rms2) / 20), 0.5 / 10 ** (pk2 / 20))
    print('%-10s %6.2f %6.1f %6.1f  %.2f   (%d bytes)' % (name, dur, pk2, rms2, g, os.path.getsize(out)))
    return round(g, 2)


os.makedirs(OUT, exist_ok=True)
print('%-10s %6s %6s %6s  %s' % ('file', 'sec', 'peak', 'rms', 'gain for SAMPLES'))
for name, src, target, opt in PICKS:
    cut(name, src, target, opt, OUT)
if len(sys.argv) > 3:
    import json
    ALT = sys.argv[3]
    os.makedirs(ALT, exist_ok=True)
    print('-- alternatives --')
    gains = {name: cut(name, src, target, opt, ALT) for name, src, target, opt in ALTS}
    json.dump(gains, open(os.path.join(ALT, 'alts.json'), 'w'), indent=0)
