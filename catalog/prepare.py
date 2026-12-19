"""前湖实景资料库。默认离线校验，--fetch 仅补齐缺失的校方图片。"""
import argparse
import hashlib
import json
import re
import sys
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

here = Path(__file__).resolve().parent
cache = here.parent / '.ci-shots/catalog160/photos'
data = json.loads((here / 'index.json').read_text(encoding='utf8'))
hosts = {'news.ncu.edu.cn', 'www.ncu.edu.cn', 'iec.ncu.edu.cn', 'english.ncu.edu.cn'}


def check_url(url):
    u = urlsplit(url)
    if u.scheme != 'https' or u.netloc not in hosts:
        raise ValueError('校方域名以外的地址')


class Redirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        check_url(newurl)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def verify(photo, fetch):
    check_url(photo['url'])
    if not re.fullmatch(r'\d+-\d+\.(?:jpe?g|png|webp)', photo['file'], re.I):
        raise ValueError('异常文件名')
    dest = cache / photo['file']
    if not dest.exists() and fetch:
        cache.mkdir(parents=True, exist_ok=True)
        with urllib.request.build_opener(Redirect).open(photo['url'], timeout=25) as res:
            content = res.read(20_000_001)
        if hashlib.sha256(content).hexdigest() != photo['sha256']:
            raise ValueError('源文件已变更')
        with dest.open('xb') as out:
            out.write(content)
    if not dest.is_file():
        return False
    if hashlib.sha256(dest.read_bytes()).hexdigest() != photo['sha256']:
        raise ValueError('缓存不一致，已保留本地文件')
    return True


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--fetch', action='store_true')
    ap.add_argument('--id', help='仅检查一张，例如 P33-04')
    ap.add_argument('--video', type=Path, help='校验本地原片')
    args = ap.parse_args()
    photos = [p for p in data['photos'] if not args.id or p['id'] == args.id]
    if not photos:
        ap.error('找不到该图片编号')
    if args.video and hashlib.sha256(args.video.read_bytes()).hexdigest() != data['video']['sha256']:
        sys.exit('原片校验失败')
    ok = missing = 0
    for p in photos:
        try:
            if verify(p, args.fetch):
                ok += 1
            else:
                missing += 1
        except (OSError, ValueError) as exc:
            print(p['id'], exc)
    print(f'一致 {ok}，缺失 {missing}，异常 {len(photos)-ok-missing}')
    sys.exit(int(ok != len(photos)))


if __name__ == '__main__':
    main()
