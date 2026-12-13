# -*- coding: utf-8 -*-
"""The sound-effect files in assets/sfx/, cut from CC0 packs on OpenGameArt.

The author asked the AI to choose them (2026-12-13: there were several hundred candidates, too many to audition
one by one). The AI cannot hear: it chose by what each file is called, by measurements (length, level, attack,
brightness, pitch movement) and by looking at spectrograms. What plays where is the SAMPLES table in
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
    ('tick',    'oga_interface-sounds/drop_003.ogg',          -34, {}),
    ('refuse',  'oga_interface-sounds/error_006.ogg',         -30, {}),
    ('drop',    'oga_interface-sounds/minimize_005.ogg',      -30, {}),
    ('clink',   'oga_metal-impact-sounds/clink2.wav',               -28, {}),
    ('pop1',    'oga_pop-sounds/pop4.ogg',                          -27, {}),
    ('pop2',    'oga_pop-sounds/pop8.ogg',                          -27, {}),
    ('slice',   'oga_50-rpg-sound-effects/knifeSlice2.ogg',         -27, {'fade': 0.05}),
    ('bell',    'oga_bell-dingschimes/bell_ding3.wav',              -28, {'fade': 0.25}),
    ('pluck',   'oga_interface-sounds/pluck_001.ogg',         -31, {}),
    ('chirp',   'oga_interface-sounds/drop_004.ogg',          -31, {}),
    ('ping',    'oga_interface-sounds/glass_001.ogg',         -32, {}),
    ('unlock',  'oga_interface-sounds/confirmation_002.ogg',  -28, {}),
    ('hum',     'oga_sci-fi-sounds/forceField_002.ogg',       -25, {'fade': 0.08}),
    ('scan',    'oga_interface-sounds/question_003.ogg',      -29, {}),
    ('sparkle', 'oga_interface-sounds/confirmation_003.ogg',  -29, {}),
    ('era',     'oga_win-jingle/WinVibraphone.ogg',                 -25, {'fade': 0.4}),
    ('warn',    'oga_interface-sounds/question_001.ogg',      -28, {}),
    ('alarm',   'oga_alarm-1/alarm_2.ogg',                          -26, {'end': 1.11, 'fade': 0.06}),
    ('calm',    'oga_interface-sounds/confirmation_001.ogg',  -28, {}),
    ('msg',     'oga_interface-sounds/maximize_007.ogg',      -30, {}),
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
