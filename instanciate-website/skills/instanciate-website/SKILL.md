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
les variables d’environnement encore absentes (base, Google, outils choisis).

Le site ne se crée **pas** dans ce dépôt de skills. Rien avant le **nom**.
Le squelette et le dépôt GitHub partent ensuite, pendant les questions
suivantes. Les SDK tiers, leurs MCP, Vercel, Neon et Blob attendent la
réponse **outils**.

Lis ce fichier, puis seulement la référence de l’étape en cours :

| Étape | Fichier |
| --- | --- |
| Outils choisis (Stripe, auth, mail, SMS) | [references/outils-externes.md](references/outils-externes.md) |
| Dossiers, Prisma, auth, noms | [references/architecture.md](references/architecture.md) |
| Vercel, Neon, Blob (GitHub déjà créé) | [references/provisioning.md](references/provisioning.md) |

Modèles : [assets/schema.prisma](assets/schema.prisma),
[assets/env.example](assets/env.example).

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. Compte-rendu final et fichiers du nouveau site : prose
normale. `AskQuestion` : phrases complètes.

1. Une référence à la fois (`outils-externes`, `architecture`, `provisioning`).
2. Le sous-agent `implementeur-cible` ne ramène pas le log
   `create-next-app` : 10 lignes, chemins créés + remote GitHub.
3. MCP : inspecter le namespace, n'appeler que les outils de l'étape.
4. Chat : voix caveman. Hors sujet : `caveman-setup`, `caveman-compress`.

## Brief — une question, puis stop

Chaque question du brief passe par `AskQuestion` (boutons), jamais en
texte libre dans le chat. Pose **une** question, en français, puis
termine le tour. N’invente rien. Le rappel développeur est dans le
README du plugin.

Ordre :

1. **Nom** — prompt : nom du projet (dépôt GitHub et projet Vercel).
   Options : slug proposé s’il est évident, « Privé dans ~/dev/<slug> »,
   « Public », « Autre » (org, dossier, nom).
2. **Description** — prompt : à qui, quoi, page d’accueil, langue.
   Options concrètes si le brief en donne, plus « Autre ».
3. **Style** — prompt : couleurs, ambiance, ou URLs de rythme (pas une
   copie). Options : « Couleurs précises », « Ambiance », « URLs »,
   « Autre ».
4. **Outils** — `allowMultiple: true` :

```json
{
  "questions": [
    {
      "id": "outils",
      "prompt": "Quels outils externes brancher ?",
      "options": [
        { "id": "stripe", "label": "Stripe" },
        { "id": "better-auth", "label": "Better Auth (au-delà de Google)" },
        { "id": "mailing", "label": "API de mailing" },
        { "id": "sms", "label": "API de SMS" },
        { "id": "aucun", "label": "Aucun" }
      ],
      "allowMultiple": true
    }
  ]
}
```

Le fournisseur mail ou SMS se précise au tour suivant via `AskQuestion`
(fournisseurs connus + « Autre »). Sans fournisseur nommé, redemande
avant d’installer.

Si `AskQuestion` est absent : stop, mêmes choix en liste numérotée.

Dépôt **privé** par défaut. `<slug>` : minuscules, chiffres, tirets.

## Sous-agent, en parallèle des questions

Dès que tu poses la question 2, 3 ou 4, **un** sous-agent
`implementeur-cible` avance avec les réponses déjà là. Tu ne l’attends
pas pour poser la question (`run_in_background` true). Tu ne lances pas
un second sous-agent sur le même dossier.

Invoque-le par son nom. Ne nomme pas de modèle dans l'appel : son
fichier `.cursor/agents/implementeur-cible.md` (ou `~/.cursor/agents/`
après `scripts/install.sh`) fixe `model: composer-2.5[fast=false]`.
Pas de champ `model` sur l'appel. Un modèle nommé à l'appel peut
écraser le fichier. Le fil principal garde les questions, les MCP et
Vercel.

S’il a fini, `resume` avec la suite. S’il tourne encore, laisse-le.
S’il n’est pas disponible : même brief, sans champ `model`, et une
ligne « modèle non épinglé (fichier absent) ».

| Déjà connu | Il fait |
| --- | --- |
| Nom | Dossier, squelette (section suivante), commit, dépôt GitHub. Pas Vercel. La page create-next-app reste tant que la description manque. |
| Description | `app/page.tsx` (textes du brief, langue du brief). |
| Style | `styles/globals.css` et l’import dans `app/layout.tsx`. |
| Outils | Rien. Ce n’est pas lui. |

Brief fermé : chemin absolu, slug, privé ou public, organisation,
réponses déjà reçues, fichiers de skill à lire (`architecture.md`,
`assets/`). Fichiers autorisés : ce dossier seulement. Fichiers
interdits : ce dépôt de skills et tout autre projet. Pas d'exploration
hors du dossier. Commandes git autorisées : le commit du squelette et
la création du dépôt GitHub, rien d'autre. Interdit dans ce prompt :
MCP Stripe ou mail, `vercel`, Neon, Blob, secrets.

Compte rendu : 10 lignes maximum. Chemins créés, remote GitHub, ce qui
reste. Pas le log `create-next-app`.

Quand la réponse **outils** arrive : attends la fin de ce sous-agent, lis
[references/outils-externes.md](references/outils-externes.md), appelle les
MCP, puis seulement alors Vercel, Neon et Blob.

## Où écrire

- Dossier vide dont le nom est déjà le slug → l’utiliser.
- Sinon créer `~/dev/<slug>`.
- Le dossier existait déjà, non vide, ou avec un remote, **avant** ce run → stop.
- Le dossier que ce run vient de créer : le sous-agent continue dessus (page, puis style).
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
  Pas d’e-mail / mot de passe dans le squelette (pas de Resend ici). La
  réponse outils peut l’ajouter ensuite, via la skill `auth`.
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

## Outils, build, puis cloud

Le sous-agent a fait le commit et GitHub. Ne recrée pas le dépôt.

Après la réponse outils et la fin du sous-agent : suis
[references/outils-externes.md](references/outils-externes.md), puis
`npm run build` en local **avant** le prochain push (sans `DATABASE_URL`).
Corrige jusqu’au vert. Ne pousse pas un build cassé.

Puis [references/provisioning.md](references/provisioning.md) à partir du
projet Vercel (le dépôt GitHub existe déjà) : Neon, Blob,
`BETTER_AUTH_SECRET` et les URL d’app.

## Compte-rendu

Donne les URLs GitHub et Vercel, le chemin local, et la palette retenue.

Phrase de fin, avec les noms exacts encore absents de `vercel env ls` :

Il ne reste qu’à créer les variables d’environnement :

- base de données : `DATABASE_URL` (URL pooler Neon pour Prisma), si
  l’intégration ne l’a pas déjà posée ;
- Google : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` ;
- chaque clé des outils choisis (Stripe, mailing, SMS) encore absente,
  sous le nom posé dans `.env.example`.

Si `BLOB_READ_WRITE_TOKEN` manque aussi, ajoute-le à cette liste. Ne le
liste pas s’il est déjà là. Ne montre aucune valeur.
