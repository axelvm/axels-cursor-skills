# Écriture des tests et build de l'étape

S'applique à **une étape** dont les TU et les TE2E viennent d'être
validés (GATE_TESTS passé). Les fichiers de test n'existent pas encore.

## Détecter le runner

Dans cet ordre, sans en inventer un second si le premier existe :

1. Scripts du `package.json` : `test`, `test:unit`, `test:e2e`, et un
   script de build **ciblable** (un paquet, un fichier, un projet de
   l'étape).
2. `pytest` / `uv run pytest` si Python, invoqué sur le fichier de l'étape.
3. `cargo test` si Rust, invoqué sur le paquet de l'étape.
4. `go test` si Go, invoqué sur le paquet de l'étape.
5. Autre runner déjà documenté dans le README, restreint aux fichiers
   de l'étape.

Consigne les commandes exactes dans `status.yaml` (`commands.build`,
`commands.unit`, `commands.integration`) dès WRITE_TESTS. Chaque commande
vise les fichiers de l'étape courante.

Si aucun runner n'existe, **demande** à l'utilisateur lequel utiliser
avant d'en installer un. Ne flip pas un framework de test tout seul.

## WRITE_TESTS — fichiers de logique

- Crée uniquement les modules nécessaires à **cette étape**.
- Exports publics stables (fonctions, types d'entrée/sortie métier).
- Corps des fonctions : `throw new Error("not implemented")` (ou
  équivalent). Pas de `return true` de complaisance.
- Respecte l'architecture déjà là (dossiers, naming, couche domaine
  vs UI). N'introduis pas une nouvelle couche « parce que TDD ».
- Note chaque chemin dans `status.yaml` → `logic_files`.

## WRITE_TESTS — TU et TE2E

- Un fichier de TU par fichier de logique, selon la convention du repo
  (`foo.ts` → `foo.test.ts`, `test_foo.py`, `foo_test.go`, …).
- Chaque cas a le **commentaire fonctionnel** décrit dans
  [tests-fonctionnels.md](tests-fonctionnels.md). Le texte est celui
  validé en GATE_TESTS.
- Les assertions parlent du comportement (erreur métier, nouvel état),
  pas de l'appel à un mock interne, sauf si ce mock **est** le contrat
  (port, gateway).
- Les TE2E automatisés reprennent le titre validé. Un cas documenté,
  un cas automatisé. Ajoute `_Automatisé : \`chemin\`` sous le TE2E
  du document.
- Les TU et les TE2E doivent **échouer** à ce stade (stubs). Si un test
  passe déjà, le stub en fait trop : retire le métier.
- Branche la 4ᵉ partie du document de feature (tableau par fichier,
  chemins définitifs).

Aucun build dans WRITE_TESTS. L'écriture terminée, enchaîne BUILD_STEP.

## BUILD_STEP

Ordre **strict** à chaque itération, périmètre = l'étape courante :

```text
implémenter le delta de l'étape
  → BUILD de l'étape
  → TU de l'étape
  → TE2E automatisés de l'étape
```

Le build de l'étape compile ou typecheck les fichiers de logique et les
tests de cette étape. Prends la commande la plus étroite (fichier,
paquet, projet). Le script `build` global du dépôt ne sert que lorsqu'il
n'existe aucun build plus étroit ; il ne sert alors qu'à vérifier
l'étape en cours.

Les commandes de tests reçoivent les chemins de l'étape
(`commands.unit`, `commands.integration`). Elles ne lancent pas la suite
du dépôt et ne rejouent pas les étapes déjà `done`.

### Build invalide

- Affiche l'erreur compilateur / bundler.
- Corrige le typage, les imports, la config **de l'étape**.
- Reste dans le périmètre de l'étape.

### TU invalides

- Lis le nom du test + l'assertion.
- Corrige le **code de production**, pas le test, sauf si le test
  contredit un TU ou un TE2E **déjà validé** (alors le test a tort :
  aligne-le et dis-le).
- Si deux tests validés se contredisent : **stop**, pose la question.

### TE2E invalides

- Distingue : métier faux vs harness (mauvais sélecteur, mauvaise URL,
  app pas démarrée).
- Harness : corrige le test automatisé, pas le document fonctionnel.
- Métier faux : corrige le code.
- Si le test automatisé exige un comportement **absent** du document
  validé : **stop**, pose la question. Reste dans le découpage validé.

### Questions nécessaires

Pose une question (et stop la boucle) quand :

- deux règles métier incompatibles
- une donnée obligatoire n'existe nulle part (auth, tarif, identifiant)
- un TE2E a besoin d'une UI / d'une API que le découpage ne prévoyait pas

Ne pose pas de question pour une erreur de typage évidente.

### Plafond

8 itérations build de l'étape → tests de l'étape. Au 9ᵉ échec : stop,
résumé des erreurs persistantes, options, attente utilisateur.

### Succès

1. Build de l'étape vert, TU de l'étape verts, TE2E de l'étape verts.
2. Étape `done` dans `status.yaml`.
3. Recap TU du document à jour (chemins définitifs).
4. Message court : ce qui passe, chemins, étape suivante.
5. Enchaîne SPEC de l'étape N+1 **dans un nouveau tour** si
   l'utilisateur n'a pas demandé de s'arrêter. Si N+1 existe, rédige
   les TU et les TE2E de N+1, puis GATE_TESTS.

Ne saute pas GATE_TESTS de N+1 sous prétexte que N est vert.

La feature terminée s'arrête en phase DONE. Cette phase ne relance pas
le build du projet et ne rejoue pas les étapes.
