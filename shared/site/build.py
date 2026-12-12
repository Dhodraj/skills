"""Build the GitHub Pages site: index.html and one page per skill in skill/.

Run from anywhere: python3 shared/site/build.py
Page text comes from skills.json beside this file; the skill list comes from the repo.
"""
import glob, html, json, os, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
DATA = json.load(open(os.path.join(os.path.dirname(__file__), 'skills.json')))
E = html.escape
GROUPS = DATA['groups']            # [{name, line, skills: [...]}] in page order
SK = DATA['skills']                 # name -> page copy
RULES = DATA['rules']               # [{rule, without, skills}]
DEMOS = DATA['demos']               # name -> [{label, href}]

on_disk = sorted(p.split('/')[-2] for p in glob.glob(os.path.join(ROOT, '*', '*', 'SKILL.md')))
listed = sorted(n for g in GROUPS for n in g['skills'])
if on_disk != listed or listed != sorted(SK):
    sys.exit(f'skill list out of step: disk={on_disk} groups={listed} copy={sorted(SK)}')
GROUP_OF = {n: g['name'] for g in GROUPS for n in g['skills']}
ORDER = [n for g in GROUPS for n in g['skills']]
BASE = 'https://dhodraj.github.io/skills/'

CSS = '''<style>:root{--g:#0A0B0D;--s:#0F1114;--r:#16191F;--l:#23262D;--t:#EDEEF0;--t2:#B4B9C1;--t3:#8E949E;--a:#5FB3AA}
*{box-sizing:border-box;margin:0}body{background:var(--g);color:var(--t);font:400 17px/1.6 Geist,system-ui,sans-serif;
background-image:radial-gradient(60% 320px at 50% -120px,rgba(37,99,235,.22),transparent);background-repeat:no-repeat}a{color:inherit}
.wrap{max-width:1180px;margin:0 auto;padding:0 28px}@media(max-width:560px){.wrap{padding:0 20px}}
nav.top{display:flex;justify-content:space-between;align-items:center;padding:22px 0;font:500 14px "Geist Mono",monospace;color:var(--t3)}
nav.top a{text-decoration:none}nav.top a:hover{color:var(--t)}nav.top b{color:var(--t)}
.kick{font:500 13px "Geist Mono",monospace;letter-spacing:.12em;text-transform:uppercase;color:var(--a)}
h1{font-size:clamp(38px,6vw,74px);line-height:1.02;letter-spacing:-.035em;font-weight:700;margin:16px 0 20px}
h2{font-size:clamp(26px,3.2vw,38px);letter-spacing:-.025em;line-height:1.1;margin:8px 0 12px}
.lede{max-width:700px;color:var(--t2);font-size:19px}
.cmd{display:flex;align-items:center;gap:12px;background:var(--s);border:1px solid var(--l);border-radius:12px;padding:12px 14px;font:400 15px "Geist Mono",monospace;color:var(--t)}
.cmd span{color:var(--t3)}.cmd code{flex:1;min-width:0;overflow-x:auto;white-space:nowrap;font:inherit}
.cmd button{background:var(--r);color:var(--t2);border:1px solid var(--l);border-radius:8px;padding:6px 10px;font:500 13px Geist,sans-serif;cursor:pointer}
.cmd button:hover,.cmd button:focus-visible{color:var(--t);border-color:var(--a)}
.muted{color:var(--t3)}footer.wrap{margin-top:110px;border-top:1px solid var(--l);padding-top:28px;padding-bottom:40px;color:var(--t3);font-size:14px}
a:focus-visible,button:focus-visible{outline:2px solid var(--a);outline-offset:2px}
.hero{padding:80px 0 30px;text-align:center}.hero .lede{margin:0 auto}.hero .cmd{max-width:520px;margin:28px auto 0;text-align:left}
.hero p.muted{font-size:14px;margin-top:10px}
.stage{display:grid;grid-template-columns:240px 1fr;gap:40px;padding:34px 0;border-top:1px solid var(--l)}
.stage .k{position:sticky;top:20px;align-self:start}.stage .k em{font:500 13px "Geist Mono",monospace;color:var(--t3);font-style:normal}
.stage .k h3{font-size:30px;letter-spacing:-.03em;line-height:1.1;margin:4px 0}.stage .k p{color:var(--t3);font-size:15px}
.list a{display:grid;grid-template-columns:260px 1fr 20px;gap:20px;align-items:baseline;text-decoration:none;padding:14px 0;border-bottom:1px dashed var(--l)}
.list a:last-child{border-bottom:0}.list b{font:500 15px "Geist Mono",monospace;color:var(--a)}.list span{color:var(--t2)}.list i{color:var(--t3);font-style:normal}
.list a:hover span{color:var(--t)}.list a:hover i{color:var(--a)}
.band{margin-top:80px;padding:40px;border:1px solid var(--l);border-radius:18px;background:linear-gradient(180deg,var(--s),var(--g))}
.band ol{columns:2;gap:40px;margin-top:18px;padding-left:22px}.band li{padding:6px 0;font-weight:600;break-inside:avoid}.band li::marker{color:var(--a);font:500 13px "Geist Mono",monospace}
.band li span{display:block;font-weight:400;color:var(--t3);font-size:15px}
.crumb{font:500 13px "Geist Mono",monospace;color:var(--t3);margin-top:40px}.crumb a{text-decoration:none}.crumb a:hover{color:var(--t)}
.sh{display:grid;grid-template-columns:1.4fr 1fr;gap:48px;margin-top:18px;align-items:start}.sh>div,.side,.box{min-width:0}
.sh h1{font:600 clamp(34px,5vw,58px)/1.08 "Geist Mono",monospace;letter-spacing:-.03em;overflow-wrap:anywhere}
.side{position:sticky;top:20px;display:grid;gap:16px}.box{border:1px solid var(--l);border-radius:14px;padding:18px;background:var(--s)}
.box h4{font:500 12px "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--t3);margin-bottom:10px}
.box ul{list-style:none;padding:0}.box li{padding:3px 0;color:var(--t2);font-size:15px}.box a{color:var(--a)}.box p{color:var(--t3);font-size:14px;margin-top:10px}.side .cmd code{white-space:normal;overflow-wrap:anywhere}
.vs{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:34px 0}.vs div{border:1px solid var(--l);border-radius:14px;padding:18px}
.vs .no{background:rgba(255,138,128,.05)}.vs .yes{background:rgba(95,179,170,.07);border-color:rgba(95,179,170,.35)}
.vs h4{font:500 12px "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;margin-bottom:8px}
.vs .no h4{color:#FF8A80}.vs .yes h4{color:var(--a)}.vs p{color:var(--t2)}
.steps{counter-reset:s;list-style:none;padding:0;margin-top:14px}.steps li{counter-increment:s;display:grid;grid-template-columns:44px 1fr;padding:16px 0;border-top:1px solid var(--l)}
.steps li::before{content:counter(s,decimal-leading-zero);font:500 13px "Geist Mono",monospace;color:var(--a);padding-top:3px}.steps b{display:block}.steps span{color:var(--t2)}
.rule{margin-top:40px;font-size:clamp(22px,2.6vw,30px);font-weight:600;letter-spacing:-.02em;border-left:3px solid var(--a);padding-left:18px;line-height:1.25}
.rule small{display:block;font:500 12px "Geist Mono",monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--t3);margin-bottom:6px}
.pn{display:flex;justify-content:space-between;gap:16px;margin-top:60px;padding-top:24px;border-top:1px solid var(--l);font:500 14px "Geist Mono",monospace}
.pn a{text-decoration:none;color:var(--t3)}.pn a:hover{color:var(--a)}
@media(max-width:860px){.stage{grid-template-columns:1fr;gap:12px}.stage .k{position:static}.list a{grid-template-columns:1fr;gap:2px}.list i{display:none}
.band ol{columns:1}.band{padding:24px}.sh{grid-template-columns:1fr}.side{position:static}.vs{grid-template-columns:1fr}}
</style>'''
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500&display=swap">'
JS = '''<script>document.querySelectorAll('.cmd button').forEach(b=>b.onclick=()=>{navigator.clipboard.writeText(b.dataset.c).then(()=>{b.textContent='Copied';setTimeout(()=>b.textContent='Copy',1500)})})</script>'''
INSTALL_ALL = 'apm install -g Dhodraj/skills'
TITLE = 'Your agent says “done”. These skills make it prove it.'
N = len(ORDER)


