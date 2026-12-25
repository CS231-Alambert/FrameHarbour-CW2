#!/usr/bin/env python3
"""Local equivalent of the Azure Pipelines ArchiveFiles step.

Usage:
  python scripts/ci_build.py --config js/config.js
  python scripts/ci_build.py --config js/config.example.js

It validates the static front end and produces dist/frameharbour-web.zip.
The real Azure pipeline uses the same file set and a secret
FRAMEHARBOUR_CONFIG variable; see azure-pipelines.yml.
"""
import argparse
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INCLUDE = ["index.html", "css", "js"]


def add_tree(zf, path):
    if os.path.isfile(path):
        zf.write(path, os.path.relpath(path, ROOT))
        return
    for dirpath, dirnames, filenames in os.walk(path):
        dirnames[:] = [d for d in dirnames if d not in ("node_modules", ".git")]
        for filename in filenames:
            full = os.path.join(dirpath, filename)
            rel = os.path.relpath(full, ROOT)
            if rel.replace("\\", "/") in ("js/config.js", "js/config.example.js", "js/config.local.example.js"):
                continue
            zf.write(full, rel)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", default="js/config.js")
    args = parser.parse_args()

    config_path = os.path.join(ROOT, args.config)
    if not os.path.exists(config_path):
        print("FAIL: missing config", args.config)
        return 1

    required = [os.path.join(ROOT, p) for p in INCLUDE]
    missing = [p for p in required if not os.path.exists(p)]
    if missing:
        print("FAIL: missing static files", missing)
        return 1

    out_dir = os.path.join(ROOT, "dist")
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, "frameharbour-web.zip")
    if os.path.exists(out):
        os.remove(out)

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zf:
        for item in INCLUDE:
            add_tree(zf, os.path.join(ROOT, item))
        # If config is gitignored, copy the chosen file to the deployed path.
        if os.path.basename(config_path) != "config.js":
            zf.write(config_path, "js/config.js")
        else:
            zf.write(config_path, "js/config.js")

    with zipfile.ZipFile(out) as zf:
        names = zf.namelist()
        assert "index.html" in names
        assert "js/app.js" in names
        assert "js/config.js" in names
    print("PASS build artifact:", out, os.path.getsize(out), "bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
