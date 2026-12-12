# Opening-story narration through EvoLink's audio endpoint (GDD 11.14).
# usage: python voice.py <job.json> <out.mp3>      job = {"body": {...request body...}}
# The API key is read by evolink.py from the user's environment and never printed.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import evolink as E


def create(body):
    return E._req('POST', E.API + '/v1/audios/generations', body)


def run(body, out, log=print):
    r = create(body)
    log('create: ' + E.A(json.dumps({k: r.get(k) for k in ('id', 'status', 'model', 'usage', 'http_error', 'body', 'error')})))
    if not r.get('id'):
        return None
    res = E.wait(r['id'], every=4, limit=300)
    keep = {k: res.get(k) for k in ('id', 'status', 'results', 'result_data', 'usage', 'error', 'timed_out')}
    json.dump(keep, open(out + '.json', 'w', encoding='utf-8'), indent=1)
    url = None
    if res.get('status') == 'completed':
        if res.get('results'):
            url = res['results'][0]
        elif res.get('result_data'):
            url = (res['result_data'][0] or {}).get('audio_url')
    if not url:
        log('failed: ' + E.A(json.dumps(keep))[:800])
        return None
    n = E.download(url, out)
    log('saved %d bytes -> %s' % (n, os.path.basename(out)))
    return out


if __name__ == '__main__':
    job = json.load(open(sys.argv[1], encoding='utf-8'))
    sys.exit(0 if run(job['body'], sys.argv[2]) else 1)