def cmd(c):
    return f'<div class="cmd"><span>$</span><code>{E(c)}</code><button type="button" data-c="{E(c)}">Copy</button></div>'


def doc(title, desc, up, body, url):
    head = (f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
            f'<title>{E(title)}</title><meta name="description" content="{E(desc)}"><link rel="canonical" href="{url}">'
            f'<meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(desc)}">'
            f'<meta property="og:image" content="{BASE}shared/brand/social-preview.png"><meta name="twitter:card" content="summary_large_image">'
            f'{FONTS}{CSS}</head><body>')
    nav = (f'<div class="wrap"><nav class="top"><a href="{up}index.html"><b>Dhodraj/skills</b></a>'
           f'<a href="https://github.com/Dhodraj/skills">GitHub</a></nav></div>')
    foot = (f'<footer class="wrap">MIT licence · Built and used daily by Dhodraj · '
            f'<a href="https://github.com/Dhodraj/skills">Source on GitHub</a></footer>')
    return head + nav + body + foot + JS + '</body></html>\n'


def index():
    stages = ''
    for i, g in enumerate(GROUPS):
        rows = ''.join(f'<a href="skill/{n}.html"><b>{n}</b><span>{E(SK[n]["line"])}</span><i aria-hidden="true">→</i></a>' for n in g['skills'])
        k = len(g['skills'])
        stages += (f'<div class="stage"><div class="k"><em>{i + 1:02d} / {len(GROUPS):02d} · {k} skill{"s" if k > 1 else ""}</em>'
                   f'<h3>{g["name"]}</h3><p>{E(g["line"])}</p></div><div class="list">{rows}</div></div>')
    rules = ''.join(f'<li>{E(r["rule"])}<span>Applied by {", ".join(f'<a href="skill/{x}.html">{x}</a>' for x in r["skills"])}</span></li>' for r in RULES)
    body = (f'<main class="wrap"><section class="hero"><div class="kick">{N} skills for Claude Code</div><h1>{TITLE}</h1>'
            f'<p class="lede">{E(DATA["lede"])}</p>{cmd(INSTALL_ALL)}'
            f'<p class="muted">Installs all {N} with <a href="https://github.com/microsoft/apm">APM</a>. Each skill page has the command for that skill alone.</p></section>'
            f'<section style="margin-top:70px"><div class="kick">By folder</div><h2>A skill for each part of the work</h2>{stages}</section>'
            f'<section class="band"><div class="kick">The rules underneath</div><h2>What these skills will not let slide</h2><ol>{rules}</ol></section></main>')
    return doc('Dhodraj/skills: Claude Code skills that make the agent prove it', DATA['lede'], '', body, BASE)


