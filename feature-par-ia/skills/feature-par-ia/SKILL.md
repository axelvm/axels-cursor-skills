---
name: feature-par-ia
description: >-
  Développe une feature de bout en bout en TDD avec documentation Obsidian.
  Pour chaque étape : valider les TU et les TE2E, les écrire, puis builder
  cette étape jusqu'au vert. Use when the user asks to create, implement,
  or develop a feature with AI, TDD, functional tests, or the feature-par-ia
  protocol; when they say "nouvelle feature", "crée une feature", "feature par IA",
  "implémente cette fonctionnalité", or invoke /feature-par-ia.
icon: beaker
color: green
---

# Feature par IA (TDD + documentation)

Protocole obligatoire pour concevoir et implémenter une feature. Ne saute
aucune gate. Ne commence jamais le code de production avant que les tests
de l'étape courante soient validés par l'utilisateur.

Lis ce fichier en entier. Charge ensuite uniquement la référence de la
phase en cours :

| Phase | Fichier |
| --- | --- |
| Document de feature | [references/document-feature.md](references/document-feature.md) |
| Tests fonctionnels | [references/tests-fonctionnels.md](references/tests-fonctionnels.md) |
| Écriture des tests + build de l'étape | [references/boucle-tdd.md](references/boucle-tdd.md) |
| Exemple rempli | [references/exemple-document.md](references/exemple-document.md) |

Templates : [assets/FEATURE.md.template](assets/FEATURE.md.template),
[assets/status.yaml.template](assets/status.yaml.template).

Skill **globale** : elle vit dans ce plugin (ou `~/.cursor/skills/feature-par-ia/`
après `install.sh`). Les docs de feature sont toujours écrites dans
**le projet courant** (`docs/features/…`).

Pour créer le dossier : lance `scripts/init-feature.sh <feature-name>` depuis
le dossier de cette skill (le script cible le `git rev-parse --show-toplevel`
du cwd, jamais le dossier du skill).

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. Docs, code, commits : prose normale.
`AskQuestion` : phrases complètes.

Ne charge pas `caveman-setup`, `caveman-discover`, `caveman-compress`.
Pendant ce workflow :

1. **Localiser** (où est X, runner, feature existante) : sous-agent
   `explorateur-lecture-seule` (section Sous-agents). Contrat
   `caveman-explore` : une ligne `chemin:START-END  raison` par hit.
   Si `~/.agents/skills/cavecrew/SKILL.md` existe, même contrat
   (investigator). Interdit : relire l'arbre dans le fil principal.
2. **Carto** : si `carto/features.md` existe, le lire. Sinon, skill
   `carto-projet` (graphe script) avant d'ouvrir des sources.
3. **Références** : uniquement le fichier de la phase courante.
4. **Chat** : voix caveman, une ligne de statut entre les outils.

## Sous-agents (coût)

