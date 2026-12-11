"""Measure a change from git alone, so the review page states facts, not guesses.

Usage: python3 -I change_facts.py [BASE [HEAD]] [--repo PATH] [--days 180]

BASE defaults to the merge base with origin's default branch, HEAD to HEAD.
Prints JSON: size, each file with its kind and lines, whitespace-only files,
renames, hotspots (files this change touches that changed most often lately),
and missed partners (files that usually change with a touched file but not here).
"""
import collections, json, os, re, subprocess, sys

EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"  # BASE "ROOT" diffs against this

KINDS = [
    ("test", r"(^|/)(tests?|__tests__|spec|e2e|checks)/|[._-](test|spec)\.[a-z]+$|_test\.go$|(^|/)test_[^/]*\.py$"),
    ("lockfile", r"(^|/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock|Cargo\.lock|poetry\.lock|uv\.lock|go\.sum|Gemfile\.lock|composer\.lock)$"),
    ("dependency", r"(^|/)(package\.json|pyproject\.toml|requirements[^/]*\.txt|Cargo\.toml|go\.mod|Gemfile|composer\.json|pom\.xml|build\.gradle(\.kts)?)$"),
    ("migration", r"(^|/)(migrations?|db/migrate|alembic)/|\.sql$"),
    ("ci", r"(^|/)(\.github/workflows|\.gitlab-ci\.yml|\.circleci|Jenkinsfile|Dockerfile|docker-compose[^/]*\.ya?ml)"),
    ("config", r"\.(ya?ml|toml|ini|cfg|conf|env\.example|json)$|(^|/)\.[a-z]+rc$"),
    ("generated", r"(^|/)(dist|build|vendor|node_modules|__generated__)/|\.min\.(js|css)$|\.(pb|g)\.[a-z]+$"),
    ("docs", r"\.(md|mdx|rst|txt|adoc)$|(^|/)docs?/"),
]


def git(*a, repo):
    return subprocess.run(["git", "-C", repo, "-c", "core.quotePath=false", *a], capture_output=True, encoding="utf-8", errors="replace", check=True).stdout


def kind(path):
    for k, rx in KINDS:
        if re.search(rx, path, re.I):
            return k
    return "source"


def numstat(rng, repo, *extra):
    """Yield (added, deleted, new path, old path or None) from git diff --numstat, renames resolved."""
    for line in git("diff", "--numstat", "-M", *extra, *rng, repo=repo).splitlines():
        add, dele, path = line.split("\t", 2)
        old = None
        if " => " in path:  # rename: a/{x => y}/b or x => y
            m = re.match(r"(.*)\{(.*) => (.*)\}(.*)", path)
            old, path = (m[1] + m[2] + m[4], m[1] + m[3] + m[4]) if m else path.split(" => ")
            old, path = old.replace("//", "/"), path.replace("//", "/")
        yield add, dele, path, old


def default_base(repo):
    for ref in ("origin/HEAD", "origin/main", "origin/master", "main", "master"):
        try:
            return git("merge-base", ref, "HEAD", repo=repo).strip()
        except subprocess.CalledProcessError:
            continue
    sys.exit("no base found: pass BASE")