def skill(n):
    s, g = SK[n], GROUP_OF[n]
    path = f'{g}/{n}'
    i = ORDER.index(n)
    steps = ''.join(f'<li><div><b>{E(x["title"])}</b><span>{E(x["text"])}</span></div></li>' for x in s['steps'])
    rules = ''.join(f'<p class="rule"><small>The rule it applies</small>{E(r["rule"])}</p>' for r in RULES if n in r['skills'])
    li = lambda xs: '<ul>' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'
    boxes = f'<div class="box"><h4>Install this skill</h4>{cmd("apm install -g Dhodraj/skills/" + path)}<p>Or all {N}: <code>{INSTALL_ALL}</code></p></div>'
    boxes += f'<div class="box"><h4>Starts when</h4>{li(E(x).replace("`", "") for x in s["starts"])}</div>'
    if n in DEMOS:
        boxes += f'<div class="box"><h4>See it work</h4>{li(f"<a href=\"../{d["href"]}\">{E(d["label"])}</a>" for d in DEMOS[n])}</div>'
    if s['works_with']:
        boxes += f'<div class="box"><h4>Works with</h4>{li(f"<a href=\"{w}.html\">{w}</a>" for w in s["works_with"])}</div>'
    if s['needs']:
        boxes += f'<div class="box"><h4>Needs</h4>{li(E(x).replace("`", "") for x in s["needs"])}</div>'
    boxes += f'<div class="box"><h4>Source</h4>{li([f"<a href=\"https://github.com/Dhodraj/skills/blob/main/{path}/SKILL.md\">SKILL.md on GitHub</a>"])}</div>'
    prev, nxt = ORDER[i - 1] if i else None, ORDER[i + 1] if i + 1 < N else None
    pn = (f'<nav class="pn" aria-label="Other skills"><span>{f"<a href=\"{prev}.html\">← {prev}</a>" if prev else ""}</span>'
          f'<span>{f"<a href=\"{nxt}.html\">{nxt} →</a>" if nxt else ""}</span></nav>')
    body = (f'<main class="wrap"><div class="crumb"><a href="../index.html">skills</a> / {g} / {n}</div>'
            f'<div class="sh"><div><div class="kick">{g}</div><h1>{n}</h1><p class="lede" style="margin-top:18px">{E(s["summary"])}</p>'
            f'<div class="vs"><div class="no"><h4>Without it</h4><p>{E(s["without"])}</p></div>'
            f'<div class="yes"><h4>With it</h4><p>{E(s["with"])}</p></div></div>'
            f'<h2>How it works</h2><ol class="steps">{steps}</ol>{rules}</div><aside class="side">{boxes}</aside></div>{pn}</main>')
    return doc(f'{n} · Dhodraj/skills', s['summary'], '../', body, f'{BASE}skill/{n}.html')


if __name__ == '__main__':
    open(os.path.join(ROOT, 'index.html'), 'w').write(index())
    os.makedirs(os.path.join(ROOT, 'skill'), exist_ok=True)
    for n in ORDER:
        open(os.path.join(ROOT, 'skill', f'{n}.html'), 'w').write(skill(n))
    print(f'built index.html and {N} skill pages')
