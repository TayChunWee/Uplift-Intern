"""本地预览服务器：和 `python -m http.server` 一样，但禁用浏览器缓存，
这样改完代码刷新页面就能看到最新版本。

用法（在项目根目录）：
    python tools/serve.py [端口，默认 8123] [--open] [--debug]

    --open   启动后自动用默认浏览器打开游戏（play.bat 用这个）
    --debug  打开的地址带 ?debug=1

如果端口上已经有服务器在跑，就不再重复启动，只打开浏览器然后退出。
设置环境变量 UPLIFT_NO_BROWSER=1 可以禁止打开浏览器（自动测试用）。
"""
import os
import socket
import sys
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HOST = "127.0.0.1"


class NoCacheHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".json": "application/json",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        super().end_headers()

    def do_GET(self):
        # 忽略 If-Modified-Since，永远返回完整内容
        if "If-Modified-Since" in self.headers:
            del self.headers["If-Modified-Since"]
        super().do_GET()


class Server(ThreadingHTTPServer):
    # 页面一打开就同时要几十个文件；标准库默认只让 5 个排队，电脑一忙就被拒绝，页面整个空白
    request_queue_size = 128


def already_running(port):
    """端口上是否已经有服务在监听。
    Windows 上重复绑定同一个端口不会报错，所以不能靠绑定失败来判断，要先连一下试试。"""
    try:
        with socket.create_connection((HOST, port), timeout=0.5):
            return True
    except OSError:
        return False


def open_browser(url):
    if os.environ.get("UPLIFT_NO_BROWSER") == "1":
        print(f"(browser not opened) {url}")
        return
    webbrowser.open(url)


def main():
    args = sys.argv[1:]
    want_open = "--open" in args
    debug = "--debug" in args
    ports = [a for a in args if a.isdigit()]
    port = int(ports[0]) if ports else 8123
    # 直接用 127.0.0.1：Windows 上访问 localhost 会先试 IPv6，每个请求都要多等一下
    url = f"http://{HOST}:{port}/" + ("?debug=1" if debug else "")

    if already_running(port):
        print(f"Uplift Intern is already running: {url}")
        if want_open:
            open_browser(url)
        return 0

    handler = partial(NoCacheHandler, directory=ROOT)
    with Server((HOST, port), handler) as httpd:
        print(f"Uplift Intern: {url}")
        print("Keep this window open while you play. Close it to stop the game server.")
        if want_open:
            # 等服务器开始接受连接后再开浏览器
            threading.Timer(0.4, open_browser, args=(url,)).start()
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


if __name__ == "__main__":
    sys.exit(main())
