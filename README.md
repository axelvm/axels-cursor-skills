# axels-cursor-skills

Dépôt des skills et commandes Cursor personnelles. Un plugin par workflow, installable partout : sur tes machines, via le marketplace Cursor, ou copié dans un projet.

## Plugins

| Plugin | Slash | Rôle |
| --- | --- | --- |
| [`feature-par-ia`](feature-par-ia/) | `/feature-par-ia` | Feature de bout en bout en TDD + docs Obsidian |
| [`design-with-ai`](design-with-ai/) | `/design-with-ai` | Design (inspiration / création) → Figma → plan → code |
| [`synthese-etudes`](synthese-etudes/) | `/synthese-etudes` | Études officielles (science, médecine, politique) → notes Obsidian |
| [`instanciate-website`](instanciate-website/) | `/instanciate-website` | Site Next.js sur GitHub et Vercel (architecture Labo-galerie, Neon, Blob) |
| [`refactor-feature-driven`](refactor-feature-driven/) | `/refactor-feature-driven` | Refactoring feature-driven en sous-agents parallèles, une branche et un flag par feature |
| [`carto-projet`](carto-projet/) | `/carto-projet` | Cartographie d'un projet en features (graphe sans IA, docs, E2E) |
| [`modelisation-3d-fdm`](modelisation-3d-fdm/) | `/modelisation-3d-fdm` | Modèle FDM → Blender/Fusion 360 → STL/3MF + contrôles + plan PDF |

Les documents produits vont toujours dans **le projet courant** (`docs/features/…`, `docs/designs/…`, `docs/etudes/…`, `docs/modeles-3d/…`), jamais dans ce dépôt. `instanciate-website` crée le site dans `~/dev/<slug>`.

Tokens : à l’invocation, chaque skill active `/caveman` (lis `~/.agents/skills/caveman/SKILL.md`, chat terse jusqu’à « stop caveman »). Localiser le code via `Task` `explore` (contrat `caveman-explore` : `path:line` seulement) et ne charger que la référence de la phase. Docs/code/commits restent en prose normale. `AskQuestion` en phrases. Pas de `caveman-compress` sur ces fichiers. Si `cavecrew` est installé, l’investigator remplace un dump Explore.

## Install sur tes machines

```bash
git clone <url-github> ~/dev/axels-cursor-skills
cd ~/dev/axels-cursor-skills
./scripts/install.sh
```

Le script crée des liens :

```text
~/.cursor/skills/feature-par-ia       → …/feature-par-ia/skills/feature-par-ia
~/.cursor/skills/design-with-ai       → …/design-with-ai/skills/design-with-ai
~/.cursor/skills/synthese-etudes      → …/synthese-etudes/skills/synthese-etudes
~/.cursor/skills/instanciate-website  → …/instanciate-website/skills/instanciate-website
~/.cursor/skills/refactor-feature-driven → …/refactor-feature-driven/skills/refactor-feature-driven
~/.cursor/skills/carto-projet         → …/carto-projet/skills/carto-projet
~/.cursor/skills/modelisation-3d-fdm  → …/modelisation-3d-fdm/skills/modelisation-3d-fdm
~/.cursor/commands/feature-par-ia.md  → …/feature-par-ia/commands/feature-par-ia.md
~/.cursor/commands/design-with-ai.md  → …/design-with-ai/commands/design-with-ai.md
~/.cursor/commands/synthese-etudes.md → …/synthese-etudes/commands/synthese-etudes.md
~/.cursor/commands/instanciate-website.md → …/instanciate-website/commands/instanciate-website.md
~/.cursor/commands/refactor-feature-driven.md → …/refactor-feature-driven/commands/refactor-feature-driven.md
~/.cursor/commands/carto-projet.md → …/carto-projet/commands/carto-projet.md
~/.cursor/commands/modelisation-3d-fdm.md → …/modelisation-3d-fdm/commands/modelisation-3d-fdm.md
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
