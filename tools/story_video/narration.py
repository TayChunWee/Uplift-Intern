# -*- coding: utf-8 -*-
# Opening-story narration (GDD 11.14): one take per language with Seed Audio 1.5 (through EvoLink),
# then cut into five files assets/story/vo_<lang>_<n>.mp3.
#
#   python narration.py take zh en      # costs credits: about 4-5 per language (52-64 s at 0.08 credits/s)
#   python narration.py cut             # needs ffmpeg; uses the CUTS table below
#
# Run with SSL_CERT_FILE pointing at Git's CA bundle (see CLAUDE.md). The key is read by evolink.py.
# The author asked for "a lower male voice" (2026-12-13), listened to six samples and picked these two voices
# ("alt2" in voice-samples/). The first version in the game used zh_male_cixingjieshuonan_uranus_bigtts and
# ICL_uranus_en_male_michael_tob with pitch_rate -4; the author replaced both.
# Nobody at the keyboard of this script can hear: only pitch and length were measured. The author has to listen.
import io, json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
WORK = os.path.join(HERE, 'narration_work')  # raw takes, not committed
sys.path.insert(0, HERE)

# voice id, pitch_rate (semitones), speech_rate: the same settings as the samples the author picked
VOICES = {'zh': ('ICL_uranus_zh_male_chunhoudiyin_tob', 0, -10), 'en': ('ICL_uranus_en_male_alastor_tob', -2, -10)}
PROMPT = ('Use the voice of clip 1. A calm, low-pitched, unhurried male documentary narrator reads the following five lines '
          'in %s, slowly and deadpan, in the same voice and at the same level throughout, with a clear pause of about one '
          'and a half seconds between lines: %s Speak only the quoted lines, each one once, in this order. '
          'Voice only, no music, no sound effects.')

# Where each line starts and ends in the take that is in the game (seconds; found with ffmpeg silencedetect
# and the subtitle file the API returns). A new take needs new numbers. Last value: gain in dB before a limiter
# that holds peaks at -3 dB (these two voices have a few loud peaks, and 64 kbps mp3 overshoots by about 1.5 dB).
CUTS = {
    'zh': ([(0, 4.080), (6.308, 12.534), (14.434, 27.530), (29.276, 41.935), (43.669, 51.00)], 1.5),
    'en': ([(0, 7.063), (9.074, 17.578), (19.431, 34.542), (36.252, 52.153), (53.655, 63.52)], -0.5),
}


def take(lang):
    import voice as V
    text = json.load(io.open(os.path.join(ROOT, 'locales', lang + '.json'), encoding='utf-8'))
    lines = ' '.join('"%s"' % text['story.%d' % i] for i in range(1, 6))
    vid, pitch, rate = VOICES[lang]
    body = {'model': 'seed-audio-1.5', 'prompt': PROMPT % ('Mandarin Chinese' if lang == 'zh' else 'English', lines),
            'audio_urls': ['speaker://' + vid], 'speech_rate': rate, 'pitch_rate': pitch, 'format': 'wav', 'subtitles': True}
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
                               '-af', 'volume=%sdB,alimiter=limit=0.71:attack=5:release=60:level=disabled,afade=t=in:d=0.03,afade=t=out:st=%.3f:d=0.10' % (gain, dur - 0.10),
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
