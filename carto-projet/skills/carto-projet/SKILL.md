---
name: carto-projet
description: Cartographier un projet en économisant les tokens (graphe calculé sans IA, puis /docs, puis tests E2E, code source seulement en dernier recours). À utiliser avant un refactoring feature-driven, pour produire carto/graph.json, carto/graph.mmd et carto/features.md, ou pour mettre à jour une carto existante en mode incrémental.
---

# Cartographie de projet

Skill satellite de `refactor-feature-driven`. Elle produit une cartographie compacte pour que l'IA lise un résumé, pas le dépôt entier. Lecture seule : aucun commit, aucun push, aucun merge, aucune publication.

## Quand l'utiliser

- Avant de découper un projet en features, ou quand Chef demande une carto, un graphe, ou un `features.md`.
- Pour mettre à jour une carto déjà versionnée après des changements (mode incrémental).
- Depuis le Cartographe de `refactor-feature-driven`, étape 1 et étape 4.

## Objectif

Obtenir, à moindre coût de tokens :

- un graphe d'imports, de cycles et d'exports, calculé par un script, sans modèle ;
- un découpage proposé en features (dossiers de routes, entités, dossiers `features/` déjà présents) ;
- la détection du code partagé (fortement importé) et des cycles ;
- un livrable `carto/features.md` prêt à être soumis à Chef par l'orchestrateur via `AskQuestion` (voir `refactor-feature-driven`, section Points de validation).

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. `AskQuestion` : phrases complètes.

Le graphe script est le premier levier. En plus :

1. **Doute source** (étape d) : sous-agent `explorateur-lecture-seule`
   (section Sous-agents), contrat `caveman-explore`
   (`chemin:START-END  raison`). Ouvrir ensuite seulement ces plages.
   Si `cavecrew` est installé : investigator.
2. Ne pas relire tout `features.md` en incrémental : seulement le diff.
3. Rapport court (nombres + listes). Chat : voix caveman. Hors sujet :
   `caveman-setup`, `caveman-compress`.

## Sous-agents (coût)

Le graphe, la rédaction de `carto/features.md` et la validation restent
dans ce fil (modèle du fil). Seul un doute de code source part en
sous-agent, sur Composer.

Fichier : `.cursor/agents/explorateur-lecture-seule.md`, ou
`~/.cursor/agents/` après `scripts/install.sh`. Invoque-le par le nom.
Ne nomme pas de modèle dans l'appel. Son frontmatter
`model: composer-2.5[fast=false]` est le mécanisme documenté. Pas de
champ `model` sur Task. Un modèle nommé à l'appel peut écraser le
fichier.

Brief fermé : symbole ou question, dossiers autorisés, fichiers
interdits (le reste du dépôt). Compte rendu : 10 lignes maximum,
`chemin:START-END  raison`, plus la liste des fichiers. Un seul
explorateur à la fois. Pas d'`implementeur-cible` : cette skill est
lecture seule sur le code applicatif.

Sous-agent nommé absent : même brief, ligne « modèle non épinglé
(fichier absent) ». Ne pas inventer de champ.

## Ordre de lecture (obligatoire)

Travailler dans cet ordre. Ne pas le sauter.

### (a) Graphe calculé sans IA

Lancer le script de cette skill, depuis la racine du dépôt :

```bash
# depuis la racine du projet à cartographier
/chemin/vers/cursor-skills/carto-projet/scripts/carto.sh --root .

# mise à jour incrémentale (git diff + carto/graph.json déjà présent)
/chemin/vers/cursor-skills/carto-projet/scripts/carto.sh --root . --incremental
```

Le script écrit `carto/graph.json` et `carto/graph.mmd`. Il utilise, s'ils sont déjà installés dans le projet :

- `dependency-cruiser` ou `madge` pour les imports et les cycles ;
- `ts-morph` pour les exports, les routes Next.js, les modèles Prisma et les appels API.

S'ils sont absents, un moteur intégré (analyse statique en Node, sans installation) produit le même livrable. Ne pas installer de paquet pour « améliorer » la carto, sauf bouton `AskQuestion` d'accord de Chef.

Ensuite, **lire le graphe et le schéma Mermaid**, pas les sources.

### (b) Documentation du projet

Lire `/docs` en priorité (README, ADR, guides). Compléter avec le README racine s'il existe. En tirer le vocabulaire métier, les parcours décrits, les décisions d'architecture déjà tranchées.

### (c) Tests E2E

Lire les tests E2E (Playwright, Cypress, dossiers `e2e/`, `tests/e2e/`, `*.spec.ts` de bout en bout) pour reconstituer les parcours utilisateur : nom du test, routes visitées, actions, feature probable. Le script a déjà listé les fichiers E2E et, si possible, les titres de tests : partir de cette liste.

### (d) Code source, seulement pour lever un doute

