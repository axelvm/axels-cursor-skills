---
name: modelisation-3d-fdm
description: Conçoit un modèle FDM via Blender ou Fusion 360, le contrôle et produit ses livrables.
---

# Modélisation 3D FDM

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
immédiatement la skill `modelisation-3d-fdm` :

1. `~/.cursor/skills/modelisation-3d-fdm/SKILL.md` si elle est installée ;
2. sinon `.cursor/skills/modelisation-3d-fdm/SKILL.md` dans le projet.

Ne saute aucune gate. Chaque validation passe par `AskQuestion` (boutons),
jamais en texte libre. Si `docs/modeles-3d/*/status.yaml` existe, reprends
exactement à `phase`.
