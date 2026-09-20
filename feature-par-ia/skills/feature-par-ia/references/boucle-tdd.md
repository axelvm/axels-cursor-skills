# TDD et boucle de build

S'applique à **une étape** déjà validée (GATE_FUNC passé, tests
automatisés E2E/intégration déjà posés).

## Détecter le runner

Dans cet ordre, sans en inventer un second si le premier existe :

1. Scripts du `package.json` : `test`, `test:unit`, `test:e2e`, `build`.
2. `pytest` / `uv run pytest` si Python.
3. `cargo test` si Rust.
4. `go test ./...` si Go.
5. Autre runner déjà documenté dans le README.

Consigne les commandes exactes dans `status.yaml` (`commands.build`,
`commands.unit`, `commands.integration`) dès TDD_SCAFFOLD.

Si aucun runner n'existe, **demande** à l'utilisateur lequel utiliser
avant d'en installer un. Ne flip pas un framework de test tout seul.

## TDD_SCAFFOLD — fichiers de logique

- Crée uniquement les modules nécessaires à **cette étape**.
- Exports publics stables (fonctions, types d'entrée/sortie métier).
- Corps des fonctions : `throw new Error("not implemented")` (ou
  équivalent). Pas de `return true` de complaisance.
- Respecte l'architecture déjà là (dossiers, naming, couche domaine
  vs UI). N'introduis pas une nouvelle couche « parce que TDD ».
- Note chaque chemin dans `status.yaml` → `logic_files`.

## TDD_SCAFFOLD — tests unitaires

- Un fichier de TU par fichier de logique, selon la convention du repo
  (`foo.ts` → `foo.test.ts`, `test_foo.py`, `foo_test.go`, …).
- Chaque cas a le **commentaire fonctionnel** décrit dans
  [tests-fonctionnels.md](tests-fonctionnels.md).
- Les assertions parlent du comportement (erreur métier, nouvel état),
  pas de l'appel à un mock interne, sauf si ce mock **est** le contrat
  (port, gateway).
- Les TU doivent **échouer** à ce stade (stubs). Si un TU passe déjà,
  le stub en fait trop : retire le métier.
- Branche la 4ᵉ partie du document de feature (tableau par fichier).

## GATE_TU

Montre un tableau :

| Fichier logique | Fichier TU | Titres des tests |
| --- | --- | --- |

Attends la validation. Zéro implémentation dans ce tour.

## LOOP_BUILD

Ordre **strict** à chaque itération :

```text
implémenter le delta
  → BUILD
  → TU de l'étape (éventuellement toute la suite unitaire si c'est
     le seul moyen propre dans ce repo)
  → tests d'intégration / E2E automatisés de l'étape
```

### Build invalide

- Affiche l'erreur compilateur / bundler.
- Corrige le typage, les imports, la config **de l'étape**.
- Ne « répare » pas en élargissant le périmètre.

### TU invalides

- Lis le nom du test + l'assertion.
- Corrige le **code de production**, pas le test, sauf si le test
  contredit un test fonctionnel **déjà validé** (alors le TU a tort :
  aligne-le et dis-le).
- Si deux tests validés se contredisent : **stop**, pose la question.

### Intégration / E2E invalides

- Distingue : métier faux vs harness (mauvais sélecteur, mauvaise URL,
  app pas démarrée).
- Harness : corrige le test automatisé, pas le document fonctionnel.
- Métier faux : corrige le code.
- Si le test automatisé exige un comportement **absent** du document
  validé : **stop**, pose la question. N'élargis pas en silence.

### Questions nécessaires

Pose une question (et stop la boucle) quand :

- deux règles métier incompatibles
- une donnée obligatoire n'existe nulle part (auth, tarif, identifiant)
- un test E2E a besoin d'une UI / d'une API que le découpage ne
  prévoyait pas

Ne pose pas de question pour une erreur de typage évidente.

### Plafond

8 itérations build → tests. Au 9ᵉ échec : stop, résumé des erreurs
persistantes, options, attente utilisateur.

### Succès

1. Build vert, TU verts, intégration/E2E de l'étape verts.
2. Étape `done` dans `status.yaml`.
3. Recap TU du document à jour (chemins définitifs).
4. Message court : ce qui passe, chemins, étape suivante.
5. Enchaîne FUNC_DOC de l'étape N+1 **dans un nouveau tour** si
   l'utilisateur n'a pas demandé de s'arrêter. Si N+1 existe, tu peux
   rédiger les tests fonctionnels de N+1 tout de suite, puis GATE_FUNC.

Ne saute pas GATE_FUNC de N+1 sous prétexte que N est vert.
