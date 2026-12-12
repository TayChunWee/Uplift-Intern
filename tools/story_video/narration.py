# -*- coding: utf-8 -*-
# Opening-story narration (GDD 11.14): one take per language with Seed Audio 1.5 (through EvoLink),
# then cut into five files assets/story/vo_<lang>_<n>.mp3.
#
#   python narration.py take zh en      # costs credits: about 3 per language (30-35 s at 0.08 credits/s)
#   python narration.py cut             # needs ffmpeg; uses the CUTS table below
#
# Run with SSL_CERT_FILE pointing at Git's CA bundle (see CLAUDE.md). The key is read by evolink.py.
# The author asked for "a lower male voice" (2026-12-13), listened to six samples and picked these two voices
# ("alt2" in voice-samples/). The first version in the game used zh_male_cixingjieshuonan_uranus_bigtts and
# ICL_uranus_en_male_michael_tob with pitch_rate -4; the author replaced both.
# Nobody at the keyboard of this script can hear: only pitch and length were measured. The author has to listen.
import io, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
WORK = os.path.join(HERE, 'narration_work')  # raw takes, not committed
sys.path.insert(0, HERE)

# voice id, pitch_rate (semitones), speech_rate, how to read. The voices are the ones the author picked.
# Each line has to fit a 6 s clip played at normal speed (the author, 2026-12-13: slowed clips are noticeable,
# shorten the narration instead), so a cut line should come out at about 5.6 s or less. The pace of the samples
# the author heard (speech_rate -10, "slowly") made even 17 to 24 characters run 5 to 7.6 s, so both languages are
# read at a natural pace now.
VOICES = {'zh': ('ICL_uranus_zh_male_chunhoudiyin_tob', 0, 0, 'deadpan, at a natural, steady pace'),
          'en': ('ICL_uranus_en_male_alastor_tob', -2, 0, 'deadpan, at a natural, steady pace')}
PROMPT = ('Use the voice of clip 1. A calm, low-pitched, unhurried male documentary narrator reads the following five lines '
          'in %s, %s, in the same voice and at the same level throughout, with a clear pause of about one '
          'and a half seconds between lines: %s Speak only the quoted lines, each one once, in this order. '
          'Voice only, no music, no sound effects.')

# Where each line starts and ends in the take that is in the game (seconds; found with ffmpeg silencedetect
# and the subtitle file the API returns). A new take needs new numbers. Last value: gain in dB before a limiter
# that holds peaks at -3 dB (these two voices have a few loud peaks, and 64 kbps mp3 overshoots by about 1.5 dB).
CUTS = {
    'zh': ([(0, 4.229), (5.708, 9.634), (11.172, 15.686), (17.432, 23.068), (24.514, 29.96)], 1.5),
    'en': ([(0, 4.559), (6.260, 10.415), (12.092, 16.530), (18.269, 23.639), (24.601, 29.26)], -2.5),
}


def take(lang):
    import voice as V
    text = json.load(io.open(os.path.join(ROOT, 'locales', lang + '.json'), encoding='utf-8'))
    lines = ' '.join('"%s"' % text['story.%d' % i] for i in range(1, 6))
    vid, pitch, rate, how = VOICES[lang]
    body = {'model': 'seed-audio-1.5', 'prompt': PROMPT % ('Mandarin Chinese' if lang == 'zh' else 'English', how, lines),
            'audio_urls': ['speaker://' + vid], 'speech_rate': rate, 'pitch_rate': pitch, 'format': 'wav', 'subtitles': True}
    os.makedirs(WORK, exist_ok=True)
    return V.run(body, os.path.join(WORK, 'take_%s.wav' % lang))


MAX_PAUSE = 0.7  # a pause inside a line is shortened to this (the voices sometimes stop for over a second at a full stop)


def pauses(wav):
    out = subprocess.run(['ffmpeg', '-v', 'info', '-i', wav, '-af', 'silencedetect=n=-38dB:d=0.25', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    return [(float(a), float(b)) for a, b in re.findall(r'silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)', out)]


def cut(lang):
    spans, gain = CUTS[lang]
    wav = os.path.join(WORK, 'take_%s.wav' % lang)
    sil = pauses(wav)
    for i, (a, b) in enumerate(spans, 1):
        # keep 0.12 s before and 0.30 s after the line; cut the middle out of any long pause inside it
        segs, cur = [], max(0, a - 0.12)
        for s0, e0 in sil:
            if s0 > a + 0.05 and e0 < b - 0.05 and e0 - s0 > MAX_PAUSE:
                segs.append((cur, s0 + MAX_PAUSE / 2))
                cur = e0 - MAX_PAUSE / 2
        segs.append((cur, b + 0.30))
        dur = sum(y - x for x, y in segs)
        parts = ''.join('[0:a]atrim=%.3f:%.3f,asetpts=PTS-STARTPTS[s%d];' % (x, y, k) for k, (x, y) in enumerate(segs))
        chain = '%sconcat=n=%d:v=0:a=1,volume=%sdB,alimiter=limit=0.71:attack=5:release=60:level=disabled,afade=t=in:d=0.03,afade=t=out:st=%.3f:d=0.10[o]' % (
            ''.join('[s%d]' % k for k in range(len(segs))), len(segs), gain, dur - 0.10)
        out = os.path.join(ROOT, 'assets', 'story', 'vo_%s_%d.mp3' % (lang, i))
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-filter_complex', parts + chain, '-map', '[o]',
                               '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', out])
        print(os.path.basename(out), '%.2f s' % dur, '(%d pause shortened)' % (len(segs) - 1) if len(segs) > 1 else '')
    print('now update VOICE_SECONDS in src/ui/story.js with these lengths')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    langs = sys.argv[2:] or ['zh', 'en']
    if cmd == 'take':
        for l in langs:
            take(l)
    elif cmd == 'cut':
        for l in langs:
            cut(l)
    else:
        print(__doc__ or 'usage: narration.py take|cut [zh] [en]')
