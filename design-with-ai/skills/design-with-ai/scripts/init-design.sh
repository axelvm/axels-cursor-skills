#!/usr/bin/env bash
# Crée docs/designs/<slug>/ dans le projet courant (pas à côté du skill).
set -euo pipefail

usage() {
  echo "Usage: $0 <design-name> [titre humain] [inspiration|creation]" >&2
  echo "  design-name : slug kebab-case ASCII (ex. landing-accueil)" >&2
  echo "  Le dossier est créé dans le dépôt git courant (ou \$PWD)." >&2
  exit 2
}

if [[ $# -lt 1 ]]; then
  usage
fi

raw_name="$1"
human_title="${2:-}"
design_type="${3:-}"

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

export DESIGN_RAW="$raw_name"
export DESIGN_TITLE="$human_title"
export DESIGN_TYPE="$design_type"
export REPO_ROOT="$repo_root"
export SKILL_ROOT="$skill_root"

python3 - <<'PY'
import os
import re
import sys
from pathlib import Path

raw = os.environ["DESIGN_RAW"]
title = os.environ["DESIGN_TITLE"].strip()
design_type = os.environ["DESIGN_TYPE"].strip().lower()
repo = Path(os.environ["REPO_ROOT"]).resolve()
skill = Path(os.environ["SKILL_ROOT"]).resolve()

slug = raw.lower()
slug = re.sub(r"[\s_]+", "-", slug)
slug = re.sub(r"[^a-z0-9-]+", "", slug)
slug = re.sub(r"-{2,}", "-", slug).strip("-")

if not slug:
    print(f"Nom de design invalide : {raw!r}", file=sys.stderr)
    sys.exit(1)

if slug != raw:
    print(f"Slug normalisé : {raw!r} → {slug!r}")

if not title:
    title = slug.replace("-", " ").title()

if design_type not in ("inspiration", "creation", ""):
    print(f"Type invalide : {design_type!r} (inspiration|creation)", file=sys.stderr)
    sys.exit(1)

type_label = design_type if design_type else "_à préciser_"

target = repo / "docs" / "designs" / slug
if target.exists():
    print(f"Le design existe déjà : {target}", file=sys.stderr)
    print("Reprendre via status.yaml au lieu de réinitialiser.", file=sys.stderr)
    sys.exit(1)

doc_template = (skill / "assets" / "DESIGN.md.template").read_text(encoding="utf-8")
status_template = (skill / "assets" / "status.yaml.template").read_text(encoding="utf-8")

replacements = {
    "{{designTitle}}": title,
    "{{designName}}": slug,
    "{{designType}}": type_label,
    "{{exemples}}": "_à renseigner_",
    "{{contenu}}": "_à renseigner_",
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

index = repo / "docs" / "designs" / "README.md"
if not index.exists():
    index.write_text(
        "# Designs\n\n"
        "Chaque design vit dans `docs/designs/<slug>/`.\n\n"
        "- Document : `<slug>.md`\n"
        "- État du protocole : `status.yaml`\n\n"
        "Voir la skill `/design-with-ai` (plugin ou `~/.cursor/skills/design-with-ai`).\n",
        encoding="utf-8",
    )

print("Design initialisé dans le projet :")
print(f"  repo : {repo}")
print(f"  {doc_path}")
print(f"  {status_path}")
print("Prochaine phase : TYPE (inspiration | creation), puis GATE_BRIEF.")
PY