def main(argv):
    repo, days, pos = ".", 180, []
    it = iter(argv)
    for a in it:
        if a == "--repo": repo = next(it)
        elif a == "--days": days = int(next(it))
        else: pos.append(a)
    base = pos[0] if pos else default_base(repo)
    head = pos[1] if len(pos) > 1 else "HEAD"
    for c in (base, head):
        if c != "ROOT" and subprocess.run(["git", "-C", repo, "rev-parse", "--verify", "-q", f"{c}^{{commit}}"], capture_output=True).returncode:
            print(f"missing commit {c}: fetch it first (git fetch origin <id>, or pull/<N>/head for a PR)", file=sys.stderr)
            sys.exit(2)
    root = base == "ROOT"
    base = EMPTY_TREE if root else git("merge-base", base, head, repo=repo).strip()  # a base branch that moved on would add its own changes to the diff
    rng = [base, head]

    files = {}
    for add, dele, path, old in numstat(rng, repo):
        binary = add == "-"
        files[path] = {"kind": kind(path), "added": 0 if binary else int(add), "deleted": 0 if binary else int(dele),
                       "binary": binary, **({"renamed_from": old} if old else {})}
    subs = {l.split("\t")[-1] for l in git("diff", "--raw", "-M", *rng, repo=repo).splitlines() if "160000" in l.split()[:2]}
    for p in subs & files.keys():  # a submodule pointer is not a line of code
        files[p].update(kind="submodule", added=0, deleted=0)
    for line in git("diff", "--name-status", "-M", *rng, repo=repo).splitlines():
        st, *paths = line.split("\t")
        if paths[-1] in files:
            files[paths[-1]]["status"] = {"A": "added", "D": "deleted", "M": "modified"}.get(st[0], "renamed" if st[0] == "R" else st)
    ws_changed = {path for add, dele, path, _ in numstat(rng, repo, "-w", "--ignore-blank-lines") if (add, dele) != ("0", "0")}
    for p, f in files.items():
        f["whitespace_only"] = not f["binary"] and (f["added"] + f["deleted"]) > 0 and p not in ws_changed

    # history: how often each file changed lately, and which files change together
    base_time = 0 if root else int(git("show", "-s", "--format=%ct", base, repo=repo).strip())  # window ends at BASE, not today
    log = "" if root else git("log", f"--since={base_time - days * 86400}", f"--until={base_time}", "--format=@@%H %ae", "--name-only", "--no-merges", base, repo=repo)
    commits, cur, who, authors = [], None, None, collections.defaultdict(set)
    for line in log.splitlines():
        if line.startswith("@@"):
            cur = set(); commits.append(cur); who = line.split(" ", 1)[1] if " " in line else ""
        elif line.strip() and cur is not None:
            cur.add(line.strip()); authors[line.strip()].add(who)
    freq = collections.Counter(p for c in commits for p in c)
    pair = collections.Counter()
    for c in commits:
        if len(c) <= 30:  # a huge commit says little about coupling
            for a in c:
                for b in c:
                    if a != b: pair[(a, b)] += 1
    touched = set(files)
    alive = set(git("ls-tree", "-r", "--name-only", head, repo=repo).splitlines())  # skip partners since moved or deleted
    hotspots = sorted(((p, freq[p]) for p in touched if freq[p] >= 3), key=lambda x: -x[1])[:10]
    missed = []
    for a in touched:
        for (x, b), n in pair.items():
            if x == a and b not in touched and b in alive and freq[a] >= 3 and n / freq[a] >= 0.6 and n >= 3:
                missed.append({"usually_with": a, "file": b, "together": n, "of": freq[a]})
    missed.sort(key=lambda m: -m["together"])

    kinds = collections.Counter(f["kind"] for f in files.values())
    lines = sum(f["added"] + f["deleted"] for f in files.values() if f["kind"] not in ("lockfile", "generated"))
    out = {
        "range": f"{base}..{head}", "commits": git("log", "--format=%h %s", head if root else f"{base}..{head}", repo=repo).splitlines(),
        "size": {"files": len(files), "lines_changed_excluding_lockfiles_and_generated": lines,
                 "by_kind": dict(kinds)},
        "tests_touched": kinds.get("test", 0) > 0, "source_touched": kinds.get("source", 0) > 0,
        "files": files, "hotspots": [{"file": p, "changes_in_window": n} for p, n in hotspots],
        "missed_partners": missed[:10], "history_window_days": days,
        "knowledge": sorted(({"file": p, "authors": len(authors[p])} for p in touched if authors[p]), key=lambda k: (k["authors"], k["file"]))[:20],
    }
    json.dump(out, sys.stdout, indent=1)


if __name__ == "__main__":
    try:
        main(sys.argv[1:])
    except subprocess.CalledProcessError as e:
        sys.exit(f"git failed: {' '.join(e.cmd[5:])}\n{e.stderr.strip()}")
