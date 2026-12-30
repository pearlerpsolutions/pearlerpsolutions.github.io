#!/bin/bash
# puts one tested file into the website's download folder; tries again if another job was first
set -e; F="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"; U="https://x-access-token:${GH_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"
for i in 1 2 3 4 5 6; do
  T=$(mktemp -d); git clone -q --depth 1 -b main "$U" "$T"; cd "$T"; mkdir -p download; cp "$F" download/; cd download; rm -f SHA256.txt
  for x in *.exe *.dmg; do [ -f "$x" ] && { command -v sha256sum >/dev/null && sha256sum "$x" || shasum -a 256 "$x"; } | sed 's/ \*/  /' >> SHA256.txt; done; cat SHA256.txt; cd ..
  git add download; git diff --cached --quiet && { echo "already there"; exit 0; }
  git -c user.name="Pearl ERP Solutions" -c user.email="pearlnonwovens@gmail.com" commit -qm "Pearl ERP One Enterprise Edition 1.1: $(basename "$F")"
  git push -q origin HEAD:main && { echo "PUT $(basename "$F")"; curl -s -o /dev/null -w "pages build asked: %{http_code}\n" -X POST -H "Authorization: Bearer ${GH_TOKEN}" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/${GITHUB_REPOSITORY}/pages/builds" || true; exit 0; }; cd /; sleep $((i*7))
done; exit 1
