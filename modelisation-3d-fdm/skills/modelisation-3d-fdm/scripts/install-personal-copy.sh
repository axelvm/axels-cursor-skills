#!/usr/bin/env bash
# Copie la skill dans le dossier personnel de modélisation de l'utilisateur.
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skill_root="$(cd "$script_dir/.." && pwd)"
target_parent="${1:-$HOME/Documents/Modélisation fait par moi}"
target_skill="$target_parent/modelisation-3d-fdm"

export PERSONAL_SKILL_SOURCE="$skill_root"
export PERSONAL_SKILL_TARGET="$target_skill"

python3 - <<'PY'
import hashlib
import os
import shutil
from pathlib import Path

skill_source = Path(os.environ["PERSONAL_SKILL_SOURCE"]).resolve()
skill_target = Path(os.environ["PERSONAL_SKILL_TARGET"]).expanduser().resolve()


def calculateFileHash(file_path: Path) -> str:
    """Calcule l'empreinte SHA-256 d'un fichier copié."""
    file_hash = hashlib.sha256()
    with file_path.open("rb") as file_stream:
        for data_chunk in iter(lambda: file_stream.read(1024 * 1024), b""):
            file_hash.update(data_chunk)
    return file_hash.hexdigest()


skill_target.parent.mkdir(parents=True, exist_ok=True)
shutil.copytree(skill_source, skill_target, dirs_exist_ok=True)

source_skill_file = skill_source / "SKILL.md"
target_skill_file = skill_target / "SKILL.md"
source_hash = calculateFileHash(source_skill_file)
target_hash = calculateFileHash(target_skill_file)
if source_hash != target_hash:
    raise RuntimeError("La copie de SKILL.md ne correspond pas à la source.")

print(f"Copie personnelle : {skill_target}")
print(f"SHA-256 SKILL.md : {target_hash}")
PY
