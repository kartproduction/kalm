#!/usr/bin/env python3
"""Make the app work without internet inside the Android and Windows apps.

The page loads Tailwind (the styling engine) and the fonts from the internet.
This script, run during the build, downloads them into the app folder and points
index.html at the local copies.

Usage:  python3 scripts/localize.py www
Safe by design: if any download fails, that part is left exactly as it was
(the app then still works with internet, like the website).
"""
import hashlib, os, re, sys, urllib.request

TAILWIND = 'https://cdn.tailwindcss.com/3.4.17'
UA = ('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/124.0 Safari/537.36')   # makes Google send woff2 files
KEEP = {'latin', 'latin-ext', 'devanagari'}               # the scripts Kalm uses


def get(url):
    req = urllib.request.Request(url, headers={'User-Agent': UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def localize(folder, fetch=get, tailwind=TAILWIND):
    path = os.path.join(folder, 'index.html')
    html = open(path, encoding='utf-8').read()
    done = []

    # 1. Tailwind
    tag = re.search(r'<script[^>]*src="https://cdn\.tailwindcss\.com[^"]*"[^>]*></script>', html)
    if tag:
        try:
            js = fetch(tailwind)
            if len(js) < 10000:
                raise ValueError('tailwind download looks too small')
            open(os.path.join(folder, 'tailwind.js'), 'wb').write(js)
            html = html.replace(tag.group(0), '<script src="tailwind.js"></script>')
            done.append('tailwind')
        except Exception as e:
            print('WARNING tailwind left online:', e)

    # 2. Google Fonts
    link = re.search(r'<link[^>]*href="(https://fonts\.googleapis\.com/css2[^"]*)"[^>]*>', html)
    if link:
        try:
            css = fetch(link.group(1)).decode('utf-8')
            blocks = re.findall(r'(/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{.*?\})', css, re.S)
            if not blocks:
                raise ValueError('no @font-face blocks found')
            os.makedirs(os.path.join(folder, 'fonts'), exist_ok=True)
            out, n = [], 0
            for block, subset in blocks:
                if subset not in KEEP:
                    continue
                m = re.search(r'url\((https://[^)]+)\)', block)
                if not m:
                    continue
                data = fetch(m.group(1))
                name = hashlib.sha1(m.group(1).encode()).hexdigest()[:12] + '.woff2'
                open(os.path.join(folder, 'fonts', name), 'wb').write(data)
                out.append(block.replace(m.group(1), 'fonts/' + name))
                n += 1
            if not n:
                raise ValueError('no font files kept')
            open(os.path.join(folder, 'fonts.css'), 'w', encoding='utf-8').write('\n'.join(out))
            html = html.replace(link.group(0), '<link href="fonts.css" rel="stylesheet">')
            html = re.sub(r'\s*<link rel="preconnect" href="https://fonts\.(googleapis|gstatic)\.com"[^>]*>', '', html)
            done.append('fonts (%d files)' % n)
        except Exception as e:
            print('WARNING fonts left online:', e)

    open(path, 'w', encoding='utf-8').write(html)
    print('localized:', ', '.join(done) if done else 'nothing')
    return done


if __name__ == '__main__':
    try:
        localize(sys.argv[1] if len(sys.argv) > 1 else 'www')
    except Exception as e:           # never break the build
        print('WARNING localize skipped:', e)
