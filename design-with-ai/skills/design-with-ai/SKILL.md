---
name: design-with-ai
description: >-
  Conçoit un design (inspiration ou création), documente le suivi dans
  docs/designs, propose une maquette Figma à valider, puis un plan de
  développement avant le code. Use when the user asks to design a page,
  screen, UI, landing, maquette, moodboard, Figma, or invoke
  /design-with-ai; when they say "design with AI", "inspire-toi de ce
  site", "crée un design", or "maquette avant de coder".
icon: palette
color: orange
---

# Design with AI

Protocole obligatoire pour concevoir puis implémenter un design. Ne saute
aucune gate. Ne commence jamais le code de production avant que le
**design Figma** et le **plan de développement** soient validés.

Lis ce fichier en entier. Charge ensuite uniquement la référence de la
phase en cours :

| Phase | Fichier |
| --- | --- |
| Inspiration | [references/inspiration.md](references/inspiration.md) |
| Création | [references/creation.md](references/creation.md) |
| Figma | [references/figma.md](references/figma.md) |
| Développement | [references/developpement.md](references/developpement.md) |

Templates : [assets/DESIGN.md.template](assets/DESIGN.md.template),
[assets/status.yaml.template](assets/status.yaml.template).

Skill **globale** : elle vit dans ce plugin (ou `~/.cursor/skills/design-with-ai/`
après `install.sh`). Les docs de design sont toujours écrites dans
**le projet courant** (`docs/designs/…`).

Pour créer le dossier : lance `scripts/init-design.sh <design-name>` depuis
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

1. **Localiser** (tokens CSS, composants, Figma key) : sous-agent
   `explorateur-lecture-seule` (section Sous-agents), contrat
   `caveman-explore` (`chemin:START-END  raison`). Pas de dump du
   repo dans le fil.
2. **Références** : uniquement inspiration, creation, figma ou
   developpement selon la phase.
3. **Chat** : voix caveman, une ligne entre les outils.

## Sous-agents (coût)

Le brief, les gates, le plan et la relecture Figma restent dans ce
fil (modèle du fil). L'exploration et le code mécanique partent sur
Composer.

Fichiers : `.cursor/agents/` de ce dépôt, ou `~/.cursor/agents/` après
`scripts/install.sh`. Invoque par le nom (« Utilise le sous-agent
`explorateur-lecture-seule` »). Ne nomme pas de modèle dans l'appel.
Le frontmatter `model: composer-2.5[fast=false]` est le mécanisme
documenté. Pas de champ `model` sur Task : la doc ne le donne pas
comme épinglage fiable. Un modèle nommé à l'appel peut écraser le
fichier.

| Moment | Sous-agent |
| --- | --- |
| Localiser tokens, composants | `explorateur-lecture-seule` |
| BUILD, fichiers du plan validé | `implementeur-cible`, un seul |
| Typecheck / lint / tests de ces fichiers | `verificateur-tests`, après |

Brief fermé : objectif, fichiers autorisés, fichiers interdits (tout
le reste). Pas d'exploration hors liste. Compte rendu : 10 lignes
maximum, avec la liste des fichiers. La comparaison au Figma reste
ici.

Pas de parallèle sur les mêmes fichiers. Deux sous-agents seulement
si les listes sont disjointes, jamais plus de deux.

Sous-agent nommé absent : même brief dans le prompt, ligne « modèle
non épinglé (fichier absent) ». Ne pas inventer de champ.

## Inputs (à collecter dès INIT)

Si un input manque, pose la question via `AskQuestion` (boutons, jamais
le chat libre). Max 7 questions. N’invente pas le type ni les exemples.

- **Type de design à réaliser** :
	- **Inspiration** : On s'inspire d'un design existant
	- **Creation** : On créé un design de toute pièces
- **Exemples à suivre** :
	- Les liens des sites / repo / photos à analyser pour comprendre l'inspiration à suivre ou les lignes de conduites de notre création
- **Contenu du design**

## Outils

- Pour tout style générique, utilise un framework CSS/SCSS comme Tailwind.
- Style commun à la plateforme : un dossier de tokens / variables (souvent `styles/`).
- Styles propres à un composant : uniquement dans le composant ou la vue.
- Utilise Figma pour créer un design à valider avant le développement.

Convention par défaut, à adapter si le projet a déjà une autre organisation :
variables et tokens dans `styles/` (ex. `styles/globals.css`).
Styles d’un domaine : `styles/<domaine>/` (ex. `styles/admin/admin.css`).
Classes utilitaires Tailwind dans les composants. Pas de CSS orphelin à
la racine.

## Machine d'états

