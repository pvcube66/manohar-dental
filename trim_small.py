#!/usr/bin/env python3
"""Find remaining unreferenced media files (small ones kept local) that can be trimmed."""
import os, re
from urllib.parse import unquote

ROOT = "/home/cs/Desktop/clients_git/Manohar_Dental"

# Collect all local asset refs (resolution-aware, like before)
REF_RE = re.compile(r'(?:src|href|poster|data-video-src|data-image-src|content)="([^"]*assets/(?:images|videos)/[^"]*)"')
STYLE_RE = re.compile(r'url\(\s*[\'"]?([^\'")]+)[\'"]?\s*\)')

referenced = set()
for dirpath, dirnames, filenames in os.walk(ROOT):
    if ".git" in dirpath: continue
    for fn in filenames:
        if not fn.endswith((".html", ".css")): continue
        fp = os.path.join(dirpath, fn)
        base = os.path.dirname(fp)
        try: txt = open(fp, encoding="utf-8", errors="replace").read()
        except: continue
        for m in list(REF_RE.finditer(txt)) + list(STYLE_RE.finditer(txt)):
            v = unquote(m.group(1)).replace("&quot;", '"').strip().strip('"\'')
            if v.startswith(("http", "data:")): continue
            v = re.sub(r'[?#].*$', '', v)
            if not re.search(r'assets/(images|videos)/', v): continue
            if v.startswith("/"):
                resolved = os.path.normpath(os.path.join(ROOT, v.lstrip("/")))
            else:
                resolved = os.path.normpath(os.path.join(base, v))
            if not resolved.startswith(ROOT):
                rel_extra = os.path.relpath(resolved, "/")
                resolved = os.path.normpath(os.path.join(ROOT, rel_extra))
            referenced.add(os.path.relpath(resolved, ROOT))

# also check data/*.json
for fn in ("doctors.json", "treatments.json"):
    fp = os.path.join(ROOT, "data", fn)
    try: txt = open(fp, encoding="utf-8").read()
    except: continue
    for m in re.finditer(r'"/assets/images/[^"]+"', txt):
        local = m.group(0).strip('"').lstrip("/")
        referenced.add(local)
    for m in re.finditer(r'"(https://res.cloudinary.com/[^"]+)"', txt):
        pass  # cloudinary urls - fine

# all media files
media = []
for dirpath, dirnames, filenames in os.walk(os.path.join(ROOT, "assets")):
    for fn in filenames:
        fp = os.path.join(dirpath, fn)
        rel = os.path.relpath(fp, ROOT)
        if fn.lower().endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".webm", ".mov", ".avif", ".ico")):
            media.append((os.path.getsize(fp), rel))

unref = [(s, r) for s, r in media if r not in referenced]
ref_set = set(r for _, r in media) - set(r for _, r in unref)
ref_bytes = sum(s for s, r in media if r in ref_set)
unref_bytes = sum(s for s, _ in unref)
print(f"Media files total: {len(media)}, {sum(s for s,_ in media)/1048576:.2f} MB")
print(f"Referenced: {len(ref_set)}, {ref_bytes/1048576:.2f} MB")
print(f"UNREFERENCED: {len(unref)}, {unref_bytes/1048576:.2f} MB")
print()
print("=== unreferenced files (candidates to delete) ===")
for s, r in sorted(unref, reverse=True):
    print(f"  {s/1024:7.1f} KB  {r}")

with open("/tmp/unref_small.txt", "w") as f:
    for s, r in sorted(unref, reverse=True):
        f.write(f"{s}\t{r}\n")
