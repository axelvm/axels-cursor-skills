---
name: synthese-etudes
description: Recherche des études officielles (science, médecine, politique) et rédige une synthèse Obsidian.
---

# Synthèse d’études

Recherche des études sur des sources officielles et rédige une synthèse Obsidian dans `docs/etudes/`.

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
**immédiatement** la skill `synthese-etudes` :

1. le `SKILL.md` de cette skill (plugin, ou `~/.cursor/skills/synthese-etudes/SKILL.md`)
2. sinon `.cursor/skills/synthese-etudes/SKILL.md` si présent dans le projet

Si `docs/etudes/*/status.yaml` existe pour le même sujet, reprends (veille ou mise à jour) au lieu de recréer. Les choix (domaine, armer la veille) passent par `AskQuestion` (boutons).