Les gates, le découpage et l'arrêt au plafond de 8 tours restent dans
ce fil. Le modèle du fil (Opus s'il est là) sert à décider, arbitrer
et relire. L'exploration, l'écriture mécanique et les tests partent
sur Composer.

Fichiers : `.cursor/agents/` de ce dépôt, liés dans `~/.cursor/agents/`
par `scripts/install.sh`. Invoque le sous-agent par son nom (« Utilise
le sous-agent `explorateur-lecture-seule` »). Ne nomme pas de modèle
dans l'appel : le frontmatter `model: composer-2.5[fast=false]` épingle
Composer standard. C'est le mécanisme documenté. N'ajoute pas de champ
`model` sur Task. Un modèle nommé à l'appel peut écraser le fichier.

| Moment | Sous-agent |
| --- | --- |
| Localiser | `explorateur-lecture-seule` |
| WRITE_TESTS, delta de BUILD_STEP | `implementeur-cible`, un seul |
| Test ciblé, typecheck, lint de l'étape | `verificateur-tests`, après |

Brief fermé : objectif en une phrase, fichiers autorisés, fichiers
interdits (tout le reste), commande autorisée s'il y en a une.
Interdit d'explorer hors liste. Compte rendu : 10 lignes maximum,
avec la liste des fichiers.

Pas deux sous-agents en même temps sur l'étape. Deux en parallèle
seulement si leurs fichiers sont disjoints, et jamais plus de deux.

Sous-agent nommé absent : même brief dans le prompt, et une ligne
« modèle non épinglé (fichier absent) ». Ne pas inventer de champ.

## Règles dures

1. **Une feature = un dossier** `docs/features/{{featureName}}/`. Jamais un
   fichier isolé à la racine de `docs/`.
2. **`{{featureName}}`** est un slug kebab-case ASCII (`panier-achat`, pas
   `Panier Achat` ni `panier_achat`).
3. Le document principal est `docs/features/{{featureName}}/{{featureName}}.md`.
   Les wikilinks Obsidian `[[featureName]]` pointent vers ce fichier.
4. **Quatre parties dans cet ordre**, toujours présentes, dès le premier jet :
   résumé → features liées → tests fonctionnels E2E → recap des tests unitaires.
5. Le résumé est **purement fonctionnel** : aucun stack, fichier, framework
   ou détail d'implémentation.
6. Les features liées utilisent des wikilinks Obsidian `[[nom-feature]]` et
   expliquent le lien **dans le code** (fichiers, imports, données partagées).
7. **Stop et attends** à chaque gate. N'enchaîne pas « pour avancer ».
   Seul un clic sur un bouton `AskQuestion` débloque la gate (jamais un
   « ok » / « valide » en texte libre).
8. Tant que l'utilisateur n'a pas validé les TU **et** les TE2E de l'étape,
   aucun fichier de test et aucun fichier de logique n'existe pour cette
   étape. Après la gate, WRITE_TESTS écrit ces tests (la logique reste des
   stubs `not implemented` / `throw`). Le métier n'arrive qu'en BUILD_STEP.
9. Une étape est **finie** quand son propre build, ses TU et ses TE2E
   automatisés sont verts. Ce vert clôt l'étape. La phase DONE ne relance
   aucun build et ne rejoue aucune étape.
10. Mets à jour `status.yaml` à **chaque** changement de phase.
11. Reprend une feature existante au lieu d'en recréer une si
    `docs/features/{{featureName}}/status.yaml` existe déjà.

## Machine d'états

```text
INIT
  → DESCRIBE          (points fonctionnels + découpage en étapes)
  → GATE_DECOUPAGE    ★ stop — validation utilisateur
  → pour chaque étape :
        SPEC          (TE2E et TU de l'étape, dans le .md seulement)
        → GATE_TESTS  ★ stop — validation des TU et des TE2E
        WRITE_TESTS   (écrire les fichiers TU et TE2E de l'étape)
        BUILD_STEP    (implémenter, puis builder cette étape jusqu'au vert)
  → DONE              (aucun build, aucun rejeu des étapes)
```

Phases `status.yaml` : `describe` | `gate_decoupage` | `spec` |
`gate_tests` | `write_tests` | `build_step` | `done`.

Reprise d'un `status.yaml` encore sur l'ancien vocabulaire :

| Ancienne phase | Reprise |
| --- | --- |
| `func_doc` | `spec` — complète les TU manquants dans le .md, puis gate |
| `gate_func` | `gate_tests` — ajoute les TU au document s'ils manquent, re-gate les deux |
| `func_auto`, `tdd_scaffold` | si la gate TU n'est pas passée : `gate_tests`, sans builder |
| `gate_tu` | `gate_tests` — attends la validation, n'écris rien de plus |
| `loop_build` | `build_step` de l'étape courante seulement |

## Reprise

1. Liste `docs/features/*/status.yaml`.
2. Si l'utilisateur nomme une feature, ouvre son `status.yaml`.
3. Reprends **exactement** à `phase` / `current_step`.
4. Si une gate est en attente, **ne continue pas** : réaffiche ce qui doit
   être validé et rappelle `AskQuestion`.

## Validations (boutons)

Toujours l'outil natif `AskQuestion` (`questions[]` : `id`, `prompt`,
`options[{id,label}]`, `allowMultiple`). Jamais de validation en texte
libre, ni « réponds valide ». Une question à la fois, `allowMultiple`
à `false`, sauf choix multiples explicites.

