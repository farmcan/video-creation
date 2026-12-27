#!/usr/bin/env python3
"""Explicitly export only the generated public notebook to the existing host."""
import argparse
import shutil
import subprocess
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--target", required=True, type=Path)
args = parser.parse_args()
subprocess.run(["python3", str(ROOT / "scripts/build.py")], check=True)
target = args.target.resolve()
assert (target / "sites.json").is_file(), "Expected the existing navigation checkout"
out = target / "site/creation"
out.mkdir(parents=True,exist_ok=True)
from pig_lab import FILES as pig_files
from hok_atlas import FILES as atlas_files
for name in atlas_files + pig_files + ('compare/index.html', 'shorts/index.html', 'shorts/shorts.css', 'first-three/index.html', 'after-dark/index.html', 'after-dark/album.css', 'after-dark/1.jpg', 'after-dark/2.jpg', 'after-dark/3.jpg', 'after-dark/4.jpg', 'after-dark/5.jpg', 'after-dark/6.jpg') + ("index.html","ai-music/index.html","yungu/index.html","style.css","favicon.svg","build-manifest.json"):
    (out / name).parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(ROOT / "dist" / name, out / name)
# The comparison page is served only through the authenticated worker.
if (target / "server/creation-screen.mjs").is_file():
    shutil.copyfile(ROOT / "site/garden/ying.html", target / "server/ying.html")
print("Exported the explicit public bundle into site/creation")
