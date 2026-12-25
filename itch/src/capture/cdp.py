# Minimal Chrome DevTools Protocol client (stdlib only).
import base64, json, os, socket, struct, urllib.request, time

PORT = int(os.environ.get('CDP_PORT', '9333'))
WEB = 'http://127.0.0.1:' + os.environ.get('WEB_PORT', '8123')


class CDP:
    def __init__(self, port=PORT, match=WEB):
        tabs = json.load(urllib.request.urlopen('http://127.0.0.1:%d/json' % port))
        pages = [t for t in tabs if t.get('type') == 'page']
        page = next((t for t in pages if match in t.get('url', '')), pages[0])
        ws = page['webSocketDebuggerUrl']
        path = ws.split('%d' % port, 1)[1]
        self.s = socket.create_connection(('127.0.0.1', port))
        key = base64.b64encode(os.urandom(16)).decode()
        req = ('GET %s HTTP/1.1\r\nHost: 127.0.0.1:%d\r\nUpgrade: websocket\r\n'
               'Connection: Upgrade\r\nSec-WebSocket-Key: %s\r\nSec-WebSocket-Version: 13\r\n\r\n') % (path, port, key)
        self.s.sendall(req.encode())
        buf = b''
        while b'\r\n\r\n' not in buf:
            buf += self.s.recv(4096)
        head, self.buf = buf.split(b'\r\n\r\n', 1)
        assert b' 101 ' in head.split(b'\r\n')[0], head
        self.id = 0
        self.events = []
        self.cast = []  # screencast frames: (seconds, base64 jpeg)
        self.s.settimeout(30)
        # The developer's Windows has animations off; without this the captures show the 'reduced motion' look.
        self.call('Emulation.setEmulatedMedia', features=[{'name': 'prefers-reduced-motion', 'value': 'no-preference'}])

    def _read(self, n):
        while len(self.buf) < n:
            chunk = self.s.recv(1 << 16)
            if not chunk:
                raise IOError('closed')
            self.buf += chunk
        out, self.buf = self.buf[:n], self.buf[n:]
        return out

    def _send(self, text):
        data = text.encode('utf-8')
        mask = os.urandom(4)
        n = len(data)
        if n < 126:
            head = struct.pack('!BB', 0x81, 0x80 | n)
        elif n < 65536:
            head = struct.pack('!BBH', 0x81, 0x80 | 126, n)
        else:
            head = struct.pack('!BBQ', 0x81, 0x80 | 127, n)
        if n > 4096:
            mask = bytes(4); masked = data
        else:
            masked = bytes(b ^ mask[i & 3] for i, b in enumerate(data))
        self.s.sendall(head + mask + masked)

    def _recv(self):
        msg = b''
        while True:
            b0, b1 = self._read(2)
            op = b0 & 0x0F
            n = b1 & 0x7F
            if n == 126:
                n = struct.unpack('!H', self._read(2))[0]
            elif n == 127:
                n = struct.unpack('!Q', self._read(8))[0]
            data = self._read(n)
            if op == 9:  # ping
                continue
            if op == 8:
                raise IOError('ws closed')
            msg += data
            if b0 & 0x80:
                return msg.decode('utf-8')

    def call(self, method, **params):
        self.id += 1
        mid = self.id
        self._send(json.dumps({'id': mid, 'method': method, 'params': params}))
        while True:
            m = json.loads(self._recv())
            if m.get('id') == mid:
                if 'error' in m:
                    raise RuntimeError(m['error'])
                return m['result']
            if m.get('method') == 'Page.screencastFrame':
                self.cast.append((m['params']['metadata']['timestamp'], m['params']['data']))
                self.id += 1
                self._send(json.dumps({'id': self.id, 'method': 'Page.screencastFrameAck', 'params': {'sessionId': m['params']['sessionId']}}))
            elif 'method' in m:
                self.events.append(m['method'])

    def wait_event(self, name):
        while name not in self.events:
            m = json.loads(self._recv())
            if 'method' in m:
                self.events.append(m['method'])
        self.events.remove(name)

    def pump(self, seconds):
        """Let the page run in real time while collecting screencast frames."""
        end = time.time() + seconds
        while time.time() < end:
            self.call('Runtime.evaluate', expression='1')
            time.sleep(0.01)

    def vt_pause(self):
        self.call('Emulation.setVirtualTimePolicy', policy='pause')

    def vt_step(self, ms):
        self.call('Emulation.setVirtualTimePolicy', policy='advance', budget=ms)
        self.wait_event('Emulation.virtualTimeBudgetExpired')

    def vt_off(self):
        self.call('Emulation.setVirtualTimePolicy', policy='advance', budget=0)

    def ev(self, js):
        r = self.call('Runtime.evaluate', expression=js, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r:
            raise RuntimeError(json.dumps(r['exceptionDetails'])[:1500])
        return r['result'].get('value')

    def size(self, w, h, scale=1):
        self.call('Emulation.setDeviceMetricsOverride', width=w, height=h, deviceScaleFactor=scale, mobile=False)

    def grab(self, clip, scale=1):
        r = self.call('Page.captureScreenshot', format='png', clip=dict(x=clip[0], y=clip[1], width=clip[2], height=clip[3], scale=scale))
        return r['data']

    def shot(self, path, clip=None):
        params = {'format': 'png'}
        if clip:
            params['clip'] = dict(x=clip[0], y=clip[1], width=clip[2], height=clip[3], scale=1)
        r = self.call('Page.captureScreenshot', **params)
        with open(path, 'wb') as f:
            f.write(base64.b64decode(r['data']))
        return os.path.getsize(path)

    def mouse(self, kind, x, y, button='none', buttons=0, clicks=0):
        self.call('Input.dispatchMouseEvent', type=kind, x=x, y=y, button=button, buttons=buttons, clickCount=clicks)

    def wheel(self, x, y, dy):
        self.call('Input.dispatchMouseEvent', type='mouseWheel', x=x, y=y, deltaX=0, deltaY=dy)

    def nav(self, url, wait=2.0):
        self.call('Page.navigate', url=url)
        time.sleep(wait)
