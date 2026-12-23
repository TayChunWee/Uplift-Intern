# -*- coding: utf-8 -*-
"""检查三种语言的文字有没有缺。在项目根目录运行：python tools/check_i18n.py

查三件事：
1. locales/en.json、zh.json、ja.json 的键完全一样，顺序也一样；
2. 同一个键在三种语言里用到的占位符（{name} 这种）一样；
3. data/*.js 里每个 { en: …, zh: … } 后面都跟着 ja: …。
缺了不会让游戏出错（会退回英文），但玩家会在日文或中文界面里看到一句英文，所以加新文字后跑一遍。
"""
import glob
import io
import json
import os
import re
import sys

os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # 在哪个目录运行都行

LANGS = ['en', 'zh', 'ja']
problems = []

locales = {l: json.load(io.open('locales/%s.json' % l, encoding='utf-8')) for l in LANGS}
for l in LANGS[1:]:
    if list(locales[l]) != list(locales['en']):
        diff = sorted(set(locales[l]) ^ set(locales['en']))
        problems.append('locales/%s.json: keys differ from en.json: %s' % (l, diff[:8] or 'same keys, different order'))
placeholders = lambda s: sorted(re.findall(r'\{(\w+)\}', s))
for key, text in locales['en'].items():
    for l in LANGS[1:]:
        if key in locales[l] and placeholders(locales[l][key]) != placeholders(text):
            problems.append('locales/%s.json: placeholders differ in "%s"' % (l, key))

LIT = r"(?:'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\"|`(?:[^`\\]|\\.)*`)"
pair = re.compile(r"\ben:\s*" + LIT + r"\s*,\s*zh:\s*" + LIT + r"(\s*,\s*ja:\s*" + LIT + r")?", re.S)
total = 0
for path in sorted(glob.glob('data/*.js')):
    text = io.open(path, encoding='utf-8').read()
    for m in pair.finditer(text):
        total += 1
        if not m.group(1):
            line = text.count('\n', 0, m.start()) + 1
            problems.append('%s:%d: no ja next to en / zh' % (path.replace('\\', '/'), line))

if problems:
    print('\n'.join(problems))
    sys.exit(1)
print('ok: %d interface strings x %d languages, %d content texts with all three' % (len(locales['en']), len(LANGS), total))
