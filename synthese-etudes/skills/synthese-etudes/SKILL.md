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
  → AGENTS          (Task generalPurpose en parallèle, domaines pertinents)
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

**AGENTS** — lire [references/agents.md](references/agents.md). Lancer en
**parallèle** uniquement les domaines pertinents. Politique = articles
(OpenAlex, HAL, Crossref) **et** rapports (OCDE, UE, INSEE, Banque mondiale).
Dans chaque `Task`, coller le prompt du domaine **et** le chemin absolu de
[references/sources.md](references/sources.md) (l’agent doit le `Read` avant
d’appeler une API). Contrat de sortie : JSON `items[]` du fichier agents.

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

1. L'orchestrateur ne cherche pas lui-même. `Task` par domaine, JSON
   `items[]` seulement (voir agents.md) — même esprit que
   `caveman-explore` (payload borné).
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

## Sous-agents Cursor

Pas de `subagent_type` custom. Utiliser `Task` avec `subagent_type:
generalPurpose` et le prompt du domaine (copier-coller depuis agents.md).
L’orchestrateur **ne fait pas** la recherche lui-même si un sous-agent
peut tourner ; s’il n’y a qu’un domaine, un seul Task suffit.