```text
INIT
  → DOC              (docs/designs/<slug>/ + organisation du fichier)
  → TYPE             (inspiration | creation — prompt différent)
  → GATE_BRIEF       ★ stop — type, exemples, contenu, tableau / particularités
  → FIGMA            (MCP Figma + skill figma-generate-design)
  → GATE_FIGMA       ★ stop — lien Figma à valider
  → PLAN             (mode Plan Cursor + plan dans le doc)
  → GATE_PLAN        ★ stop — plan de développement
  → BUILD            (code après validation)
  → DONE
```

Phases `status.yaml` : `init` | `doc` | `type` | `gate_brief` | `figma` |
`gate_figma` | `plan` | `gate_plan` | `build` | `done`.

## Reprise

1. Liste `docs/designs/*/status.yaml`.
2. Si le nom est donné, ouvre son `status.yaml`.
3. Reprends **exactement** à `phase`.
4. Si une gate est en attente, **ne continue pas** : réaffiche ce qui
   doit être validé et rappelle `AskQuestion`.

## Règles dures

1. **Un design = un dossier** `docs/designs/{{designName}}/`.
2. **`{{designName}}`** : slug kebab-case ASCII.
3. Document : `docs/designs/{{designName}}/{{designName}}.md`.
4. Stop à chaque gate. Seul un clic `AskQuestion` débloque (jamais
   « ok » / « valide » en texte libre).
5. Zéro implémentation UI avant GATE_FIGMA **et** GATE_PLAN.
6. En cas de doute (direction, lib, couleur, animation) : `AskQuestion`
   avec options concrètes. N’installe rien sans le bouton d’accord.
7. Mets à jour `status.yaml` à chaque changement de phase.

## Validations (boutons)

Toujours `AskQuestion` (`questions[]` : `id`, `prompt`,
`options[{id,label}]`, `allowMultiple`). Jamais de validation en texte
libre. Une question à la fois, `allowMultiple` à `false`, sauf choix
multiples explicites.

Si l'outil est absent : stop, mêmes choix en liste numérotée, attendre.

Dans le chat : le rapport. La décision : uniquement les boutons, dans
le même tour. Pas de « réponds valide ».

Ne commence aucun travail de la phase suivante dans le même tour.

## Phase INIT

1. Collecte type, exemples (URLs / repos / photos), contenu. Le **type**
   via `AskQuestion` : Inspiration / Creation.
2. Choisis `designName` (slug). Confirme-le via `AskQuestion` s’il n’est
   pas évident.
3. Lance `scripts/init-design.sh`.

## Phase DOC

Le script crée le dossier et copie les templates. Complète le document :

- Inputs (type, exemples, contenu)
- Tableau des éléments (inspiration) **ou** particularités (création)
- Placeholders Figma / plan / décisions

`phase: type`.

## Phase TYPE

- **Inspiration** → charge [references/inspiration.md](references/inspiration.md)
- **Creation** → charge [references/creation.md](references/creation.md)

Analyse les exemples (WebFetch, navigateur, lecture de repo). En doute
d’implémentation : questionne le choix du développeur.

`phase: gate_brief`.

## GATE_BRIEF ★

Montre type, exemples, contenu, tableau ou particularités. Appelle
`AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-brief",
      "prompt": "Valides-tu le brief (type, exemples, contenu, particularités) ?",
      "options": [
        { "id": "valider", "label": "Valider le brief" },
        { "id": "corriger", "label": "Corriger" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

## Phase FIGMA

Charge [references/figma.md](references/figma.md).

## GATE_FIGMA ★

Propose le **lien Figma**. Appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-figma",
      "prompt": "Valides-tu la maquette Figma ?",
      "options": [
        { "id": "valider", "label": "Valider Figma" },
        { "id": "ajuster", "label": "Demander des ajustements" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

Si « Demander des ajustements » : reboucle FIGMA puis re-gate.

## Phase PLAN

Charge [references/developpement.md](references/developpement.md).
Passe en **mode Plan** Cursor (`SwitchMode` → Plan) pour rédiger le
plan. Ajoute-le dans le document. `phase: gate_plan`.

## GATE_PLAN ★

Montre le plan. Appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-plan",
      "prompt": "Valides-tu le plan de développement ?",
      "options": [
        { "id": "valider", "label": "Valider le plan" },
        { "id": "corriger", "label": "Corriger le plan" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

## Phase BUILD

Après le bouton « Valider le plan » seulement. Suis les règles de [references/developpement.md](references/developpement.md).

Le code des fichiers listés dans le plan passe par `implementeur-cible`,
puis `verificateur-tests` (section Sous-agents). Pas en parallèle. Tu
relis le résultat contre le Figma validé.

## Phase DONE

Document à jour (Figma, plan, décisions). `phase: done`. Résume :
comportement visuel, chemins docs / styles / composants, lien Figma.
