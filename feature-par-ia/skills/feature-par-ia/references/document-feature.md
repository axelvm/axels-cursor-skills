# Document de feature

Fichier unique : `docs/features/{{featureName}}/{{featureName}}.md`.

Les quatre parties sont **toujours** dans cet ordre. Ne fusionne pas les
sections. Ne les réordonne pas.

Charge [exemple-document.md](exemple-document.md) si tu as un doute de ton.

Template : [../assets/FEATURE.md.template](../assets/FEATURE.md.template).

## 1. Résumé (tout en haut)

Titre H1 = nom fonctionnel lisible, pas le slug.

Puis un H2 `## Résumé` : 5 à 12 lignes, **purement fonctionnel**.

Le résumé doit permettre à quelqu'un qui n'ouvrira jamais le code de
savoir :

- pour qui c'est (acteur)
- quel problème ça règle
- ce que l'utilisateur peut faire
- ce qui est volontairement hors-scope (une courte liste)

Interdit dans le résumé : noms de fichiers, frameworks, tables, endpoints,
librairies, « on va créer un service », « middleware », « Redux ».

Juste après le résumé, deux blocs courts :

### Points principaux

Liste à puces, 3 à 8 points. Chaque point = un comportement observable,
formulé comme une phrase simple.

### Découpage

Liste numérotée des étapes. Chaque étape a un nom et une phrase de
périmètre. Ces étapes sont celles de `status.yaml`.

## 2. Features liées

H2 `## Features liées`.

Parcours `docs/features/*/`. Pour chaque feature réellement couplée :

```markdown
- [[autre-feature]] — lien fonctionnel en une ligne, puis lien code :
  `src/cart/service.ts` importe `getSession()` depuis `src/auth/session.ts`.
```

Règles :

- Wikilink Obsidian obligatoire : `[[slug-de-la-feature]]`.
- Le slug est le nom du dossier / du fichier `.md`, pas le titre H1.
- Dis **en quoi** elles sont liées dans le code (import, type partagé,
  événement, table, contrat). Pas seulement « elles se parlent ».
- Si le lien n'existe pas encore (feature en cours), décris le lien
  **prévu** et précise qu'il n'est pas encore câblé.
- Zéro lien : une seule ligne, `Aucune feature liée identifiée.`
  N'omets jamais la section.

Ne fabrique pas de wikilinks vers des features qui n'ont pas de dossier
dans `docs/features/`.

## 3. Tests fonctionnels E2E

H2 `## Tests fonctionnels E2E`.

Regroupe par étape :

```markdown
### Étape 1 — {{nom de l'étape}}

#### Titre du test
…
```

Chaque test suit [tests-fonctionnels.md](tests-fonctionnels.md).

N'écris les tests d'une étape **qu'après** GATE_DECOUPAGE, et seulement
pour l'étape courante, en phase SPEC. Les étapes suivantes restent vides
jusqu'à leur tour (`_Les tests de cette étape seront rédigés au moment venu._`).

Quand WRITE_TESTS a créé le fichier automatisé, ajoute en italique sous le test :

```markdown
_Automatisé : `tests/e2e/panier-achat/etape-1-ajouter-un-article.test.ts`_
```

## 4. Tests unitaires (vue d'ensemble)

H2 `## Tests unitaires`.

Objectif : voir d'un coup ce qui est couvert unitairement, **par fichier
de logique**, pas par framework.

En SPEC, chaque TU est rédigé au même détail qu'un TE2E, pour être
validé en GATE_TESTS avant tout fichier :

```markdown
### `src/cart/add-item.ts`

#### Refuse un article sans identifiant

- Description : …
  - Input : …
  - Output attendu : …
```

Dès WRITE_TESTS, ajoute sous ce bloc le tableau de recap du fichier
(une ligne par cas, titre fonctionnel = nom du test) :

```markdown
| Test | Comportement couvert |
| --- | --- |
| Refuse un article sans identifiant | rejet si l'identifiant manque |
```

Règles :

- Un H3 par fichier de production prévu (chemin repo).
- Le nom du test = titre fonctionnel (celui du commentaire dans le TU).
- La section est remplie **dès** SPEC. WRITE_TESTS y ajoute le chemin
  du fichier de TU.
- Si aucun TU n'existe encore : `Aucun fichier n'est encore testé unitairement.`

## Fichiers du dossier feature

```text
docs/features/{{featureName}}/
  {{featureName}}.md   # document Obsidian (les 4 parties)
  status.yaml          # machine d'états, ne pas éditer à la main sauf reprise
```

N'ajoute d'autres fichiers dans ce dossier que si l'utilisateur le
demande (schémas, captures). Le protocole n'en a pas besoin.

## `status.yaml`

Source de vérité pour la reprise. Champs minimum :

- `feature` : slug
- `phase` : voir SKILL.md
- `current_step` : entier (1-based) ou `null` avant le découpage validé
- `steps[]` : `id`, `name`, `status` (`pending` | `in_progress` | `done`)
- `automated_tests[]` : chemins
- `unit_test_files[]` : chemins
- `logic_files[]` : chemins des stubs / modules

Ne mets pas de secrets ni de dumps d'erreur dans ce fichier.
