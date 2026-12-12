#!/usr/bin/env python3
"""Private file snapshots under ~/Movies/Video-Creation-Archive (Python 3.9+).

  python3 scripts/media_snapshot.py backup --scope all --name my-snapshot
  python3 scripts/media_snapshot.py verify my-snapshot
  python3 scripts/media_snapshot.py restore my-snapshot workspace/README.md --to ~/Movies/recovered.md

Use 'workspace' or 'external' for partial backups. Omit --name for a timestamp.
Paths after workspace/ are relative to this repo. After external/ they are
relative to the owner's home. Identical bytes may share a read-only inode
between snapshots, never with live files. Restore a copy before editing.
No deletion, upload, encryption or protection against loss of the disk.
File contents only: no xattrs, ACLs, symlinks or empty directories.
"""

import argparse
import hashlib
import json
import os
import re
import shutil
import stat
import tempfile
from collections import Counter
from datetime import datetime
from pathlib import Path

HOME = Path.home()
ROOT = Path(__file__).resolve().parents[1]
STORE = HOME / "Movies/Video-Creation-Archive"
SEED = HOME / "wrksp/seed/library/research/ai-music-benchmark-2026-10-19"
DRAFTS = HOME / "Movies/JianyingPro/User Data/Projects/com.lveditor.draft"
DOORBELL = HOME / "Movies/seed-animation-check-20261212/doorbell"
# Explicit project roots shared by the backup and local catalog.
EXTERNAL_BY_PROJECT = {
    "lihenyan": (HOME / "Movies/Video-Creation-Private/bilibili/20261213/lihen/happywan-01",),
    "guest": (DOORBELL,),
    "hachiware": (DOORBELL.parent / "小八与邻居",),
    "matchup": tuple(HOME / "wrksp/videos/out" / filename for filename in (
        "celtics-76ers-cooler.mp4",
        "celtics-76ers-preview.mp4",
        "celtics-76ers-preview.raw.mp4",
        "celtics-76ers-rich.mp4",
        "celtics-76ers-social-preview-v2.mp4",
        "celtics-76ers-social-preview-v3.mp4",
        "celtics-76ers-social-preview.mp4",
        "celtics-76ers-template-check.mp4",
        "celtics-76ers-zh-tts-bottom-progress.mp4",
        "celtics-76ers-zh-tts.mp4",
        "celtics-sixers-preview-final-tts.mp4",
        "celtics-sixers-preview-final.mp4",
        "celtics-sixers-preview-upgraded.mp4",
        "celtics-sixers-preview.mp4",
        "nba-playoff-pulse.mp4",
    )),
    "gongsun": (HOME / "Downloads/公孙离-换装参考",),
    "cook": (
        HOME / "Movies/AI-Music/2026-11-18-jensen",
        HOME / "Movies/Let-Him-Cook-community-v4.mov",
        HOME / "Movies/Jensen-humor-v3.mov",
        DRAFTS / "Let-Him-Cook-community-v4",
        DRAFTS / "Let-Him-Cook-sync-v2",
    ),
    "song": tuple(
        SEED / (name + ext)
        for name in ("source_chinese_original_candidate", "reference_english_target")
        for ext in (".m4a", ".source.json")
    ),
}
EXTERNAL = tuple(path for group in EXTERNAL_BY_PROJECT.values() for path in group)
SKIP = {
    ".git", ".venv", "venv", "node_modules", "__pycache__", ".cache",
    ".pytest_cache", ".mypy_cache", ".ruff_cache", "uv-cache", ".uv-cache", ".ds_store",
    ".ssh", ".aws", ".netrc", ".npmrc", ".pypirc", ".gnupg", ".env",
    ".secrets", "credentials", "secrets", "logs", ".envrc", ".wrangler", "dist",
}
PRIVATE = re.compile(
    r"(^|[-_.])(credentials?|secrets?|cookies?|oauth|(?:access[-_]?|refresh[-_]?)?tokens?|passwords?|api[-_]?keys?|"
    r"session[-_]?(?:state|tokens?)|signed[-_]?urls?|stderr|stdout|id_rsa|id_ed25519)([-_.]|$)"
    r"|^\.env\.|\.(?:private\.json|log(?:\.\d+)?|jsonl|pyc|pem|key|p12|pfx|har)$"
)
# Keep credentials out even when a local script accidentally embeds a private key.
KEY = re.compile(
    rb"-----BEGIN [A-Z ]*PRIVATE KEY-----|(?i:x-(?:oss|amz)-signature=)"
    rb"|\b(?:sk-(?:proj-)?[A-Za-z0-9_-]{32,}"
    rb"|gh[pousr]_[a-zA-Z0-9]{35,}|github_pat_[a-zA-Z0-9_]{40,}"
    rb"|AKIA[A-Z0-9]{16}|LTAI[A-Za-z0-9]{16,})\b"
)


