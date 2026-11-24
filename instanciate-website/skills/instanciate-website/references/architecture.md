# Architecture du projet

Ce fichier est recopié dans le nouveau dépôt sous `ARCHITECTURE.md`.

## Structure des dossiers

```
repositories/
  ├── client/          # fetch vers /api/* — uniquement depuis les hooks
  └── server/          # Prisma — uniquement depuis les services

services/              # formatage, validation, règles, session
hooks/                 # état React, appelle repositories/client
app/api/               # routes HTTP, appellent les services
lib/                   # db, auth, accès transverse
components/            # UI
styles/                # tokens et CSS global
prisma/                # schema + migrations
```

Alias TypeScript : `@/*` pointe sur la racine du projet.

## Flux de données

```
Composant
  → Hook
  → repositories/client (fetch /api/*)
  → app/api/*/route.ts
  → services
  → repositories/server (Prisma)
  → PostgreSQL (DATABASE_URL)
```

Les fichiers vont dans `@vercel/blob` via `BLOB_READ_WRITE_TOKEN`. Jamais dans Postgres.

## Règles

### repositories/client

- Appels HTTP vers `/api/*` seulement.
- Aucun Prisma, aucun service, aucune règle métier.

### repositories/server

- Requêtes Prisma seulement.
- Pas de formatage, pas de validation métier, pas de session.

### services

- Seul endroit pour la logique métier et la session.
- Appelle `repositories/server`. N’appelle pas Prisma directement.

### hooks

- État React (`useState`, `useTransition`, erreurs, chargement).
- Appelle `repositories/client`. Pas de `fetch` direct dans le hook ni dans le composant.

### routes API

- Vérifie l’accès, appelle le service, renvoie la réponse HTTP.
- N’embarque pas la règle métier.

## Noms

Une fonction se nomme par l’action (verbe + objet) : `readHomePageContent`, `createUploadTarget`. Pas `layout`, `data`, `handle`.

Le commentaire au-dessus décrit cette action. Les paramètres portent un rôle lisible (`artworkFile`, `sessionUser`).

Préfixes : `calculate*` / `compute*` dérive une valeur ; `create*` / `assemble*` / `build*` construit ; `read*` lit ; `add*` / `join*` modifie un buffer ; `dispose*` / `unmount*` libère.

## Nouvelle feature

1. `repositories/server/<Entité>Repository.ts`
2. `services/<Entité>Service.ts`
3. `app/api/<entité>/route.ts`
4. `repositories/client/<Entité>Repository.ts`
5. `hooks/use<Entité>.ts`
6. Le composant n’importe que le hook.

## Auth et données

- Prisma, client paresseux dans `lib/db.ts` : `DATABASE_URL` n’est pas exigée à l’import (le build Next peut tourner avant la variable).
- better-auth, PostgreSQL. Google n’est branché que si `GOOGLE_CLIENT_ID` et `GOOGLE_CLIENT_SECRET` sont définis.
- `BETTER_AUTH_SECRET` (ou `AUTH_SECRET`) et `BETTER_AUTH_URL` viennent de l’environnement. Pas de secret en dur dans le dépôt.
