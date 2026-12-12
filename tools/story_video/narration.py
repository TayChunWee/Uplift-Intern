# -*- coding: utf-8 -*-
# Opening-story narration (GDD 11.14): one take per language with Seed Audio 1.5 (through EvoLink),
# then cut into five files assets/story/vo_<lang>_<n>.mp3.
#
#   python narration.py take zh en      # costs credits: about 4 per language (51-54 s at 0.08 credits/s)
#   python narration.py cut             # needs ffmpeg; uses the CUTS table below
#
# Run with SSL_CERT_FILE pointing at Git's CA bundle (see CLAUDE.md). The key is read by evolink.py.
# The author asked for "a lower male voice" (2026-12-13). Nobody at the keyboard of this script can hear:
# pitch was only measured (median about 100 Hz zh, 110 Hz en). The author has to listen and decide.
import io, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
WORK = os.path.join(HERE, 'narration_work')  # raw takes, not committed
sys.path.insert(0, HERE)

VOICES = {'zh': 'zh_male_cixingjieshuonan_uranus_bigtts', 'en': 'ICL_uranus_en_male_michael_tob'}
PROMPT = ('Use the voice of clip 1. A calm male documentary narrator with a deep, low, resonant bass voice reads the following '
          'five lines in %s, in a dry, deadpan, quiet tone, keeping the pitch low and level, at an unhurried natural pace, '
          'with a clear pause of about one and a half seconds between lines: %s Speak only the quoted lines, each one once, '
          'in this order. Voice only, no music, no sound effects.')

# Where each line starts and ends in the take that is in the game (seconds; found with ffmpeg silencedetect
# and the subtitle file the API returns). A new take needs new numbers. Third value: gain in dB.
CUTS = {
    'zh': ([(0, 4.151), (5.845, 11.674), (13.729, 25.479), (27.118, 39.861), (41.158, 48.20)], -2.2),
    'en': ([(0, 5.994), (7.406, 14.325), (15.889, 29.137), (30.549, 43.094), (44.153, 51.90)], -2.8),
}


def take(lang):
    import voice as V
    text = json.load(io.open(os.path.join(ROOT, 'locales', lang + '.json'), encoding='utf-8'))
    lines = ' '.join('"%s"' % text['story.%d' % i] for i in range(1, 6))
    body = {'model': 'seed-audio-1.5', 'prompt': PROMPT % ('Mandarin Chinese' if lang == 'zh' else 'English', lines),
            'audio_urls': ['speaker://' + VOICES[lang]], 'speech_rate': 0, 'pitch_rate': -4, 'format': 'wav', 'subtitles': True}
    os.makedirs(WORK, exist_ok=True)
    return V.run(body, os.path.join(WORK, 'take_%s.wav' % lang))


def cut(lang):
    spans, gain = CUTS[lang]
    for i, (a, b) in enumerate(spans, 1):
        start = max(0, a - 0.12)
        dur = b + 0.30 - start
        out = os.path.join(ROOT, 'assets', 'story', 'vo_%s_%d.mp3' % (lang, i))
        subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-ss', '%.3f' % start, '-t', '%.3f' % dur,
                               '-i', os.path.join(WORK, 'take_%s.wav' % lang),
                               '-af', 'volume=%sdB,afade=t=in:d=0.03,afade=t=out:st=%.3f:d=0.10' % (gain, dur - 0.10),
                               '-ac', '1', '-ar', '44100', '-c:a', 'libmp3lame', '-b:a', '64k', out])
        print(os.path.basename(out), '%.2f s' % dur)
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
