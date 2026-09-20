#!/usr/bin/env bash
# Crée docs/features/<slug>/ dans le projet courant (pas à côté du skill).
set -euo pipefail

usage() {
  echo "Usage: $0 <feature-name> [titre humain]" >&2
  echo "  feature-name : slug kebab-case ASCII (ex. panier-achat)" >&2
  echo "  Le dossier est créé dans le dépôt git courant (ou \$PWD)." >&2
  exit 2
}

if [[ $# -lt 1 ]]; then
  usage
fi

raw_name="$1"
human_title="${2:-}"

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skill_root="$(cd "$script_dir/.." && pwd)"

# Le skill est global (plugin / ~/.cursor/skills/...). Le repo cible est
# toujours le projet dans lequel on travaille, jamais le dossier du skill.
repo_root="${REPO_ROOT:-}"
if [[ -z "$repo_root" ]]; then
  if git_root="$(git rev-parse --show-toplevel 2>/dev/null)"; then
    repo_root="$git_root"
  else
    repo_root="$(pwd)"
  fi
fi

export FEATURE_RAW="$raw_name"
export FEATURE_TITLE="$human_title"
export REPO_ROOT="$repo_root"
export SKILL_ROOT="$skill_root"

python3 - <<'PY'
import os
import re
import sys
from pathlib import Path

raw = os.environ["FEATURE_RAW"]
title = os.environ["FEATURE_TITLE"].strip()
repo = Path(os.environ["REPO_ROOT"]).resolve()
skill = Path(os.environ["SKILL_ROOT"]).resolve()

slug = raw.lower()
slug = re.sub(r"[\s_]+", "-", slug)
slug = re.sub(r"[^a-z0-9-]+", "", slug)
slug = re.sub(r"-{2,}", "-", slug).strip("-")

if not slug:
    print(f"Nom de feature invalide : {raw!r}", file=sys.stderr)
    sys.exit(1)

if slug != raw:
    print(f"Slug normalisé : {raw!r} → {slug!r}")

if not title:
    title = slug.replace("-", " ").title()

target = repo / "docs" / "features" / slug
if target.exists():
    print(f"La feature existe déjà : {target}", file=sys.stderr)
    print("Reprendre via status.yaml au lieu de réinitialiser.", file=sys.stderr)
    sys.exit(1)

doc_template = (skill / "assets" / "FEATURE.md.template").read_text(encoding="utf-8")
status_template = (skill / "assets" / "status.yaml.template").read_text(encoding="utf-8")

tests_placeholder = (
    "### Étape 1 — (à nommer après validation du découpage)\n\n"
    "_Les tests de cette étape seront rédigés au moment venu._\n"
)

replacements = {
    "{{featureTitle}}": title,
    "{{featureName}}": slug,
    "{{resume}}": "_Résumé fonctionnel à rédiger._",
    "{{points}}": "- _Point fonctionnel à rédiger._",
    "{{decoupage}}": "1. _Étape à découper._",
    "{{testsFonctionnelsPlaceholder}}": tests_placeholder,
}

def fill(text: str) -> str:
    for key, value in replacements.items():
        text = text.replace(key, value)
    return text

target.mkdir(parents=True)
doc_path = target / f"{slug}.md"
status_path = target / "status.yaml"
doc_path.write_text(fill(doc_template), encoding="utf-8")
status_path.write_text(fill(status_template), encoding="utf-8")

index = repo / "docs" / "features" / "README.md"
if not index.exists():
    index.write_text(
        "# Features\n\n"
        "Chaque feature vit dans `docs/features/<slug>/`.\n\n"
        "- Document Obsidian : `<slug>.md` (lien `[[slug]]`)\n"
        "- État du protocole TDD : `status.yaml`\n\n"
        "Voir la skill `/feature-par-ia` (plugin ou `~/.cursor/skills/feature-par-ia`).\n",
        encoding="utf-8",
    )

print("Feature initialisée dans le projet :")
print(f"  repo : {repo}")
print(f"  {doc_path}")
print(f"  {status_path}")
print("Prochaine phase : DESCRIBE, puis GATE_DECOUPAGE.")
PY
