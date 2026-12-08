#!/usr/bin/env python3
"""Copies the photos from the current WordPress site into images/wp/, resized for the web.
Runs in GitHub Actions (see .github/workflows/fetch-photos.yml)."""
import json, os, re, subprocess, urllib.request
BASE = 'https://fruitandpassionsweet.com'
OUT = 'images/wp'
os.makedirs(OUT, exist_ok=True)
UA = {'User-Agent': 'Mozilla/5.0 (FruitAndPassion site migration)'}

def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read()

urls = []
try:
    page = 1
    while page < 20:
        items = json.loads(get(f'{BASE}/wp-json/wp/v2/media?per_page=100&page={page}&media_type=image'))
        if not items:
            break
        urls += [(i['source_url'], (i.get('alt_text') or ''), i['id']) for i in items]
        if len(items) < 100:
            break
        page += 1
except Exception as e:
    print('REST API not available:', e)
if not urls:
    # Fallback: read image URLs straight from the public pages
    for p in ['/', '/products/', '/about/', '/menu/cakes/', '/menu/desserts/', '/menu/surprise-breakfasts/']:
        try:
            page_html = get(BASE + p).decode('utf-8', 'ignore')
        except Exception as e:
            print('skip', p, e); continue
        for u in re.findall(r'https://fruitandpassionsweet\.com/wp-content/uploads/[^"\'\s)]+\.(?:jpe?g|png|webp)', page_html):
            u = re.sub(r'-\d+x\d+(\.\w+)$', r'\1', u)
            if u not in [x[0] for x in urls]:
                urls.append((u, '', len(urls)))
manifest = []
for n, (u, alt, mid) in enumerate(urls):
    name = f'{n:03d}-' + re.sub(r'[^a-z0-9]+', '-', os.path.splitext(os.path.basename(u))[0].lower()).strip('-')[:40] + '.jpg'
    dst = os.path.join(OUT, name)
    try:
        raw = get(u)
        open('tmp_src', 'wb').write(raw)
        subprocess.run(['convert', 'tmp_src[0]', '-auto-orient', '-background', 'white', '-flatten', '-resize', '1400x1400>', '-strip', '-quality', '82', dst], check=True)
        manifest.append({'file': dst, 'source': u, 'alt': alt})
        print('ok', dst)
    except Exception as e:
        print('fail', u, e)
if os.path.exists('tmp_src'):
    os.remove('tmp_src')
json.dump(manifest, open(os.path.join(OUT, 'manifest.json'), 'w'), indent=1)
print(len(manifest), 'photos saved')
