# -*- coding: utf-8 -*-
"""The sound-effect files in assets/sfx/, cut from CC0 packs on OpenGameArt.

The author asked the AI to choose them (2026-12-13: there were several hundred candidates, too many to audition
one by one). The AI cannot hear: it chose by what each file is called, by measurements (length, level, attack,
brightness, pitch movement) and by looking at spectrograms. The author then listened to the nineteen picks and
had ten replaced (tick, msg, drop, tool, the three gather sounds, miracle, warn, crisis). What plays where is the SAMPLES table in
src/ui/audio.js; where each file came from is SFX in data/credits.js. Keep the three in step.

usage: python tools/sfx/build.py <folder with the downloaded packs (audition/files)> <out folder (assets/sfx)>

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
    ('tick',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/click_1.ogg', -34, {'fade': 0.05}),
    ('refuse',  'oga_interface-sounds/error_006.ogg',         -30, {}),
    ('drop',    'oga_swishes-sound-pack/swish-7.wav',         -29, {}),
    ('chop',    'oga_50-rpg-sound-effects/chop.ogg',          -28, {}),
    ('pop1',    'oga_pop-sounds/pop4.ogg',                    -27, {}),
    ('pop2',    'oga_pop-sounds/pop8.ogg',                    -27, {}),
    ('slice',   'oga_50-rpg-sound-effects/knifeSlice2.ogg',   -27, {'fade': 0.05}),
    ('bell',    'oga_bell-dingschimes/bell_ding3.wav',        -28, {'fade': 0.25}),
    ('rustle',  'oga_50-rpg-sound-effects/cloth2.ogg',        -30, {'fade': 0.04}),
    ('step1',   'oga_50-rpg-sound-effects/footstep00.ogg',    -30, {}),
    ('step2',   'oga_50-rpg-sound-effects/footstep07.ogg',    -30, {}),
    ('clack',   'oga_metal-impact-sounds/thud3.wav',          -30, {'fade': 0.05}),
    ('unlock',  'oga_interface-sounds/confirmation_002.ogg',  -28, {}),
    ('magic',   'oga_positive-sound/positive_0.ogg',          -27, {'fade': 0.3}),
    ('scan',    'oga_interface-sounds/question_003.ogg',      -29, {}),
    ('sparkle', 'oga_interface-sounds/confirmation_003.ogg',  -29, {}),
    ('era',     'oga_win-jingle/WinVibraphone.ogg',           -25, {'fade': 0.4}),
    ('warn',    'oga_ui-sound-effects-button-clicks-user-feedback-notifications/alarm2.ogg', -29, {'fade': 0.06}),
    ('alarm',   'oga_ui-sound-effects-button-clicks-user-feedback-notifications/alarm.ogg',  -29, {'fade': 0.04}),
    ('calm',    'oga_interface-sounds/confirmation_001.ogg',  -28, {}),
    ('msg',     'oga_kalimba-two-notes/kalimba.wav',          -30, {'fade': 0.1}),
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


os.makedirs(OUT, exist_ok=True)
print('%-8s %6s %6s %6s  %s' % ('file', 'sec', 'peak', 'rms', 'gain for SAMPLES'))
for name, src, target, opt in PICKS:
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
    out = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', path, '-vn', '-ac', '1', '-ar', str(SR), '-af', af,
                    '-c:a', 'libmp3lame', '-q:a', '3', '-map_metadata', '-1', out], check=True)
    pk2, rms2 = level(decode(out))
    g = min(10 ** ((target - rms2) / 20), 0.5 / 10 ** (pk2 / 20))
    print('%-8s %6.2f %6.1f %6.1f  %.2f   (%d bytes)' % (name, dur, pk2, rms2, g, os.path.getsize(out)))
