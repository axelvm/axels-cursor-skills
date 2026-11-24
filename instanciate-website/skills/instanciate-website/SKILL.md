---
name: instanciate-website
description: >-
  Instancie un site Next.js sur GitHub et Vercel avec l’architecture
  Labo-galerie, une base Neon Postgres et un Blob store Vercel. Use when
  the user asks to instantiate a website, scaffold a Next.js project like
  Labo-galerie, or invoke /instanciate-website; when they say "instancie
  un site", "nouveau site Next", "instanciate-website", or "crée le projet
  sur GitHub et Vercel".
---

# Instanciate website

Crée un projet Next.js prêt à coder, poussé sur GitHub et déployé sur Vercel.
La base Neon et le Blob store existent. Le développeur n’a plus qu’à créer
les variables d’environnement base de données et Google.

Ne commence aucun fichier avant le brief. Le site ne se crée **pas** dans
ce dépôt de skills.

Lis ce fichier, puis seulement la référence de l’étape en cours :

| Étape | Fichier |
| --- | --- |
| Dossiers, Prisma, auth, noms | [references/architecture.md](references/architecture.md) |
| GitHub, Vercel, Neon, Blob | [references/provisioning.md](references/provisioning.md) |

Modèles : [assets/schema.prisma](assets/schema.prisma),
[assets/env.example](assets/env.example).

## Brief — stop

Pose **une** question, en français, avec ces trois demandes. N’invente rien.

1. **Nom** du projet (dépôt GitHub et projet Vercel).
2. **Description brève** du site, pour écrire la page d’accueil.
3. **Style** : couleurs, ambiance, ou URLs de sites de référence.

Dépôt **privé** par défaut. Le développeur le dit dans la même réponse s’il
le veut public. Dossier cible : `~/dev/<slug>`, sauf s’il donne un autre
chemin vide.

`<slug>` : minuscules, chiffres, tirets. Pas d’espace ni d’underscore.

Attends la réponse. Ensuite enchaîne jusqu’au compte-rendu final.

## Où écrire

- Dossier vide dont le nom est déjà le slug → l’utiliser.
- Sinon créer `~/dev/<slug>`.
- Le dossier existe et n’est pas vide, ou le git a déjà un remote → stop.
- Jamais dans `axels-cursor-skills`, jamais un second remote.

## Squelette

```bash
npx create-next-app@latest <slug> --typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --turbopack --yes
```

Dossier encore absent : lance la commande **dans le parent** (`~/dev`).
Dossier déjà créé et vide : lance-la dedans avec `.` à la place de `<slug>`.
Si le CLI refuse un flag, `create-next-app --help`, puis le jeu non
interactif le plus proche (TypeScript, Tailwind, App Router, npm, alias
`@/*`, pas de `src/`).

Puis, dans le projet :

```bash
npm install @prisma/client @vercel/blob better-auth zod
npm install -D prisma tsx
npx prisma init --datasource-provider postgresql
```

Remplace le schema généré par [assets/schema.prisma](assets/schema.prisma).
Migration initiale **sans** base locale :

```bash
mkdir -p prisma/migrations/0001_init
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/0001_init/migration.sql
```

`prisma/migrations/migration_lock.toml` : `provider = "postgresql"`.

`package.json` :

```json
"build": "prisma generate && node scripts/deploy-database-migrations.mjs && next build",
"db:migrate": "prisma migrate dev",
"db:deploy": "prisma migrate deploy",
"db:generate": "prisma generate"
```

`scripts/deploy-database-migrations.mjs` exécute `prisma migrate deploy`
seulement si `DATABASE_URL` est défini. Sinon il quitte 0. Ainsi le premier
déploiement Vercel reste vert avant la variable.

Copie [references/architecture.md](references/architecture.md) vers
`ARCHITECTURE.md` et [assets/env.example](assets/env.example) vers
`.env.example`. Ajoute `.vercel/` au `.gitignore`.

Si `~/.cursor/rules/noms-fonctions-action.mdc` existe, copie-le dans
`.cursor/rules/` du nouveau projet.

### Couches à poser

- `lib/db.ts` : Prisma paresseux, comme Labo-galerie (`DATABASE_URL` lue au
  premier appel, pas à l’import). Export default.
- `lib/auth.ts` : better-auth, adaptateur Prisma PostgreSQL, Google
  uniquement quand `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sont là.
  `baseURL` = `BETTER_AUTH_URL` ou `NEXT_PUBLIC_APP_URL`. Pas de secret en dur.
  Pas d’e-mail / mot de passe (pas de Resend dans ce squelette).
- `lib/auth-client.ts` : `createAuthClient` depuis `better-auth/react`.
- `app/api/auth/[...all]/route.ts` : `toNextJsHandler(auth)`.
- `app/sign-in/page.tsx` : bouton « Continuer avec Google » qui appelle
  `signIn.social({ provider: "google", callbackURL: "/" })`.
- Dossiers vides versionnés : `repositories/client`, `repositories/server`,
  `services`, `hooks` (un `.gitkeep` chacun).

La page d’accueil ne passe pas par Prisma. Pas de table « contenu ».
Pas de témoignages, prix ou mentions légales inventés.

### Page d’accueil

Écris `app/page.tsx` à partir de la description, dans la langue du brief.

- Titre et meta description tirés du brief.
- Un hero et deux ou trois sections qui correspondent au site décrit.
- Textes réels, pas de lorem.

Style, dans `styles/globals.css` (tokens `--background`, `--foreground`,
`--accent`, fonte), importé par `app/layout.tsx` :

- **Couleurs données** → ces valeurs, en variables.
- **Ambiance** → une palette et une paire de fontes cohérentes. Annonce-les
  dans le compte-rendu.
- **URLs** → ouvre chaque page, retiens rythme, contraste, typographie.
  Ne copie ni le markup, ni le logo, ni les textes.

Pas de thème Labo-galerie par défaut : le brief gagne.

## Git puis cloud

Suis [references/provisioning.md](references/provisioning.md) dans l’ordre :
commit, GitHub, projet Vercel relié au dépôt, Neon, Blob, puis
`BETTER_AUTH_SECRET` et les URL d’app.

Vérifie `npm run build` en local **avant** le push (sans `DATABASE_URL`).
Corrige jusqu’au vert. Ne pousse pas un build cassé.

## Compte-rendu

Donne les URLs GitHub et Vercel, le chemin local, et la palette retenue.

Phrase de fin, avec les noms exacts encore absents de `vercel env ls` :

Il ne reste qu’à créer les variables d’environnement :

- base de données : `DATABASE_URL` (URL pooler Neon pour Prisma), si
  l’intégration ne l’a pas déjà posée ;
- Google : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`.

Si `BLOB_READ_WRITE_TOKEN` manque aussi, ajoute-le à cette liste. Ne le
liste pas s’il est déjà là. Ne montre aucune valeur.
