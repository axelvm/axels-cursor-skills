---
name: synthese-etudes
description: >-
  Recherche des études sur des sources officielles (science, médecine,
  politique académique et institutionnelle), lance des sous-agents par domaine,
  et rédige une synthèse Obsidian avec fiches et références (DOI, PMID, HAL).
  Use when the user asks for a revue de littérature, résumé d'études, veille
  scientifique ou institutionnelle, or invokes /synthese-etudes.
icon: book
color: blue
---

# Synthèse d’études officielles

Lis ce fichier en entier. Charge ensuite uniquement la référence utile :

| Besoin | Fichier |
| --- | --- |
| APIs, MCP, RSS | [references/sources.md](references/sources.md) |
| Prompts sous-agents | [references/agents.md](references/agents.md) |
| Notes Obsidian | [references/obsidian.md](references/obsidian.md) |

Templates : [assets/SYNTHESE.md.template](assets/SYNTHESE.md.template),
[assets/FICHE.md.template](assets/FICHE.md.template),
[assets/status.yaml.template](assets/status.yaml.template).

Skill **globale**. Les notes vont dans **le projet courant** (`docs/etudes/…`).

Pour créer le dossier : lance `scripts/init-etude.sh <slug>` depuis le dossier
de cette skill (cible : `git rev-parse --show-toplevel` du cwd).

## Règles dures

1. **Une revue = un dossier** `docs/etudes/{{etudeName}}/`. Jamais un fichier
   isolé à la racine de `docs/`.
2. **`{{etudeName}}`** : slug kebab-case ASCII.
3. Document principal : `docs/etudes/{{etudeName}}/{{etudeName}}.md`.
4. Une fiche par étude : `docs/etudes/{{etudeName}}/fiches/<annee>-<slug-court>.md`.
5. Notes en **français** ; conserver les titres originaux.
6. Toute affirmation rattachée à une fiche / DOI / PMID / URL officielle.
7. Distinguer preprint, article peer-review, rapport administratif, essai clinique.
8. **Interdit** : Google Scholar, ResearchGate, Sci-Hub, HTML d’éditeur payant.
   Texte intégral seulement si OA (PMC, Unpaywall, HAL, PDF institutionnel).
9. MCP si disponible, sinon API HTTP. **Ne jamais inventer** des résultats.
10. Pas de conseil médical personnalisé : cadrage « revue de littérature ».
11. Si `docs/etudes/{{etudeName}}/status.yaml` existe déjà : **reprendre**
    (mise à jour / veille), ne pas réinitialiser.
12. Mettre à jour `status.yaml` à chaque phase.

## Modes

- **Synthèse** (défaut) : revue ponctuelle d’une thématique.
- **Veille** : `/synthese-etudes veille` ou « alerte » / « nouveaux papiers ».
  Relire `from_date` dans `status.yaml`, ne retenir que le **nouveau**.
  Proposer `/loop 1d` (ou l’intervalle demandé) via `AskQuestion`
  (Armer la veille / Ne pas armer) — **sans l’armer tout seul**.

## Workflow

```text
PARSE
  → INIT            (init-etude.sh, sauf reprise)
  → AGENTS          (chercheur-sources, 2 domaines max en parallèle)
  → DEDUPE          (DOI, PMID, HAL, titre+année)
  → WRITE           (synthèse + fiches + status)
  → VEILLE?         (si demandé : delta + proposition de loop)
```

**PARSE** — extraire : question, domaines (`science` / `medecine` / `politique`),
période, langue des sources, N max d’études (défaut **10**, bornes 5–15).
Si le domaine n’est pas clair, `AskQuestion` (`allowMultiple: true`) :

science / médecine / politique — ne pas trancher en silence. Politique
publique sans précision : proposer science + politique comme option
pré-cochable, pas comme décision unilatérale.

**INIT** — slug + `scripts/init-etude.sh <slug> "<titre>"`.

**AGENTS** — lire [references/agents.md](references/agents.md). Lancer
un sous-agent `chercheur-sources` par domaine retenu, **deux au plus
en même temps**. Le troisième domaine attend la fin d'un des deux
(ce ne sont pas des parties de code disjointes). Politique = articles
(OpenAlex, HAL, Crossref) **et** rapports (OCDE, UE, INSEE, Banque mondiale).
Dans chaque brief, coller le prompt du domaine **et** le chemin absolu de
[references/sources.md](references/sources.md) (l’agent doit le `Read` avant
d’appeler une API). Contrat de sortie : JSON `items[]` du fichier agents.
Fichiers interdits : tout le dépôt hors ce `sources.md`.

**DEDUPE** — clé : DOI normalisé, sinon PMID, sinon HAL, sinon titre+année.
Rejeter tout item hors sources officielles. Préférer peer-review à preprint
si doublon ; garder le preprint s’il n’y a pas de version publiée.

**WRITE** — remplir les templates. Wikilinks `[[fiches/<fichier-sans-md>]]`.
Mettre `phase: done` (synthèse) ou `phase: veille` (mode veille).

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. Notes Obsidian : français normal, pas caveman.
`AskQuestion` : phrases complètes.

1. L'orchestrateur ne cherche pas lui-même. Un `chercheur-sources` par
   domaine, deux max en parallèle, JSON `items[]` seulement (voir
   agents.md) — même esprit que `caveman-explore` (payload borné).
2. Une référence à la fois (`sources`, `agents`, `obsidian`).
3. MCP : lister les namespaces, n'appeler que openalex / pubmed / eutils
   s'ils existent.
4. Chat : voix caveman. Hors sujet : `caveman-setup`, `caveman-compress`.

## Validations (boutons)

Toujours `AskQuestion` pour un choix à trancher (domaine, armer la
veille, N d’études s’il est ambigu). Jamais de validation en texte
libre. Si l’outil est absent : liste numérotée, attendre.

## Découverte MCP

Avant les agents, inspecter les namespaces MCP (`openalex`, `pubmed`, ou
outils dont le nom contient `openalex` / `pubmed` / `eutils`). Si aucun :
les agents utilisent uniquement HTTP.

## Sous-agents (coût)

La dédup, la coupe à N et la rédaction des notes restent dans ce fil
(modèle du fil). La collecte part sur Composer.

Invoque `chercheur-sources` par son nom (« Utilise le sous-agent
`chercheur-sources` »). Fichier : `.cursor/agents/chercheur-sources.md`,
ou `~/.cursor/agents/` après `scripts/install.sh`. Ne nomme pas de
modèle dans l'appel. Le frontmatter `model: composer-2.5[fast=false]`
est le mécanisme documenté. Pas de champ `model` sur Task. Un modèle
nommé à l'appel peut écraser le fichier.

`explorateur-lecture-seule`, `implementeur-cible` et
`verificateur-tests` ne font pas cette recherche.

Brief fermé : prompt du domaine, question, période, N, chemin de
`sources.md`. Interdit : le reste du dépôt. Compte rendu = le JSON du
contrat, sans prose autour (deux lignes maximum si un blocage ne tient
pas dans `errors`).

Deux domaines en parallèle au plus. Un seul domaine : un seul
sous-agent. L'orchestrateur ne cherche pas lui-même si le sous-agent
peut tourner.

Sous-agent nommé absent : même brief, `generalPurpose`, sans champ
`model`, et une ligne « modèle non épinglé (fichier absent) ».
