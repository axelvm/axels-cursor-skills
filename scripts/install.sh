#!/usr/bin/env bash
# Relie les skills et commandes de ce dépôt à ~/.cursor pour un usage global.
set -euo pipefail

usage() {
  cat <<'EOF'
Usage: ./scripts/install.sh [--dry-run]

Crée des liens symboliques :
  ~/.cursor/skills/<name>      → <repo>/<plugin>/skills/<name>
  ~/.cursor/commands/<name>.md → <repo>/<plugin>/commands/<name>.md
  ~/.cursor/agents/<name>.md   → <repo>/.cursor/agents/<name>.md

Un dossier ou fichier déjà présent (et qui n'est pas le bon lien) est
déplacé vers ~/.cursor/skill-backups/ (hors des dossiers que Cursor scanne).
EOF
}

dry_run=0
for arg in "$@"; do
  case "$arg" in
    -h|--help)
      usage
      exit 0
      ;;
    --dry-run)
      dry_run=1
      ;;
    *)
      echo "Option inconnue : $arg" >&2
      usage >&2
      exit 2
      ;;
  esac
done

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
repo_root="$(cd "$script_dir/.." && pwd)"
cursor_home="${CURSOR_HOME:-$HOME/.cursor}"
skills_home="$cursor_home/skills"
commands_home="$cursor_home/commands"
agents_home="$cursor_home/agents"
backups_home="$cursor_home/skill-backups"
stamp="$(date +%Y%m%d%H%M%S)"

run() {
  if [[ "$dry_run" -eq 1 ]]; then
    printf 'DRY-RUN: '
    printf '%q ' "$@"
    printf '\n'
  else
    "$@"
  fi
}

link_path() {
  local source="$1"
  local dest="$2"

  if [[ ! -e "$source" ]]; then
    echo "Source absente, ignorée : $source" >&2
    return 1
  fi

  if [[ -L "$dest" ]]; then
    local current
    current="$(readlink "$dest")"
    if [[ "$current" == "$source" ]]; then
      echo "Déjà lié : $dest"
      return 0
    fi
  fi

  if [[ -e "$dest" || -L "$dest" ]]; then
    run mkdir -p "$backups_home"
    local backup="$backups_home/$(basename "$dest").bak.${stamp}"
    echo "Sauvegarde : $dest → $backup"
    run mv "$dest" "$backup"
  fi

  run mkdir -p "$(dirname "$dest")"
  run ln -s "$source" "$dest"
  echo "Lié : $dest → $source"
}

echo "Dépôt : $repo_root"
echo "Cible : $cursor_home"
if [[ "$dry_run" -eq 1 ]]; then
  echo "Mode dry-run (aucun changement)."
fi

run mkdir -p "$skills_home" "$commands_home" "$agents_home"

shopt -s nullglob
for agent_file in "$repo_root/.cursor/agents"/*.md; do
  [[ -f "$agent_file" ]] || continue
  link_path "$agent_file" "$agents_home/$(basename "$agent_file")"
done

shopt -s nullglob
for plugin_dir in "$repo_root"/*/; do
  plugin_name="$(basename "$plugin_dir")"
  [[ -f "$plugin_dir/.cursor-plugin/plugin.json" ]] || continue

  for skill_dir in "$plugin_dir/skills"/*/; do
    skill_name="$(basename "$skill_dir")"
    [[ -f "$skill_dir/SKILL.md" ]] || continue
    link_path "$(cd "$skill_dir" && pwd)" "$skills_home/$skill_name"
  done

  for command_file in "$plugin_dir/commands"/*.{md,mdc,markdown,txt}; do
    [[ -f "$command_file" ]] || continue
    link_path "$(cd "$(dirname "$command_file")" && pwd)/$(basename "$command_file")" \
      "$commands_home/$(basename "$command_file")"
  done
done

echo "Install terminé. Recharge Cursor (Developer: Reload Window) si les skills n'apparaissent pas."
