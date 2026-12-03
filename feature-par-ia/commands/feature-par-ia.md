---
name: feature-par-ia
description: Développe une feature de bout en bout en TDD (document Obsidian, gate TU+TE2E, écriture des tests, build de l'étape).
---

# Feature par IA

Développe une feature de bout en bout en TDD. Pour chaque étape : valider les TU et les TE2E, les écrire, puis builder cette étape. Pas de build complet en fin de feature.

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
**immédiatement** la skill `feature-par-ia` :

1. le `SKILL.md` de cette skill (plugin, ou `~/.cursor/skills/feature-par-ia/SKILL.md`)
2. sinon `.cursor/skills/feature-par-ia/SKILL.md` si présent dans le projet

Ne saute aucune gate. Chaque validation passe par `AskQuestion` (boutons), jamais en texte libre. Si `docs/features/*/status.yaml` existe, reprends à `phase` / `current_step`.
