#!/bin/bash
cd /home/cs/Desktop/clients_git/Manohar_Dental

echo "=== Deleting 70 unreferenced small media files ==="
python3 - <<'EOF'
import os
files = []
with open("/tmp/unref_small.txt") as f:
    for line in f:
        if "\t" in line:
            sz, path = line.split("\t", 1)
            files.append((int(sz), path.strip()))
freed = 0
for sz, p in files:
    if os.path.isfile(p):
        freed += sz
        os.remove(p)
print(f"Deleted {len(files)} files, freed {freed/1048576:.2f} MB")
EOF

echo ""
echo "=== Verify no broken refs remain (html/css/js/json) ==="
python3 - <<'EOF'
import os, re
from urllib.parse import unquote
ROOT = os.getcwd()
REF_RE = re.compile(r'(?:src|href|poster|data-video-src|data-image-src|content)="([^"]*assets/(?:images|videos)/[^"]*)"')
STYLE_RE = re.compile(r'url\(\s*[\'"]?([^\'")]+)[\'"]?\s*\)')
missing = []
checked = 0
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
                resolved = os.path.normpath(os.path.join(ROOT, os.path.relpath(resolved, "/")))
            checked += 1
            if not os.path.exists(resolved):
                missing.append((os.path.relpath(fp, ROOT), v))
# check data json too
for fn in ("doctors.json", "treatments.json"):
    fp = os.path.join(ROOT, "data", fn)
    try: txt = open(fp, encoding="utf-8").read()
    except: continue
    for m in re.finditer(r'"/assets/images/[^"]+"', txt):
        local = m.group(0).strip('"').lstrip("/")
        if not os.path.exists(os.path.join(ROOT, local)):
            missing.append((f"data/{fn}", local))
print(f"Refs checked: {checked}")
print(f"Broken: {len(missing)}")
for f, v in sorted(set(missing))[:10]:
    print(f"  {f}: {v}")
EOF

echo ""
echo "=== tree size now ==="
du -sh --exclude=.git .
echo "=== assets ==="
du -sh assets