Si l'outil est absent : stop, mêmes choix en liste numérotée, attendre.
Ne pas décider à la place de l'utilisateur.

## Phase INIT

1. Si la demande est vague, pose 3 à 7 questions max (acteur, résultat
   visible, cas d'erreur, hors-scope) via `AskQuestion` (options concrètes
   + « Autre »).
2. Inspecte le repo via la section Tokens (caveman) : README,
   `docs/features/`, runner (citations `path:line`), pas le dépôt entier.
3. Choisis `featureName` (slug). Confirme-le via `AskQuestion` s'il n'est
   pas évident (Valider ce slug / Proposer un autre).
4. Lance `scripts/init-feature.sh` (crée le dossier, copie les templates).
   Si le script n'est pas utilisable, reproduis-le à la main.

## Phase DESCRIBE

Rédige dans `{{featureName}}.md` :

- Le **résumé** (5 à 12 lignes, fonctionnel, sans technique).
- Les **points principaux** de la feature, simples, testables, en liste.
- Le **découpage en étapes** : 2 à 8 étapes max, chacune livrable et
  testable isolément. Ordre = dépendances fonctionnelles.
- La section **Features liées** : parcours `docs/features/`, pose un
  wikilink pour chaque doc utile, et dis en une phrase le lien code
  (ou « Aucune feature liée identifiée. »).
- Laisse les sections tests E2E et TU prêtes, éventuellement vides.

Dans `status.yaml` : liste les étapes (`id`, `name`, `status: pending`),
`phase: gate_decoupage`.

## GATE_DECOUPAGE ★

Affiche :

- le résumé
- les points
- le découpage numéroté
- les features liées proposées

Appelle `AskQuestion` (une question, `allowMultiple: false`) :

```json
{
  "questions": [
    {
      "id": "gate-decoupage",
      "prompt": "Valides-tu le découpage en étapes ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "modifier", "label": "Modifier le découpage" },
        { "id": "fusionner", "label": "Fusionner des étapes" },
        { "id": "retirer", "label": "Retirer une étape" }
      ],
      "allowMultiple": false
    }
  ]
}
```

**Interdit** : écrire des tests ou du code avant le bouton « Valider ».

## Boucle d'étape (répéter pour chaque étape)

Annonce clairement : `Étape N/M — {{nom}}`.

### SPEC

Charge [references/tests-fonctionnels.md](references/tests-fonctionnels.md).

Pour **cette étape seulement**, rédige dans le document, sans créer de
fichier de test ni de fichier de logique :

- les TE2E, sous un titre d'étape ;
- les TU, dans la 4ᵉ partie (fichier de logique prévu → titre et
  comportement). Chaque TU a titre, description, input, output attendu,
  au même niveau de détail que les TE2E.

Structure imposée pour chaque TE2E :

```markdown
### Titre du test

- Description : feature testée, comportement exercé, comportement attendu.
  - Input : …
  - Output attendu : …
```

Couvre le nominal, au moins un cas d'erreur / refus, et les bords
évidents de l'étape. Pas de détails d'implémentation dans ces tests.

`phase: gate_tests`.

### GATE_TESTS ★

Montre ensemble, pour **l'étape courante** seulement :

- chaque TE2E (titre, description, input, output attendu) ;
- chaque TU (fichier prévu, titre, description, input, output attendu) ;
- le lien TU ↔ TE2E quand il existe.

Appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-tests",
      "prompt": "Valides-tu les TU et les TE2E de cette étape ?",
      "options": [
        { "id": "valider", "label": "Valider TU et TE2E" },
        { "id": "corriger", "label": "Corriger" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

Si « Corriger », réécris puis re-gate. Aucun fichier de test, aucun stub,
aucun build dans ce tour.

### WRITE_TESTS

Uniquement après le bouton « Valider TU et TE2E ». Charge
[references/boucle-tdd.md](references/boucle-tdd.md).

Délègue l'écriture à `implementeur-cible` (section Sous-agents). Le
brief reprend les règles ci-dessous, fichiers de l'étape seulement,
et dit que les tests doivent échouer (stubs) : pas de métier. Tu mets
à jour `status.yaml` toi-même.

Écris les tests **de cette étape** :

1. Les TE2E automatisés (Playwright, Cypress, tests d'intégration API,
   etc. selon le repo). Un cas ↔ un TE2E documenté. Même titre.
   Chemin par défaut :
   `tests/e2e/{{featureName}}/etape-{{n}}-{{slug}}.test.*`
2. Les stubs de logique (signatures, types, exports). Corps =
   `not implemented` / `throw`. Pas de métier.
3. Les TU. Commentaire fonctionnel au-dessus de chaque cas, modèle
   [assets/commentaire-tu.template](assets/commentaire-tu.template).

Les TU et les TE2E **échouent** (stubs). C'est voulu. Enregistre les
chemins dans `status.yaml`. Passe à BUILD_STEP dans la foulée : l'écriture
n'est pas une gate.

### BUILD_STEP (auto, plus de gate)

Le build concerne **l'étape courante**. Il ne rejoue pas les étapes déjà
`done` et il n'attend pas la fin de la feature.

Délègue une passe du delta à `implementeur-cible`, puis les commandes
de l'étape à `verificateur-tests`. Pas les deux en même temps. Tu lis
le compte rendu de 10 lignes et tu tranches (corriger, question, vert).
Le plafond de 8 itérations est le tien : le sous-agent ne boucle pas.

1. Implémente le minimum pour faire passer les TU et les TE2E de l'étape.
2. Lance le **build de l'étape** : la commande la plus étroite qui
   compile ou typecheck les fichiers de cette étape et leurs tests.
   Consigne-la dans `commands.build`. Le script `build` global du projet
   n'est utilisé que s'il n'existe aucun build plus étroit.
3. Lance les **TU** de l'étape (les fichiers de l'étape, pas la suite
   entière).
4. Lance les **TE2E** automatisés de l'étape.
5. Si le build, un TU ou un TE2E de l'étape est rouge :
   - lis les erreurs
   - corrige **ou** pose une question si le besoin est ambigu
     (ne devine pas un métier non spécifié)
   - relance depuis le build de l'étape
6. Plafond : 8 itérations. Au-delà, stop et `AskQuestion` (Continuer à
   corriger / Changer d'hypothèse / Arrêter), avec erreurs et options.
7. Vert : marque l'étape `done` dans `status.yaml`, complète le recap
   TU du document, passe à l'étape suivante (SPEC).

Ne demande **pas** de validation humaine dans BUILD_STEP, sauf question
bloquante ou plafond atteint — alors `AskQuestion`, jamais le chat libre.

## Phase DONE

1. Relis le document : les 4 parties sont à jour, plus de TODO vides
   si du contenu est censé exister.
2. `phase: done`, toutes les étapes `done`.
3. Résume à l'utilisateur : comportement livré, chemins de docs, de
   tests, de code.
4. Arrête-toi là. Chaque étape a déjà été buildée à son tour. DONE ne
   lance pas de build du projet et ne rejoue pas les TU ni les TE2E.

## Communication pendant les gates

Dans le chat : le rapport à valider (listes, extraits). La décision passe
uniquement par `AskQuestion` dans le même tour. Ne termine pas par
« réponds valide ».

Ne commence aucun travail de la phase suivante dans le même tour.

## Langue

Rédige le document, les tests fonctionnels et les commentaires de TU
dans la langue de la conversation (français par défaut si l'utilisateur
écrit en français).
