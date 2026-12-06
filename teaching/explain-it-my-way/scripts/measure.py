"""Usage: python3 -I measure.py html PAGE | svgs PAGE | prose PAGE | captions FILE   (prints JSON). Reads only; executes nothing."""
import sys, re, json, statistics as st
from collections import Counter
from html.parser import HTMLParser

def pct(xs, p):
    xs = sorted(xs)
    return xs[min(len(xs)-1, int(round(p*(len(xs)-1))))] if xs else None

def wstats(xs):
    return {"n": len(xs), "median": st.median(xs) if xs else None, "p90": pct(xs, .9), "max": max(xs) if xs else None}

def words(t):
    return len(re.sub(r'<[^>]+>', ' ', t).replace('&amp;', '&').split())

# ---------- HTML (static pages) ----------
VOID = {'br','hr','img','input','meta','link','area','base','col','embed','source','track','wbr'}
class P(HTMLParser):
    def __init__(s):
        super().__init__(); s.stack=[]; s.cur=None; s.sections=[]; s.heads=[]; s.paras=[]; s.classes=Counter(); s.tags=Counter(); s.buf=[]; s.in_=None; s.scripts=[]; s.script_src=[]
        s.top=None
    def handle_starttag(s, tag, a):
        a = dict(a); s.tags[tag]+=1
        for c in (a.get('class') or '').split(): s.classes[c]+=1
        if tag=='section' or (tag=='div' and a.get('id')=='map'):
            s.top = {"id":a.get('id'),"title":a.get('data-title'),"module":a.get('data-module'),"heads":[],"paras":[],"li":[],"tags":Counter(),"classes":Counter()}
            s.sections.append(s.top)
        if s.top is not None:
            s.top["tags"][tag]+=1
            for c in (a.get('class') or '').split(): s.top["classes"][c]+=1
        if tag in ('h1','h2','h3','p','li','th','td','pre','script','style'): s.in_=tag; s.buf=[]
        if tag=='script' and a.get('src'): s.script_src.append(a['src'])
        if tag not in VOID: s.stack.append(tag)
    def handle_data(s, d):
        if s.in_: s.buf.append(d)
    def handle_endtag(s, tag):
        if s.in_==tag:
            t=' '.join(''.join(s.buf).split()); s.in_=None
            if tag in('h1','h2','h3'):
                s.heads.append((tag,t))
                if s.top: s.top["heads"].append((tag,t))
            elif tag=='p' and t:
                s.paras.append(len(t.split()))
                if s.top: s.top["paras"].append(len(t.split()))
            elif tag=='li' and t and s.top: s.top["li"].append(len(t.split()))
            elif tag=='script': s.scripts.append(''.join(s.buf))
        if tag in s.stack:
            while s.stack and s.stack.pop()!=tag: pass

def html(f):
    raw = open(f, encoding='utf8').read()
    p = P(); p.feed(raw)
    out = {"bytes": len(raw), "tags": dict(p.tags), "headings_in_order": p.heads,
           "paragraph_words": wstats(p.paras), "script_src": p.script_src,
           "svg_inline_in_source": len(re.findall(r'<svg[\s>]', raw)),
           "mermaid": 'mermaid' in raw.lower(), "canvas": '<canvas' in raw,
           "external_libs": re.findall(r'https?://[^"\')\s]+', raw),
           "classes_top": p.classes.most_common(70)}
    out["sections"] = [{"id":x["id"],"title":x["title"],"module":x["module"],"h2_h3":[h for h in x["heads"] if h[0]!='h1'],
        "paragraphs":wstats(x["paras"]),"list_items":len(x["li"]),
        "svg":x["tags"].get("svg",0),"tables":x["tags"].get("table",0),"pre":x["tags"].get("pre",0),"buttons":x["tags"].get("button",0),
        "ol":x["tags"].get("ol",0),"ul":x["tags"].get("ul",0),"classes":x["classes"].most_common(12)} for x in p.sections]
    code = ''.join(p.scripts)
    out["interactive_script_hits"] = {k: len(re.findall(k, code)) for k in ['addEventListener','localStorage','classList.toggle','aria-expanded','dataset.f','details','quiz','tab']}
    out["script_chars"]=len(code)
    return out