def sources(scope):
    if scope != "external":
        yield ROOT, Path("workspace")
    if scope != "workspace":
        for item in EXTERNAL:
            if item.resolve(strict=True) != item:
                raise ValueError(f"External path is not a direct local path: {item}")
            yield item, Path("external") / item.relative_to(HOME)


def excluded(rel):
    """Also check ancestors when indexing a manifest from an earlier snapshot."""
    parts = tuple(part.casefold() for part in rel.parts)
    return (parts[:3] == ("workspace", "local", "library")
            or any(name in SKIP or name.startswith("._") or PRIVATE.search(name)
                   for name in parts))


def walk(src, rel, skipped):
    if excluded(rel):
        skipped["excluded"] += 1
        return
    kind = src.lstat().st_mode
    if stat.S_ISDIR(kind):
        for child in sorted(src.iterdir()):
            yield from walk(child, rel / child.name, skipped)
    elif stat.S_ISREG(kind):
        yield src, rel
    else:
        skipped["symlink_or_special"] += 1


def fingerprint(path, scan=False):
    sha = hashlib.sha256()
    tail = b""
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            if scan:
                if KEY.search(tail + chunk):
                    return None
                tail = chunk[-128:]
            sha.update(chunk)
    return sha.hexdigest()


def selected(name):
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9._-]{0,95}", name):
        raise ValueError("Use a single alphanumeric snapshot name with dots, - or _")
    folder = STORE / name
    if folder.is_symlink() or STORE.is_symlink():
        raise ValueError("Symlinked archive locations are not supported")
    return folder


def entries(folder):
    raw = (folder / "manifest.json").read_bytes()
    if hashlib.sha256(raw).hexdigest() != (folder / "manifest.sha256").read_text().strip():
        raise ValueError(f"Manifest digest mismatch in {folder.name}")
    info = json.loads(raw)
    if info["version"] != 1 or not info["files"] or len(info["files"]) != info["count"]:
        raise ValueError("Unsupported or empty snapshot")
    found = set()
    for rec in info["files"]:
        name = rec["path"]
        path = Path(name)
        if (not name.startswith(("workspace/", "external/")) or ".." in path.parts
                or path.as_posix() != name or name in found):
            raise ValueError(f"Invalid entry: {name}")
        found.add(name)
    return info["files"]


def check_file(path, rec):
    if (path.resolve(strict=True) != path or not path.is_file()
            or path.stat().st_size != rec["size"] or fingerprint(path) != rec["sha256"]):
        raise ValueError(f'File check failed: {rec["path"]}')


def verify(folder):
    records = entries(folder)
    for rec in records:
        check_file(folder / rec["path"], rec)
    print(f"Verified {len(records)} files, {sum(r['size'] for r in records)} bytes")


def previous():
    # Only reuse snapshots with this script's manifest. In particular the
    # pre-organization workspace + SHA256SUMS directory is never touched.
    known = {}
    for folder in sorted(STORE.iterdir()):
        if (folder.name.startswith(".") or folder.is_symlink()
                or not (folder / "manifest.sha256").is_file()):
            continue
        for rec in entries(folder):
            known[rec["sha256"]] = folder / rec["path"]
    return known


