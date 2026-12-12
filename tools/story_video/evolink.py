# EvoLink helper: upload a local image, create a Seedance video task, poll, download.
# The API key is read from the user's environment (HKCU\Environment) and never printed.
import base64, json, os, sys, time, urllib.request, urllib.error, winreg

API = 'https://api.evolink.ai'
FILES = 'https://files-api.evolink.ai'


def _key():
    k = os.environ.get('EVOLINK_API_KEY')
    if k:
        return k
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as h:
        return winreg.QueryValueEx(h, 'EVOLINK_API_KEY')[0]


def _req(method, url, body=None, timeout=120):
    data = json.dumps(body).encode('utf-8') if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header('Authorization', 'Bearer ' + _key())
    r.add_header('User-Agent', 'python-client')
    if data is not None:
        r.add_header('Content-Type', 'application/json')
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            return json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as e:
        return {'http_error': e.code, 'body': e.read().decode('utf-8', 'replace')[:2000]}


def upload(path):
    mime = 'image/png' if path.lower().endswith('.png') else 'image/jpeg'
    b64 = base64.b64encode(open(path, 'rb').read()).decode('ascii')
    r = _req('POST', FILES + '/api/v1/files/upload/base64', {'base64_data': 'data:%s;base64,%s' % (mime, b64)})
    if not r.get('data'):
        raise RuntimeError('upload failed: ' + json.dumps(r)[:600])
    return r['data']['file_url']


def create(body):
    return _req('POST', API + '/v1/videos/generations', body)


def task(tid):
    return _req('GET', API + '/v1/tasks/' + tid)


def wait(tid, every=10, limit=540, log=None):
    t0 = time.time()
    while True:
        r = task(tid)
        st = r.get('status')
        if log:
            log('%4ds %s %s' % (time.time() - t0, st, r.get('progress')))
        if st in ('completed', 'failed') or 'http_error' in r:
            return r
        if time.time() - t0 > limit:
            r['timed_out'] = True
            return r
        time.sleep(every)


def download(url, path):
    r = urllib.request.Request(url, headers={'User-Agent': 'python-client'})
    with urllib.request.urlopen(r, timeout=300) as resp, open(path, 'wb') as f:
        f.write(resp.read())
    return os.path.getsize(path)


def A(s):
    return str(s).encode('ascii', 'backslashreplace').decode()


if __name__ == '__main__':
    # usage: evolink.py <job.json> <out.mp4>
    job = json.load(open(sys.argv[1], encoding='utf-8'))
    out = sys.argv[2]
    body = job['body']
    if job.get('images'):
        body['image_urls'] = [upload(p) for p in job['images']]
        print('uploaded', len(body['image_urls']), 'image(s)', flush=True)
    r = create(body)
    print('create:', A(json.dumps({k: r.get(k) for k in ('id', 'status', 'model', 'task_info', 'usage', 'http_error', 'body', 'error')})), flush=True)
    if not r.get('id'):
        sys.exit(1)
    res = wait(r['id'], log=lambda s: print(s, flush=True))
    keep = {k: res.get(k) for k in ('id', 'status', 'results', 'usage', 'duration', 'error', 'timed_out')}
    json.dump(keep, open(out + '.json', 'w', encoding='utf-8'), indent=1)
    print('done:', A(json.dumps(keep)), flush=True)
    if res.get('status') == 'completed' and res.get('results'):
        print('saved bytes:', download(res['results'][0], out), flush=True)
