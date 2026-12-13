# -*- coding: utf-8 -*-
"""The sound-effect files in assets/sfx/, cut from CC0 packs on OpenGameArt.

The author asked the AI to choose them (2026-12-13: there were several hundred candidates, too many to audition
one by one). The AI cannot hear: it chose by what each file is called, by measurements (length, level, attack,
brightness, pitch movement) and by looking at spectrograms. The author then listened to the nineteen picks and
had ten replaced (tick, msg, drop, tool, the three gather sounds, miracle, warn, crisis); after a second
listening pass ten again (tick, msg, drop, tool, weapon, miracle, sparkle, warn, crisis, calm). What plays where is the SAMPLES table in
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
    ('tick',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/click_3.ogg',                          -33, {'fade': 0.04}),
    ('refuse',  'oga_interface-sounds/error_006.ogg',         -30, {}),
    ('drop',    'oga_sci-fi-sounds/doorOpen_001.ogg',         -30, {'fade': 0.06}),
    ('knock',   'oga_75-cc0-breaking-falling-hit-sfx/bfh1_wood_hit_01.ogg', -28, {}),
    ('pop1',    'oga_pop-sounds/pop4.ogg',                    -27, {}),
    ('pop2',    'oga_pop-sounds/pop8.ogg',                    -27, {}),
    ('swing',   'oga_swishes-sound-pack/swish-3.wav',         -28, {}),
    ('clang',   'oga_metal-impact-sounds/clink3.wav',         -28, {}),
    ('bell',    'oga_bell-dingschimes/bell_ding3.wav',        -28, {'fade': 0.25}),
    ('rustle',  'oga_50-rpg-sound-effects/cloth2.ogg',        -30, {'fade': 0.04}),
    ('step1',   'oga_50-rpg-sound-effects/footstep00.ogg',    -30, {}),
    ('step2',   'oga_50-rpg-sound-effects/footstep07.ogg',    -30, {}),
    ('clack',   'oga_metal-impact-sounds/thud3.wav',          -30, {'fade': 0.05}),
    ('unlock',  'oga_interface-sounds/confirmation_002.ogg',  -28, {}),
    ('magic',   'oga_ui-sound-effects-button-clicks-user-feedback-notifications/chimes.ogg',                           -28, {'fade': 0.3}),
    ('scan',    'oga_interface-sounds/question_003.ogg',      -29, {}),
    ('sparkle', 'oga_metal-impact-sounds/bing1.wav',          -29, {'fade': 0.1}),
    ('era',     'oga_win-jingle/WinVibraphone.ogg',           -25, {'fade': 0.4}),
    ('warn',    'oga_alertnotification-sound/alert.flac',     -28, {'fade': 0.1}),
    ('alarm',   'oga_short-alarm/alarm_0.ogg',                -28, {'fade': 0.15}),
    ('calm',    'oga_interface-sounds/confirmation_004.ogg',  -28, {}),
    ('msg',     'oga_3-pop-sounds/pop3.ogg',                  -30, {}),
]

# Alternatives the author can pick by ear on itch/update.html (step 0) instead of having the AI guess again.
# Built only when a third folder is given (audition/sfx-alt, not in Git, not shipped). Two per sound the author
# rejected twice; when one is chosen it moves up into PICKS and its row here goes.
ALTS = [
    ('tick_b',    'oga_3-pop-sounds/pop1.ogg',                -33, {}),
    ('tick_c',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/click_4.ogg',                        -34, {'fade': 0.04}),
    ('msg_b',     'oga_ui-sound-effects-button-clicks-user-feedback-notifications/Ding.ogg',                           -30, {'fade': 0.1}),
    ('msg_c',     'oga_5-blip-ui-sound-effects/blipUI2.wav',  -31, {'fade': 0.05}),
    ('drop_b',    'oga_interface-sounds/close_002.ogg',       -30, {}),
    ('drop_c',    'oga_63-digital-sound-effects-lasers-phasers-space-etc/phaserDown3.mp3',                    -30, {}),
    ('tool_b',    'oga_30-cc0-sfx-loops/saw.ogg',             -29, {'end': 0.75, 'fade': 0.08}),
    ('tool_c',    'oga_50-rpg-sound-effects/metalLatch.ogg',  -28, {}),
    ('weapon_b',  'oga_50-rpg-sound-effects/knifeSlice.ogg',  -27, {'fade': 0.05}),
    ('weapon_c',  'oga_sci-fi-sounds/impactMetal_000.ogg',    -27, {'fade': 0.05}),
    ('miracle_b', 'oga_ufo-beam/Beam.ogg',                    -28, {'end': 1.5, 'fade': 0.4}),
    ('miracle_c', 'oga_interface-sounds/maximize_005.ogg',    -29, {}),
    ('sparkle_b', 'oga_bell-dingschimes/bell_ding1.wav',      -29, {'fade': 0.2}),
    ('sparkle_c', 'oga_interface-sounds/confirmation_003.ogg', -29, {}),
    ('warn_b',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/ding_deep.ogg',                      -28, {'fade': 0.2}),
    ('warn_c',    'oga_interface-sounds/question_002.ogg',    -29, {}),
    ('crisis_b',  'oga_63-digital-sound-effects-lasers-phasers-space-etc/twoTone1.mp3',                       -28, {}),
    ('crisis_c',  'oga_interface-sounds/error_003.ogg',       -28, {}),
    ('calm_b',    'oga_interface-sounds/maximize_009.ogg',    -29, {}),
    ('calm_c',    'oga_63-digital-sound-effects-lasers-phasers-space-etc/highUp.mp3',                         -29, {}),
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
