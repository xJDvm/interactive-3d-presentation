#!/usr/bin/env bash
# Copia lo que está en git a una carpeta nueva, sin historial y con nombre neutro, para publicarla.
# Uso: npm run portafolio -- ../mi-presentacion [nombre]
set -euo pipefail
destino=${1:?Falta la carpeta de destino}
nombre=${2:-presentacion-3d}
raiz=$(git rev-parse --show-toplevel)
[ -e "$destino" ] && { echo "Ya existe $destino; elige otra."; exit 1; }
mkdir -p "$destino"
git -C "$raiz" archive HEAD | tar -x -C "$destino"
cd "$destino"
actual=$(node -p "require('./package.json').name")
for f in package.json package-lock.json wrangler.jsonc; do
  sed "s/$actual/$nombre/g" "$f" > "$f.tmp" && mv "$f.tmp" "$f"
done
git init -q -b main && git add -A && git commit -q -m "Presentación 3D interactiva con sala en vivo"
echo "Listo en $destino. Revísala y súbela a un repositorio nuevo."
echo "Menciones que conviene revisar:"
git grep -niE "$actual|${actual##*-}" || echo "  ninguna del nombre original"
