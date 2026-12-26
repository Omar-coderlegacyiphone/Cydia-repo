#!/usr/bin/env python3
# Makes releases.html: every Thr0wback .deb, newest first. build.sh runs it, so it happens at each push:
# a new Thr0wback .deb in debs/ is copied to releases/ (which Cydia's index doesn't look in) and gets its line.
# releases/notes.json keeps each version's date and text. A new version's text is its "What's new" in thr0wback.html.
import datetime, glob, html, json, os, re, shutil

os.chdir(os.path.dirname(os.path.abspath(__file__)))
key = lambda v: [int(n) for n in re.findall(r'\d+', v)]
ver = lambda f: re.match(r'com\.throwback\.app_([\d.]+)_', os.path.basename(f)).group(1)
news = {v: html.unescape(re.sub(r'<[^>]+>', '', t)).strip()
        for v, t in re.findall(r'<dt>([\d.]+)</dt><dd>(.*?)</dd>', open('thr0wback.html', encoding='utf-8').read(), re.S)}

for f in glob.glob('debs/com.throwback.app_*.deb'):
    if not os.path.exists('releases/' + os.path.basename(f)):
        shutil.copy(f, 'releases/')
notes = json.load(open('releases/notes.json', encoding='utf-8'))
debs = {ver(f): f for f in glob.glob('releases/com.throwback.app_*.deb')}
for v in debs:
    n = notes.setdefault(v, {'date': datetime.date.today().isoformat(), 'note': ''})
    n['note'] = news.get(v) or n['note']
json.dump(notes, open('releases/notes.json', 'w', encoding='utf-8'), indent=1, ensure_ascii=False)

def size(f):
    n = os.path.getsize(f)
    return '%.1f MB' % (n / 1e6) if n >= 1e6 else '%d KB' % max(1, round(n / 1e3))
def date(d):
    d = datetime.date.fromisoformat(d)
    return '%s %d, %d' % (d.strftime('%B'), d.day, d.year)
order = sorted(debs, key=key, reverse=True)
rows = ''.join('      <dt id="v%s">%s</dt><dd>%s<br><small>%s</small> <a href="%s">Download .deb</a> <small>%s</small></dd>\n'
               % (v, v, html.escape(notes[v]['note'], False), date(notes[v]['date']), debs[v], size(debs[v])) for v in order)
tools = ''.join('      <li><a href="%s">%s</a> <small>%s</small></li>\n' % (f, html.escape(os.path.basename(f).replace('_iphoneos-arm.deb', '').replace('_', ' ')), size(f))
                for f in sorted(glob.glob('releases/tools/*.deb'), key=lambda f: (os.path.basename(f).split('_')[0], key(os.path.basename(f).split('_')[1])), reverse=True))
open('releases.html', 'w', encoding='utf-8').write('''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Thr0wback releases</title>
<meta name="description" content="Every version of Thr0wback, to download.">
<link rel="icon" href="site/i-thr0wback.png">
<link rel="apple-touch-icon-precomposed" href="site/i-thr0wback.png">
<!-- releases.py makes this page: change it there. No script, so it works in iOS 4's Safari. -->
<link rel="stylesheet" href="site/style.css">
</head>
<body>
<div id="nav">
  <div class="wrap">
    <a class="brand" href="index.html">Omar's Repo</a>
    <a class="navlink first" href="thr0wback.html">Thr0wback</a>
  </div>
</div>

<div id="new">
  <div class="wrap">
    <h2>Thr0wback releases.</h2>
    <p>Every version, newest first. Most people should get the newest one in Cydia: <a href="index.html#add">add Omar's Repo</a>. Older versions have problems that were fixed later, so they are only here to look back.</p>
    <dl class="news" style="word-wrap:break-word">
%s    </dl>
    <h2>Old tools.</h2>
    <p>Before 2.0, the parts that decrypt and start iOS 3 were their own packages. Now they are all in Thr0wback.</p>
    <ul class="plain" style="word-wrap:break-word">
%s    </ul>
  </div>
</div>

<div class="foot">
  <div class="wrap small">
    <p>Not affiliated with Apple. iPhone and iOS are trademarks of their owners. <a href="https://github.com/Omar-coderlegacyiphone/thr0wback">Thr0wback on GitHub</a></p>
  </div>
</div>
</body>
</html>
''' % (rows, tools))
print('releases.html: %d versions, newest %s' % (len(order), order[0]))