N'ouvrir un fichier source que si le graphe, la doc ou les E2E ne permettent pas de conclure (appartenance d'un fichier, contrat d'une API, ambiguïté de cycle). D'abord `explorateur-lecture-seule` (contrat `caveman-explore`), puis lire seulement les plages citées. Noter chaque fichier ouvert dans `carto/features.md` (section « Fichiers source ouverts ») et dans le rapport. Pas de recherche récursive sur tout le dépôt.

### Repli s'il n'y a ni `/docs` ni E2E

Le signaler en tête de `carto/features.md` et dans le rapport (confiance abaissée). Enchaîner alors :

1. tests unitaires et d'intégration (`*.test.ts`, `*.spec.ts` hors E2E) ;
2. routes (App Router, Pages Router, handlers `app/api` ou `pages/api`) ;
3. modèles Prisma et appels API déjà extraits par le script.

Ne pas prétendre à une confiance haute dans ce cas.

## Ce que le script détecte déjà

- Fichiers TS/JS, imports, exports, cycles (composantes fortement connexes).
- Routes Next.js (`app/**/page.tsx`, `layout`, `route.ts`, `pages/**`, `pages/api/**`).
- Modèles et enums Prisma (`schema.prisma`).
- Appels API visibles (`fetch`, `axios`, `ky`, `ofetch`, chemins `/api/...`).
- Regroupement proposé : dossiers `features/` s'ils existent, sinon premier segment des routes, sinon entités Prisma proches.
- Code partagé : fichiers déjà sous `shared/`, ou importés par au moins deux features proposées.
- Mode incrémental : `git diff` par rapport au commit enregistré dans `carto/graph.json`, rescan des fichiers touchés, fusion dans le graphe.

L'agent enrichit ce matériau (buts, parcours, confiance, zones floues). Il ne recalcule pas le graphe à la main.

## Livrable `carto/features.md`

Le script pose un squelette. L'agent le complète, sans inventer un parcours qui n'apparaît ni dans la doc ni dans les tests.

Pour chaque feature :

| Champ | Contenu |
|---|---|
| But | Unité de valeur pour l'utilisateur, en une ou deux phrases |
| Parcours E2E | Noms des tests et scénarios, ou « aucun E2E » |
| Fichiers | Liste fermée, issue du graphe |
| Routes et entités | Chemins d'URL, modèles Prisma, ressources API |
| Dépendances | Features voisines (à casser ou à séquencer), usage de `shared/` |
| Niveau de confiance | haute / moyenne / basse, avec justification courte |
| Zones floues | Doutes, fichiers partagés non extraits, cycles, doc manquante |

Ajouter aussi, en tête ou en fin de fichier :

- les cycles restants, avec les fichiers impliqués ;
- le code candidat `shared/` (fortement importé) ;
- les zones qui se chevauchent (à traiter en séquentiel dans `refactor-feature-driven`) ;
- les fichiers source ouverts par l'agent ;
- l'avertissement de repli s'il n'y a ni docs ni E2E.

## Mode incrémental

Si `carto/graph.json` existe et que le dépôt est un git :

- relancer `carto.sh --incremental` ;
- le script ne relit en entier que les fichiers apparus dans `git diff` (commit de base enregistré, plus le travail non commité) ;
- l'agent ne relit que le diff de carto et les features impactées, pas tout `features.md`.

Si le diff est trop large (par ex. plus de 40 % des fichiers) ou si le commit de base a disparu, faire une carto complète et le signaler.

Versionner le dossier `carto/` avec le projet quand Chef l'accepte, pour que les agents suivants partent de là.

## Règles

- Lecture seule. Pas de modification du code applicatif, pas d'installation de dépendances, pas de merge, pas de force-push, pas de publication.
- Brief court, périmètre = le dépôt demandé. Interdiction d'explorer large.
- Le découpage proposé n'est pas exécutoire tant que Chef ne l'a pas validé via `AskQuestion`. Cette skill est lecture seule : le Cartographe (sous-agent) ne parle pas à Chef et ne demande aucune validation en texte libre. C'est l'orchestrateur de `refactor-feature-driven` qui pose la question. Si cette skill est utilisée **seule**, l'agent appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "valider-decoupage",
      "prompt": "Valides-tu le découpage en features proposé dans carto/features.md ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "modifier", "label": "Modifier le découpage" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

  Repli si l'outil est absent : liste numérotée, ne pas décider à la place de Chef.
- Ne pas connecter ni installer d'outil de graphe externe (Graphify ou autre) pour cette skill. Le script local suffit.

## Rapport

- Commande lancée et moteur utilisé (`builtin`, `dependency-cruiser`, `madge`, `ts-morph`), d'après `carto/graph.json`.
- Nombre de features proposées, cycles, candidats `shared/`.
- Présence ou absence de `/docs` et d'E2E, et si le repli a été activé.
- Fichiers source ouverts (liste exacte).
- Zones floues à faire trancher par Chef : les lister dans le rapport remis à l'orchestrateur, qui pose alors `AskQuestion`. Ne jamais les demander en texte libre.
