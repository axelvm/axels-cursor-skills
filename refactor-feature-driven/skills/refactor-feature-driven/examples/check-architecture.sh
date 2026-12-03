#!/usr/bin/env bash
# Hook d'architecture pour le refactoring feature-driven.
# Lit le JSON Cursor sur stdin, lance dependency-cruiser, écrit un rapport,
# et renvoie un followup_message tant que le plafond de 3 tours n'est pas atteint.
set -euo pipefail

ROOT="${CURSOR_PROJECT_DIR:-.}"
cd "$ROOT"

input="$(cat || true)"
event="$(printf '%s' "$input" | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin)
except Exception:
    d={}
print(d.get("hook_event_name") or "")
print(d.get("loop_count") if d.get("loop_count") is not None else 0)
print(d.get("file_path") or "")
' 2>/dev/null || printf '\n0\n\n')"

event_name="$(printf '%s' "$event" | sed -n '1p')"
loop_count="$(printf '%s' "$event" | sed -n '2p')"
file_path="$(printf '%s' "$event" | sed -n '3p')"

mkdir -p carto .cursor/hooks
report="carto/architecture-check.json"

run_depcruise() {
  local target="${1:-.}"
  if command -v depcruise >/dev/null 2>&1; then
    depcruise --config .dependency-cruiser.js --output-type json "$target" || true
    return
  fi
  if command -v npx >/dev/null 2>&1 && [[ -f .dependency-cruiser.js ]]; then
    # --no-install : ne rien télécharger depuis le hook
    npx --no-install --no -- dependency-cruiser --config .dependency-cruiser.js --output-type json "$target" 2>/dev/null || true
    return
  fi
  echo ""
}

target="."
if [[ "$event_name" == "afterFileEdit" && -n "$file_path" ]]; then
  case "$file_path" in
    *features/*|*shared/*|*/features/*|*/shared/*) target="$file_path" ;;
    *)
      printf '{"skipped":true,"reason":"fichier hors features/ et shared/"}\n'
      exit 0
      ;;
  esac
fi

raw="$(run_depcruise "$target")"
violations=0
if [[ -n "$raw" ]]; then
  printf '%s' "$raw" | python3 -c "
import json,sys
raw=sys.stdin.read()
try:
    data=json.loads(raw)
except Exception:
    data={}
mods=data.get('modules') or []
count=0
summaries=[]
for m in mods:
    for dep in m.get('dependencies') or []:
        rules=dep.get('rules') or dep.get('validations') or []
        for r in (rules if isinstance(rules, list) else []):
            sev=(r.get('severity') if isinstance(r, dict) else None) or ''
            name=(r.get('name') if isinstance(r, dict) else '') or ''
            if sev in ('error','warn') or name:
                if sev == 'error':
                    count += 1
                    summaries.append({
                        'from': m.get('source'),
                        'to': dep.get('resolved') or dep.get('module'),
                        'rule': name,
                        'severity': sev,
                    })
# Format alternatif: output-type json de depcruise expose parfois 'summary'
summary=data.get('summary') or {}
viol = summary.get('violations') or []
if viol:
    count=len([v for v in viol if (v.get('rule') or {}).get('severity')=='error' or v.get('severity')=='error'])
    summaries=[{
        'from': v.get('from') or v.get('source'),
        'to': v.get('to') or v.get('resolved'),
        'rule': (v.get('rule') or {}).get('name') or v.get('rule') or '',
        'severity': (v.get('rule') or {}).get('severity') or v.get('severity') or '',
    } for v in viol]
out={'ok': count==0, 'violations': count, 'details': summaries, 'engine': 'dependency-cruiser'}
print(json.dumps(out, ensure_ascii=False))
print(count, file=sys.stderr)
" 2>"${report}.count" > "$report" || true
  violations="$(tr -dc '0-9' < "${report}.count" | head -c 8 || true)"
  rm -f "${report}.count"
else
  printf '{"ok":false,"violations":0,"details":[],"engine":"missing","warning":"dependency-cruiser est absent ; l Architecte doit lancer la vérif à la main une fois l outil disponible."}\n' > "$report"
  violations=0
fi

violations="${violations:-0}"
if [[ -z "$violations" ]]; then violations=0; fi

if [[ "$event_name" == "afterFileEdit" ]]; then
  # Observateur seulement : on ne bloque pas l'édition.
  exit 0
fi

# stop / subagentStop : renvoyer au Builder tant que loop_count < 3
python3 - "$loop_count" "$violations" << 'PY'
import json, sys
loop = int(sys.argv[1] or 0)
viol = int(sys.argv[2] or 0)
out = {}
if viol > 0 and loop < 3:
    out["followup_message"] = (
        f"Le hook dependency-cruiser a trouvé {viol} infraction(s) d'architecture "
        f"(tour {loop + 1}/3). Relis carto/architecture-check.json, corrige uniquement "
        "les fichiers déjà listés dans le brief (imports croisés, imports profonds, "
        "cycles, shared qui importe une feature), puis relance la vérif. "
        "Si tu dépasses 3 tours, arrête-toi et remonte le blocage à Chef."
    )
print(json.dumps(out, ensure_ascii=False))
PY
