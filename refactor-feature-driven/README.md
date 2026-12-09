# refactor-feature-driven

Refactoring vers une architecture feature-driven, orchestré en sous-agents : Cartographe (via `carto-projet`), agent Shared (`implementeur-cible`), puis une branche et une preview par feature avec la boucle Builder / Architecte / Fonctionnel (3 tours max, deux features en parallèle au plus). Ancien et nouveau code cohabitent derrière un feature flag (pattern strangler) jusqu'à la PR finale de décommissionnement. Chaque validation de Chef passe par des boutons `AskQuestion`.

- Skill : `skills/refactor-feature-driven/` (schéma Mermaid dans le `SKILL.md`)
- Exemples : `skills/refactor-feature-driven/examples/` (`.dependency-cruiser.js`, `hooks.json`, `check-architecture.sh`)
- Commande : `/refactor-feature-driven`
- Dépend de : [`carto-projet`](../carto-projet/)
