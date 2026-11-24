#!/usr/bin/env bash
# Crée docs/etudes/<slug>/ dans le projet courant (pas à côté du skill).
set -euo pipefail

usage() {
  echo "Usage: $0 <etude-name> [titre humain]" >&2
  echo "  etude-name : slug kebab-case ASCII (ex. gles-vitamine-d)" >&2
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

repo_root="${REPO_ROOT:-}"
if [[ -z "$repo_root" ]]; then
  if git_root="$(git rev-parse --show-toplevel 2>/dev/null)"; then
    repo_root="$git_root"
  else
    repo_root="$(pwd)"
  fi
fi

export ETUDE_RAW="$raw_name"
export ETUDE_TITLE="$human_title"
export REPO_ROOT="$repo_root"
export SKILL_ROOT="$skill_root"

python3 - <<'PY'
import os
import re
import sys
from datetime import date
from pathlib import Path

raw = os.environ["ETUDE_RAW"]
title = os.environ["ETUDE_TITLE"].strip()
repo = Path(os.environ["REPO_ROOT"]).resolve()
skill = Path(os.environ["SKILL_ROOT"]).resolve()

slug = raw.lower()
slug = re.sub(r"[\s_]+", "-", slug)
slug = re.sub(r"[^a-z0-9-]+", "", slug)
slug = re.sub(r"-{2,}", "-", slug).strip("-")

if not slug:
    print(f"Nom d'étude invalide : {raw!r}", file=sys.stderr)
    sys.exit(1)

if slug != raw:
    print(f"Slug normalisé : {raw!r} → {slug!r}")

if not title:
    title = slug.replace("-", " ").title()

target = repo / "docs" / "etudes" / slug
if target.exists():
    print(f"La revue existe déjà : {target}", file=sys.stderr)
    print("Reprendre via status.yaml au lieu de réinitialiser.", file=sys.stderr)
    sys.exit(1)

doc_template = (skill / "assets" / "SYNTHESE.md.template").read_text(encoding="utf-8")
status_template = (skill / "assets" / "status.yaml.template").read_text(encoding="utf-8")
today = date.today().isoformat()

replacements = {
    "{{etudeName}}": slug,
    "{{titre}}": title,
    "{{sujet}}": title,
    "{{date}}": today,
    "{{mode}}": "synthese",
    "{{sources}}": "[]",
    "{{nEtudes}}": "0",
    "{{question}}": "_Question à préciser._",
    "{{methode}}": "_Méthode à renseigner après interrogation des sources._",
    "{{convergence}}": "_À rédiger._",
    "{{desaccords}}": "_À rédiger._",
    "{{etudesRetenues}}": "- _Aucune fiche pour l’instant._",
    "{{limites}}": "_À rédiger._",
    "{{domains}}": "[]",
    "{{fromDate}}": today,
}

def fill(text: str) -> str:
    for key, value in replacements.items():
        text = text.replace(key, value)
    return text

target.mkdir(parents=True)
fiches = target / "fiches"
fiches.mkdir()
(fiches / ".gitkeep").write_text("", encoding="utf-8")
doc_path = target / f"{slug}.md"
status_path = target / "status.yaml"
doc_path.write_text(fill(doc_template), encoding="utf-8")
status_path.write_text(fill(status_template), encoding="utf-8")

index = repo / "docs" / "etudes" / "README.md"
if not index.exists():
    index.write_text(
        "# Études\n\n"
        "Chaque revue vit dans `docs/etudes/<slug>/`.\n\n"
        "- Synthèse Obsidian : `<slug>.md` (lien `[[slug]]`)\n"
        "- Fiches : `fiches/<annee>-<titre>.md`\n"
        "- État : `status.yaml`\n\n"
        "Voir la skill `/synthese-etudes` (plugin ou `~/.cursor/skills/synthese-etudes`).\n",
        encoding="utf-8",
    )

print("Revue initialisée dans le projet :")
print(f"  repo : {repo}")
print(f"  {doc_path}")
print(f"  {status_path}")
print(f"  {fiches}")
print("Prochaine phase : AGENTS.")
PY