# ---------- inline SVGs of a static page ----------
def svgs(f):
    raw = open(f, encoding='utf8').read()
    res = []
    pos = [(m.start(), m.group(1)) for m in re.finditer(r'<section\b[^>]*\bid="([^"]+)"', raw)]
    for m in re.finditer(r'<svg\b[^>]*>.*?</svg>', raw, re.S):
        x = m.group(0)
        sec = [i for p, i in pos if p < m.start()]
        labels = [' '.join(re.sub(r'<[^>]+>', ' ', t).split()) for t in re.findall(r'<text\b[^>]*>(.*?)</text>', x, re.S)]
        c = {t: len(re.findall(r'<%s[\s>/]' % t, x)) for t in ('rect', 'circle', 'line', 'path', 'polygon', 'text', 'marker', 'g')}
        vb = re.search(r'viewBox="([^"]+)"', x)
        kind = ('arrow-flow diagram (boxes + marker arrows)' if c['marker'] and c['rect'] else
                'dot/bar chart (circles/lines on axes)' if c['circle'] > 3 else
                'bar/box diagram (rects + labels)' if c['rect'] else 'other')
        res.append({"section": sec[-1] if sec else 'map', "viewBox": vb.group(1) if vb else None, "counts": c, "kind_guess": kind,
                    "label_words_median": st.median([len(l.split()) for l in labels]) if labels else None, "labels_head": labels[:6],
                    "colour_vars": sorted(set(re.findall(r'var\((--[\w-]+)\)', x))), "fills_literal": sorted(set(re.findall(r'(?:fill|stroke)="(#[0-9a-fA-F]+)"', x)))})
    return res


# ---------- prose rule: at most 20 words a sentence, at most 2 sentences a paragraph ----------
MAX_SENTENCE_WORDS = 20
MAX_PARAGRAPH_SENTENCES = 2

def prose(f):
    raw = open(f, encoding='utf8').read()
    lessons = {}
    fail = []
    # prose lives in <p>, <li> and the .bluf card; drop svg first so diagram labels do not count
    body = re.sub(r'<svg\b.*?</svg>', ' ', raw, flags=re.S)
    body_pos = [(m.start(), m.group(1)) for m in re.finditer(r'<section\b[^>]*\bid="([^"]+)"', body)]
    body = re.sub(r'<div class="bluf"><div><b>[^<]*</b>(.*?)</div></div>', r'<p>\1</p>', body, flags=re.S)
    for m in re.finditer(r'<(p|li)\b([^>]*)>(.*?)</\1>', body, re.S):
        if '<p' in m.group(3): continue
        text = ' '.join(re.sub(r'<[^>]+>', ' ', m.group(3)).replace('&amp;', '&').split())
        text = re.sub(r'^\d+\.\s+', '', text)
        if not text: continue
        sec = [i for p, i in body_pos if p < m.start()]
        sec = sec[-1] if sec else 'head'
        sents = [x for x in re.split(r'(?<=[.!?])\s+', text) if x.strip()]
        d = lessons.setdefault(sec, {"sent_words": [], "sents_per_para": []})
        d["sents_per_para"].append(len(sents))
        for x in sents:
            n = len(x.split()); d["sent_words"].append(n)
            if n > MAX_SENTENCE_WORDS: fail.append({"lesson": sec, "why": "sentence %d words" % n, "text": x[:70]})
        if len(sents) > MAX_PARAGRAPH_SENTENCES: fail.append({"lesson": sec, "why": "paragraph %d sentences" % len(sents), "text": text[:70]})
    out = {sec: {"sentence_words": wstats(d["sent_words"]), "sentences_per_paragraph_max": max(d["sents_per_para"])} for sec, d in lessons.items()}
    allw = [w for d in lessons.values() for w in d["sent_words"]]
    return {"limits": {"sentence_words_max": MAX_SENTENCE_WORDS, "sentences_per_paragraph_max": MAX_PARAGRAPH_SENTENCES},
            "all_sentence_words": wstats(allw), "lessons": out, "fail_count": len(fail), "fail": fail}

# ---------- captions: each one whole sentence, at most 16 words ----------
MAX_CAPTION_WORDS = 16

def captions(f):
    items = json.load(open(f, encoding='utf8'))
    fail = []
    for i, c in enumerate(items, 1):
        text = c['caption'] if isinstance(c, dict) else c
        sents = [x for x in re.split(r'(?<=[.!?])\s+', text.strip()) if x.strip()]
        n = len(text.split())
        if len(sents) > 1: fail.append({"line": i, "why": "%d sentences" % len(sents), "text": text})
        if n > MAX_CAPTION_WORDS: fail.append({"line": i, "why": "%d words" % n, "text": text})
    return {"limits": {"sentences": 1, "words_max": MAX_CAPTION_WORDS}, "fail_count": len(fail), "fail": fail}

if __name__ == '__main__':
    mode = sys.argv[1]
    fn = {'html': lambda: html(sys.argv[2]), 'svgs': lambda: svgs(sys.argv[2]), 'prose': lambda: prose(sys.argv[2]), 'captions': lambda: captions(sys.argv[2])}[mode]
    print(json.dumps(fn(), indent=1, ensure_ascii=False))
