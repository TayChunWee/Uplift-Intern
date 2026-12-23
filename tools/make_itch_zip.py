"""把游戏打成 itch.io 能直接上传的压缩包（网页游戏）。

用法（在项目根目录）：
    python tools/make_itch_zip.py

生成 `itch/uplift-intern-web.zip`。压缩包里只有游戏本体：
`index.html`（在最外层，itch 要求）、`style.css`、`src/`、`data/`、`locales/`、`assets/`（开场故事的视频）。
文档、工具和 itch 页面素材都不放进去。
"""
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "itch", "uplift-intern-web.zip")
FILES = ["index.html", "style.css"]
DIRS = ["src", "data", "locales", "assets"]
KEEP = {".html", ".css", ".js", ".json", ".mp4", ".jpg", ".mp3"}


def collect():
    paths = list(FILES)
    for d in DIRS:
        for base, _dirs, names in os.walk(os.path.join(ROOT, d)):
            for n in sorted(names):
                if os.path.splitext(n)[1] not in KEEP:
                    # 以后加了新类型的素材，这里会提醒，免得包里悄悄少文件
                    print("skipped (unknown type):", os.path.relpath(os.path.join(base, n), ROOT))
                else:
                    full = os.path.join(base, n)
                    paths.append(os.path.relpath(full, ROOT).replace(os.sep, "/"))
    return sorted(paths)


def main():
    paths = collect()
    missing = [p for p in paths if not os.path.isfile(os.path.join(ROOT, p))]
    if missing or "index.html" not in paths:
        print("missing:", missing or "index.html")
        return 1
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    total = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for p in paths:
            z.write(os.path.join(ROOT, p), p)
            total += os.path.getsize(os.path.join(ROOT, p))
    print("files: %d, unpacked: %.0f KB, zip: %.0f KB" % (len(paths), total / 1024, os.path.getsize(OUT) / 1024))
    print("wrote itch/uplift-intern-web.zip")
    return 0


if __name__ == "__main__":
    sys.exit(main())
