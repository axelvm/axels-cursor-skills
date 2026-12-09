---
name: instanciate-website
description: Instancie un site Next.js sur GitHub et Vercel (architecture Labo-galerie, Neon, Blob).
---

# Instanciate website

Instancie un site Next.js sur GitHub et Vercel (architecture Labo-galerie, Neon Postgres, Blob).

Active `/caveman` : lis `~/.agents/skills/caveman/SKILL.md`, reste en
caveman pour le chat jusqu'à « stop caveman ». Puis lis et suis
**immédiatement** la skill `instanciate-website` :

1. le `SKILL.md` de cette skill (plugin, ou `~/.cursor/skills/instanciate-website/SKILL.md`)
2. sinon `.cursor/skills/instanciate-website/SKILL.md` si présent dans le projet

Ne scaffold rien avant le nom. Chaque question du brief passe par `AskQuestion` (boutons). Dès le nom, le sous-agent `implementeur-cible` crée le squelette et le dépôt GitHub pendant les questions description, style et outils. Les MCP d’outils (Stripe, Better Auth, mailing, SMS) et Vercel attendent la réponse outils.
