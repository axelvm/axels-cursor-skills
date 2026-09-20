# axels-cursor-skills

Dépôt des skills et commandes Cursor personnelles. Un plugin par workflow, installable partout : sur tes machines, via le marketplace Cursor, ou copié dans un projet.

## Plugins

| Plugin | Slash | Rôle |
| --- | --- | --- |
| [`feature-par-ia`](feature-par-ia/) | `/feature-par-ia` | Feature de bout en bout en TDD + docs Obsidian |
| [`design-with-ai`](design-with-ai/) | `/design-with-ai` | Design (inspiration / création) → Figma → plan → code |

Les documents produits vont toujours dans **le projet courant** (`docs/features/…`, `docs/designs/…`), jamais dans ce dépôt.

## Install sur tes machines

```bash
git clone <url-github> ~/dev/axels-cursor-skills
cd ~/dev/axels-cursor-skills
./scripts/install.sh
```

Le script crée des liens :

```text
~/.cursor/skills/feature-par-ia      → …/feature-par-ia/skills/feature-par-ia
~/.cursor/skills/design-with-ai      → …/design-with-ai/skills/design-with-ai
~/.cursor/commands/feature-par-ia.md → …/feature-par-ia/commands/feature-par-ia.md
~/.cursor/commands/design-with-ai.md → …/design-with-ai/commands/design-with-ai.md
```

Un fichier déjà présent est déplacé vers `~/.cursor/skill-backups/` avant le lien. Relance `./scripts/install.sh` après un `git pull` : les liens restent valides.

Cloud Agents : Settings → Agents → **Sync Skills for Cloud Agents** (copie `~/.cursor/skills/`).

## Install ailleurs (collègue ou un projet)

1. Pousse ce dépôt sur GitHub.
2. Dans Cursor : **Customize → From GitHub Repository**, colle l’URL.
3. Installe le plugin en scope **User** (partout) ou **Project** (ce repo seulement).

Équipe (plan Teams) : Dashboard → Plugins & MCPs → Import from Repo.

## Figer une skill dans un repo d’app

Copie le dossier `skills/<name>/` vers `.cursor/skills/<name>/` du projet. Les teammates l’auront au `git clone`, sans installer le plugin.

## Ajouter un plugin

1. Crée `<nom>/.cursor-plugin/plugin.json`, `skills/<nom>/SKILL.md`, éventuellement `commands/<nom>.md`.
2. Ajoute une entrée dans [`.cursor-plugin/marketplace.json`](.cursor-plugin/marketplace.json).
3. Relance `./scripts/install.sh`.
