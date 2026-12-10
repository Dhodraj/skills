"""Prove a folder reorganisation lost nothing and broke no link.

Usage:
  python3 -I check.py snap FOLDER OUT.tsv
  python3 -I check.py check BEFORE.tsv AFTER.tsv MOVES.tsv [EDITED.txt]
  python3 -I check.py links FOLDER

`snap` records every file under FOLDER with its size and SHA-256.

`check` proves a reorganisation lost nothing: every file in BEFORE is in AFTER
with the same hash, at its old path or at the new path MOVES.tsv gives it
(old<TAB>new, relative to FOLDER; a moved folder moves everything under it).
EDITED.txt lists, one new path a line, the files whose references were
rewritten; their content may differ. It exits 1 and lists each file that is
missing, changed without being listed, or unexplained.
"""
import hashlib, os, re, sys
from urllib.parse import unquote, urlsplit

SKIP = {".git", "node_modules", ".venv", "__pycache__", ".DS_Store"}


def snap(root, out):
    rows = []
    for d, dirs, files in os.walk(root):
        dirs[:] = sorted(x for x in dirs if x not in SKIP)
        for f in sorted(files):
            if f in SKIP:
                continue
            p = os.path.join(d, f)
            if os.path.islink(p):  # a link is recorded by its target, so a move that drops it shows
                rows.append((os.path.relpath(p, root), 0, "link:" + os.readlink(p)))
                continue
            h = hashlib.sha256()
            with open(p, "rb") as fh:
                for block in iter(lambda: fh.read(1 << 20), b""):
                    h.update(block)
            rows.append((os.path.relpath(p, root), os.path.getsize(p), h.hexdigest()))
    with open(out, "w") as fh:
        for r in rows:
            fh.write("%s\t%d\t%s\n" % r)
    print(f"{len(rows)} files recorded")


def load(path):
    with open(path) as fh:
        return {p: h for p, _, h in (line.rstrip("\n").split("\t") for line in fh if line.strip())}


def moved(path, moves):
    for old, new in moves:  # longest old path first, so a file move beats its folder's move
        if path == old or path.startswith(old.rstrip("/") + "/"):
            return new.rstrip("/") + path[len(old.rstrip("/")):]
    return path


def check(before, after, moves_path, edited_path=None):
    b, a = load(before), load(after)
    edited = set()
    if edited_path:
        with open(edited_path) as fh:
            edited = {l.strip() for l in fh if l.strip()}
    with open(moves_path) as fh:
        moves = [l.rstrip("\r\n").split("\t") for l in fh if l.strip() and not l.startswith("#")]
    for m in moves:
        if len(m) != 2 or not all(m):
            sys.exit(f"bad moves line: {m!r}")
    moves.sort(key=lambda m: -len(m[0]))
    bad, seen = [], set()
    for p, h in b.items():
        q = moved(p, moves)
        if q not in a:
            bad.append(f"missing  {p} (expected at {q})")
        elif a[q] != h and q not in edited:
            bad.append(f"changed  {p} -> {q}")
        seen.add(q)
    bad += [f"new      {q}" for q in a if q not in seen]
    print("\n".join(bad) or f"ok: all {len(b)} files accounted for")
    sys.exit(1 if bad else 0)


LINK = re.compile(r"""(?:\]\(<?|(?:href|src)\s*=\s*["'])([^"')>\s]+)""")


def links(root):
    """`links` lists each broken symlink and each relative link in a .md or .html file whose target does not exist. Exits 1 if any."""
    bad = []
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP]
        for f in files + dirs:
            if os.path.islink(os.path.join(d, f)) and not os.path.exists(os.path.join(d, f)):
                bad.append(f"{os.path.relpath(os.path.join(d, f), root)}: broken symlink")
        for f in files:
            if not f.lower().endswith((".md", ".html", ".htm")):
                continue
            p = os.path.join(d, f)
            if os.path.islink(p):
                continue
            with open(p, errors="replace") as fh:
                text = fh.read()
            for target in LINK.findall(text):
                u = urlsplit(target)
                if u.scheme or u.netloc or target.startswith(("#", "/", "mailto:", "{", "$")) or not u.path:
                    continue
                if not os.path.exists(os.path.normpath(os.path.join(d, unquote(u.path)))):
                    bad.append(f"{os.path.relpath(p, root)}: {target}")
    print("\n".join(bad) or "ok: every relative link resolves")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    cmds = {"snap": lambda: snap(*sys.argv[2:4]), "check": lambda: check(*sys.argv[2:6]), "links": lambda: links(sys.argv[2])}
    if len(sys.argv) < 3 or sys.argv[1] not in cmds:
        sys.exit(__doc__)
    cmds[sys.argv[1]]()
