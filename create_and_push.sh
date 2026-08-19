#!/bin/bash
set -e
cd /home/cs/Desktop/clients_git/Manohar_Dental

TOK=$(awk -F'https://' '{print $2}' ~/.git-credentials 2>/dev/null | awk -F'@' '{print $1}' | awk -F: '{print $2}')

echo "=== 1. Create private repo 'manohar-dental' under pvcube66 ==="
RESP=$(curl -s -X POST https://api.github.com/user/repos \
  -H "Authorization: token $TOK" \
  -H "Content-Type: application/json" \
  -d '{"name":"manohar-dental","private":true,"description":"Manohar Dental Clinic - Visakhapatnam (static site, media on Cloudinary)","auto_init":false}')
echo "$RESP" | python3 -c 'import sys,json; d=json.load(sys.stdin); print("created:", d.get("full_name"), "| private:", d.get("private"), "| url:", d.get("html_url")) if d.get("full_name") else print("ERROR:", d.get("message"))'

echo ""
echo "=== 2. Create orphan branch with current clean tree ==="
git checkout --orphan fresh-main 2>&1 | tail -1 || true
git add -A
git commit -m "Manohar Dental static site - Cloudinary media migration, clean history" 2>&1 | tail -1

echo ""
echo "=== 3. Point origin to new private repo ==="
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/pvcube66/manohar-dental.git"
git remote -v | head -2

echo ""
echo "=== 4. Push fresh history to main ==="
timeout 120 git push -u origin fresh-main:main 2>&1 | tail -3
