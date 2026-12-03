#!/usr/bin/env bash
# Cartographie déterministe d'un projet TS/JS (graphe, routes, Prisma, features).
# Usage : carto.sh [--root DIR] [--incremental]
set -euo pipefail

ROOT="."
INCREMENTAL=0
while [[ $# -gt 0 ]]; do
  case "$1" in
    --root)
      ROOT="${2:?--root attend un chemin}"
      shift 2
      ;;
    --incremental)
      INCREMENTAL=1
      shift
      ;;
    -h|--help)
      cat << 'HELP'
Usage : carto.sh [--root DIR] [--incremental]

  --root DIR       Racine du projet à cartographier (défaut : .)
  --incremental    Rescan des fichiers changés (git diff) et fusion
                   dans carto/graph.json s'il existe déjà.

Écrit carto/graph.json, carto/graph.mmd et un squelette carto/features.md.
N'installe aucun paquet. Si dependency-cruiser, madge ou ts-morph sont
déjà présents dans le projet, ils sont utilisés ; sinon, moteur intégré.
HELP
      exit 0
      ;;
    *)
      echo "Option inconnue : $1 (voir --help)" >&2
      exit 2
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if ! command -v node >/dev/null 2>&1; then
  echo "Node.js est requis pour carto.sh" >&2
  exit 1
fi

args=(--root "$ROOT")
if [[ "$INCREMENTAL" -eq 1 ]]; then
  args+=(--incremental)
fi

exec node "$SCRIPT_DIR/carto.mjs" "${args[@]}"
