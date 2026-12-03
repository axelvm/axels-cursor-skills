# Provisionner GitHub, Vercel, Neon et Blob

Lis les skills `vercel-cli` et `vercel-storage` si elles sont installées, puis
`vercel <commande> --help` avant un flag incertain. Ne recolle pas de secret
dans le chat, le commit, ni les logs.

## Prérequis

```bash
gh auth status
vercel whoami
```

Si l’un des deux échoue, arrête-toi et demande la connexion (`gh auth login`,
`vercel login`). Ne crée pas un dépôt Cursor (`origin`) à la place de GitHub.

Équipe Vercel : `vercel teams ls`. Une seule équipe → celle-là. Plusieurs →
demande laquelle avant de créer le projet.

## GitHub

Le sous-agent du brief a en général déjà créé le dépôt et le remote
`origin`. Si `git remote -v` montre ce dépôt, ne relance pas `gh repo create`.
Pousse seulement les commits pas encore sur `origin`.

Sinon, depuis le dossier du site, après le commit initial (lockfile inclus,
`.env*` et `.vercel/` ignorés) :

```bash
gh repo create <slug> --private --source=. --remote=origin --push
```

Dépôt public seulement si le développeur l’a demandé : `--public`.
Organisation : `gh repo create <org>/<slug> …`.
Nom déjà pris : suffixe un mot (`-site`), une fois, puis demande.

## Projet Vercel relié à GitHub

```bash
vercel project inspect --non-interactive
```

S’il n’y a pas de projet lié :

```bash
vercel project add <slug> --scope <team>
vercel link --yes --scope <team> --project <slug>
vercel git connect
```

Le premier déploiement doit pouvoir réussir **sans** `DATABASE_URL` : le script
de build saute `prisma migrate deploy` tant que la variable est absente.

## Neon Postgres

À lancer **après** le link, dans le dossier du site :

```bash
vercel integration guide neon
vercel integration add neon --no-claim --scope <team>
```

Ça crée la base. Si la CLI exige une validation dans le navigateur, ouvre-la
(`vercel integration open neon`) et attends le développeur. Ne relance pas
`add` si la base existe déjà : un second passage peut créer une seconde base.

Ne saisis pas `DATABASE_URL` toi-même. Si l’intégration l’a injectée, laisse-la.
Si elle est absente de `vercel env ls`, elle reste dans la liste finale.

## Blob

Store public (médias du site) :

```bash
vercel blob --help
vercel blob create-store <slug>-blob
```

Relie le store au projet si la commande ne le fait pas toute seule. Ne copie
pas le token dans le dépôt. S’il apparaît dans `vercel env ls` sous
`BLOB_READ_WRITE_TOKEN`, ne le redemande pas.

## Secrets que la skill pose

Uniquement ceux-ci, sans les afficher :

```bash
BETTER_AUTH_SECRET="$(node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))")"
printf "%s" "$BETTER_AUTH_SECRET" | vercel env add BETTER_AUTH_SECRET production
printf "%s" "$BETTER_AUTH_SECRET" | vercel env add BETTER_AUTH_SECRET preview
printf "%s" "$BETTER_AUTH_SECRET" | vercel env add BETTER_AUTH_SECRET development
unset BETTER_AUTH_SECRET
```

Puis `BETTER_AUTH_URL` et `NEXT_PUBLIC_APP_URL` = URL de production Vercel
(`https://…`), sur production. En preview, Vercel fournit `VERCEL_URL` ;
ne force pas l’URL de production sur preview.

## Interdit

- `vercel env pull` commité, ou un `.env.local` poussé sur GitHub.
- Créer `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`.
- Inventer une `DATABASE_URL`.
- `git push --force`.
