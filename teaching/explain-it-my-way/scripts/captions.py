"""Caption helpers: read a captions file, split text into words, score heard against written,
and check that each caption is one whole sentence of at most 16 words.

Usage: python3 -I captions.py check FILE   (prints JSON)
       python3 -I captions.py --self-test
"""
import difflib, json, re, sys

SOUND_ALIKE = {"cash": "cache", "clawed": "claude"}  # the recogniser cannot tell these apart


def read_captions(path):
    return [c["caption"] if isinstance(c, dict) else c for c in json.load(open(path, encoding="utf8"))]


def words(text):
    found = re.findall(r"[a-z0-9']+", text.lower().replace("%", " percent"))
    return [SOUND_ALIKE.get(w, w) for w in found]


def match(heard, written):
    """0 to 1; spacing does not count."""
    return difflib.SequenceMatcher(None, "".join(words(heard)), "".join(words(written)), autojunk=False).ratio()


MAX_CAPTION_WORDS = 16


def check(path):
    fail = []
    for i, text in enumerate(read_captions(path), 1):
        sents = [x for x in re.split(r"(?<=[.!?])\s+", text.strip()) if x.strip()]
        n = len(words(text))
        if len(sents) > 1:
            fail.append({"line": i, "why": "%d sentences" % len(sents), "text": text})
        if n > MAX_CAPTION_WORDS:
            fail.append({"line": i, "why": "%d words" % n, "text": text})
    return {"limits": {"sentences": 1, "words_max": MAX_CAPTION_WORDS}, "fail_count": len(fail), "fail": fail}


def self_test():
    import os, tempfile
    with tempfile.TemporaryDirectory() as d:
        for name, data in (("s.json", ["a b", "c"]), ("d.json", [{"caption": "a b"}, "c"])):
            p = os.path.join(d, name)
            json.dump(data, open(p, "w"))
            assert read_captions(p) == ["a b", "c"], name
    assert words("Hello, World! It's 50% of 3.5") == ["hello", "world", "it's", "50", "percent", "of", "3", "5"]
    assert match("the cache is full", "the cache is full") == 1.0
    assert match("the cache is", "the cache is full") < 1.0
    assert match("the cash is full", "the cache is full") == 1.0
    assert match("it clawed", "it claude") == 1.0
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "c.json")
        json.dump(["One short sentence.", "Two here. And more.", " ".join(["word"] * 17) + "."], open(p, "w"))
        assert [f["line"] for f in check(p)["fail"]] == [2, 3], check(p)
    print("ok")


if __name__ == "__main__":
    if sys.argv[1:] == ["--self-test"]:
        self_test()
    elif len(sys.argv) == 3 and sys.argv[1] == "check":
        print(json.dumps(check(sys.argv[2]), indent=1, ensure_ascii=False))
    else:
        sys.exit(__doc__)
