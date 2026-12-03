---
name: carto-projet
description: Cartographie le projet courant en features (graphe sans IA, /docs, E2E) et produit carto/features.md.
---

# Carto projet

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
**immédiatement** la skill `carto-projet` :

1. le `SKILL.md` de cette skill (plugin, ou `~/.cursor/skills/carto-projet/SKILL.md`)
2. sinon `.cursor/skills/carto-projet/SKILL.md` si présent dans le projet

Lecture seule : ne modifie aucun fichier source. Si la skill est utilisée seule, la validation du découpage passe par `AskQuestion` (boutons).
