---
name: design-with-ai
description: Conçoit un design (inspiration ou création), documente le suivi, maquette Figma, plan, puis code.
---

# Design with AI

Conçoit un design (inspiration ou création), documente le suivi, maquette Figma, plan, puis code.

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
**immédiatement** la skill `design-with-ai` :

1. le `SKILL.md` de cette skill (plugin, ou `~/.cursor/skills/design-with-ai/SKILL.md`)
2. sinon `.cursor/skills/design-with-ai/SKILL.md` si présent dans le projet

Ne saute aucune gate. Chaque validation passe par `AskQuestion` (boutons), jamais en texte libre. Si `docs/designs/*/status.yaml` existe, reprends à `phase`.
