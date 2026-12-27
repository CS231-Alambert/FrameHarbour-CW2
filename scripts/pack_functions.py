#!/usr/bin/env python3
"""Deterministic Function App zip packer.

Azure Functions run-from-package for this Linux app was observed to load only
when the archive places host.json/package.json first in the central directory
(Compress-Archive wrote function folders first and the host started but exposed
no functions). This script reproduces the working release layout deterministically.
"""
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "functions")
OUT = os.path.join(ROOT, "dist", "functions.zip")
os.makedirs(os.path.dirname(OUT), exist_ok=True)

ordered = ["host.json", "package.json"]
for fn in ["activity", "insights", "inspect", "qna", "report", "translate"]:
    if fn == "report":
        # PDF report depends on pdf-lib; ship report/package.json + package-lock
        # + node_modules in deterministic order. Install with:
        #   npm install --prefix functions/report --no-audit --no-fund
        report_root = os.path.join(SRC, "report")
        for dirpath, dirnames, filenames in os.walk(report_root):
            dirnames.sort()
            for filename in sorted(filenames):
                full = os.path.join(dirpath, filename)
                rel = os.path.relpath(full, SRC).replace(os.sep, "/")
                # Skip npm cache/heavy test docs if present; keep runtime packages.
                if rel.endswith((".md", ".d.ts", ".map")):
                    continue
                ordered.append(rel)
        continue
    for name in ["function.json", "index.js", "package.json"]:
        if fn == "translate" and name == "package.json":
            continue  # the translate handler has no local package.json (built-in fetch only)
        ordered.append(f"{fn}/{name}")

with zipfile.ZipFile(OUT, "w", compression=zipfile.ZIP_DEFLATED) as zf:
    for rel in ordered:
        path = os.path.join(SRC, *rel.split("/"))
        if not os.path.isfile(path):
            raise SystemExit(f"Missing expected Function file: {rel}")
        zf.write(path, rel)
print(f"Packed {OUT} ({os.path.getsize(OUT)} bytes, {len(ordered)} files; host.json first)")
