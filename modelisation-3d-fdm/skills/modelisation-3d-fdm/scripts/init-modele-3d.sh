#!/usr/bin/env bash
# Crée le dossier de suivi d'un modèle 3D dans le projet courant.
set -euo pipefail

usage() {
  echo "Usage: $0 <nom-modele> [titre humain]" >&2
  echo "Le dossier est créé dans docs/modeles-3d/ du dépôt courant." >&2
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

export PROJECT_RAW_NAME="$raw_name"
export PROJECT_HUMAN_TITLE="$human_title"
export PROJECT_REPO_ROOT="$repo_root"
export PROJECT_SKILL_ROOT="$skill_root"

python3 - <<'PY'
import json
import os
import re
import sys
import uuid
from pathlib import Path

raw_name = os.environ["PROJECT_RAW_NAME"]
human_title = os.environ["PROJECT_HUMAN_TITLE"].strip()
repo_root = Path(os.environ["PROJECT_REPO_ROOT"]).resolve()
skill_root = Path(os.environ["PROJECT_SKILL_ROOT"]).resolve()


def calculateProjectSlug(name: str) -> str:
    """Calcule le slug stable utilisé par tous les artefacts du modèle."""
    project_slug = name.lower()
    project_slug = re.sub(r"[\s_]+", "-", project_slug)
    project_slug = re.sub(r"[^a-z0-9-]+", "", project_slug)
    return re.sub(r"-{2,}", "-", project_slug).strip("-")


def fillProjectTemplate(template: str, replacements: dict[str, str]) -> str:
    """Remplit un template avec les identifiants du projet 3D."""
    filled_template = template
    for placeholder, replacement in replacements.items():
        filled_template = filled_template.replace(placeholder, replacement)
    return filled_template


project_slug = calculateProjectSlug(raw_name)
if not project_slug:
    print(f"Nom de modèle invalide : {raw_name!r}", file=sys.stderr)
    sys.exit(1)

if project_slug != raw_name:
    print(f"Slug normalisé : {raw_name!r} → {project_slug!r}")

project_title = human_title or project_slug.replace("-", " ").title()
project_directory = repo_root / "docs" / "modeles-3d" / project_slug
if project_directory.exists():
    print(f"Le projet existe déjà : {project_directory}", file=sys.stderr)
    print("Reprendre via status.yaml au lieu de réinitialiser.", file=sys.stderr)
    sys.exit(1)

replacements = {
    "{{projectName}}": project_slug,
    "{{projectTitle}}": project_title,
    "{{rawRequest}}": "_À recopier depuis la demande utilisateur._",
    "{{runId}}": str(uuid.uuid4()),
}

assets_directory = skill_root / "assets"
project_document = fillProjectTemplate(
    (assets_directory / "PROJET-3D.md.template").read_text(encoding="utf-8"),
    replacements,
)
status_document = fillProjectTemplate(
    (assets_directory / "status.yaml.template").read_text(encoding="utf-8"),
    replacements,
)
manifest_document = fillProjectTemplate(
    (assets_directory / "manifest.json.template").read_text(encoding="utf-8"),
    replacements,
)
json.loads(manifest_document)

for relative_directory in (
    "specification",
    "sources",
    "exports/stl",
    "slicer",
    "controls",
    "evidence",
    "docs",
    "marketplace/visuals",
    "marketplace/package",
):
    (project_directory / relative_directory).mkdir(parents=True, exist_ok=True)

(project_directory / f"{project_slug}.md").write_text(
    project_document, encoding="utf-8"
)
(project_directory / "status.yaml").write_text(status_document, encoding="utf-8")
(project_directory / "manifest.json").write_text(
    manifest_document, encoding="utf-8"
)
(project_directory / "BOM.yaml").write_text("items: []\n", encoding="utf-8")

print("Projet 3D initialisé :")
print(f"  {project_directory}")
print("Prochaine phase : SPEC, puis GATE_SPEC.")
PY
