#!/usr/bin/env bash
# Copies what is in git to a new folder, without history and with a neutral name, to publish it.
# Usage: npm run portfolio -- ../my-presentation [name]
set -euo pipefail
target=${1:?Missing target folder}
name=${2:-presentation-3d}
root=$(git rev-parse --show-toplevel)
[ -e "$target" ] && { echo "$target already exists; choose another one."; exit 1; }
mkdir -p "$target"
git -C "$root" archive HEAD | tar -x -C "$target"
cd "$target"
current=$(node -p "require('./package.json').name")
for f in package.json package-lock.json wrangler.jsonc; do
  sed "s/$current/$name/g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
git init -q -b main && git add -A && git commit -q -m "Interactive 3D presentation with a live room"
echo "Ready in $target. Review it and push it to a new repository."
echo "Mentions worth reviewing:"
git grep -niE "$current|${current##*-}" || echo "  none of the original name"