def backup(scope, name):
    final = selected(name)
    if final.exists():
        raise FileExistsError(f"Snapshot already exists: {name}")
    STORE.mkdir(mode=0o700, parents=True, exist_ok=True)
    if STORE.resolve() != STORE or STORE.is_relative_to(ROOT):
        raise ValueError("Archive must be a real directory outside the repo")
    known = previous()
    files, skipped, written = [], Counter(), 0
    staging = Path(tempfile.mkdtemp(dir=STORE, prefix=".snapshot-"))
    try:
        for src, rel in sources(scope):
            for source, path in walk(src, rel, skipped):
                before = source.stat()
                scan = source.suffix.lower() in {
                    ".md", ".py", ".sh", ".txt", ".json", ".js", ".mjs",
                    ".ts", ".yaml", ".yml", ".toml", ".env", ".ini", ".conf",
                    ".html", ".htm", ".svg", ".css", ".xml", ".csv", ".srt",
                }
                digest = fingerprint(source, scan=scan)
                if digest is None:
                    skipped["possible_key"] += 1
                    continue
                target = staging / path
                target.parent.mkdir(parents=True, exist_ok=True)
                other = known.get(digest)
                if (other and other.is_file() and other.resolve() == other
                        and not (other.stat().st_mode & 0o222)):
                    os.link(other, target)
                else:
                    shutil.copyfile(source, target)
                    target.chmod(0o400)
                    written += before.st_size
                    known[digest] = target
                after = source.stat()
                if (before.st_ino, before.st_size, before.st_mtime_ns) != (
                        after.st_ino, after.st_size, after.st_mtime_ns):
                    raise ValueError(f"Source changed, retry: {path}")
                files.append(dict(path=path.as_posix(), sha256=digest,
                                  size=before.st_size, mtime_ns=before.st_mtime_ns,
                                  executable=bool(before.st_mode & stat.S_IXUSR)))
        info = dict(version=1, created_at=datetime.now().astimezone().isoformat(),
                    scope=scope, count=len(files), files=files, skipped=dict(skipped),
                    size=sum(r["size"] for r in files), new_bytes=written)
        raw = (json.dumps(info, ensure_ascii=False, indent=2) + "\n").encode()
        (staging / "manifest.json").write_bytes(raw)
        (staging / "manifest.sha256").write_text(hashlib.sha256(raw).hexdigest() + "\n")
        verify(staging)
        if final.exists():
            raise FileExistsError(final)
        staging.rename(final)
        print(f"{final}/manifest.json\nNew bytes: {written}, excluded entries: {dict(skipped)}")
    finally:
        if staging.exists():
            shutil.rmtree(staging)


def restore(folder, key, to):
    rec = next((r for r in entries(folder) if r["path"] == key), None)
    if rec is None:
        raise ValueError("No such entry in this snapshot")
    archived = folder / key
    check_file(archived, rec)
    dest = to.expanduser().absolute()
    if dest.resolve().is_relative_to(STORE):
        raise ValueError("Choose a new file outside the archive")
    dest.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=dest.parent) as temp:
        candidate = Path(temp) / "recovered"
        shutil.copyfile(archived, candidate)
        check_file(candidate, rec)
        os.utime(candidate, ns=(rec["mtime_ns"], rec["mtime_ns"]))
        candidate.chmod(0o700 if rec["executable"] else 0o600)
        os.link(candidate, dest)  # Atomic publish without overwriting an existing path.
    print(f'Restored {rec["size"]} bytes to {dest}')


def main():
    os.umask(0o077)
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = cli.add_subparsers(dest="action", required=True)
    save = sub.add_parser("backup", help="Create, verify, then publish a new local snapshot")
    save.add_argument("--scope", choices=("all", "external", "workspace"), default="all")
    save.add_argument("--name", default=datetime.now().strftime("%Y%m%d-%H%M%S-%f"))
    sub.add_parser("verify", help="Verify a manifest and all files").add_argument("name")
    load = sub.add_parser("restore", help="Restore one path to a new file")
    load.add_argument("name")
    load.add_argument("path", help="Exact path in manifest.json")
    load.add_argument("--to", type=Path, required=True)
    args = cli.parse_args()
    try:
        if args.action == "backup":
            backup(args.scope, args.name)
        elif args.action == "verify":
            verify(selected(args.name))
        else:
            restore(selected(args.name), args.path, args.to)
    except (OSError, ValueError, KeyError) as error:
        cli.exit(1, f"{error}\n")


if __name__ == "__main__":
    main()
