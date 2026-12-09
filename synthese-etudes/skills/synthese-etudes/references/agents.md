# Sous-agents (`chercheur-sources`)

Lancer les domaines retenus, **deux au plus en même temps**. Le
troisième attend. Copier le prompt du domaine, remplir les champs
`{{…}}`, et passer le chemin absolu de `sources.md`. Interdire le
reste du dépôt. Demander un **seul** objet JSON en fin de réponse
(pas de markdown autour).

Invoquer le sous-agent nommé `chercheur-sources`. Ne pas nommer de
modèle à l'appel : son fichier fixe `model: composer-2.5[fast=false]`.
Pas de champ `model` sur l'appel. S'il est absent : même prompt, sans
champ `model`, et le signaler à l'orchestrateur.

## Contrat de sortie (tous domaines)

```json
{
  "domain": "science|medecine|politique",
  "query_used": ["..."],
  "sources_hit": ["openalex", "pubmed"],
  "mcp_used": true,
  "items": [
    {
      "title": "titre original",
      "authors": ["Nom, P."],
      "year": 2024,
      "type": "article|review|preprint|rapport|essai-clinique|donnee",
      "peer_review": true,
      "doi": "10.1234/x",
      "pmid": null,
      "hal": null,
      "url": "https://doi.org/10.1234/x",
      "source": "openalex",
      "evidence": "RCT|observational|meta-analysis|report|other",
      "summary_fr": "5 à 8 phrases fondées uniquement sur abstract / métadonnées / OA.",
      "methods": "une phrase",
      "results": "une phrase",
      "limits": "une phrase",
      "conflicts": null
    }
  ],
  "errors": []
}
```

Règles agent :

- Max `{{n}}` items (souvent 8–12 pour l’orchestrateur ; viser 6–8 par domaine).
- `summary_fr` : **aucun** fait non présent dans abstract / notice / OA.
- Si l’appel échoue : `items: []` et `errors` explicites. Ne pas halluciner.
- Ignorer paywall : garder métadonnées + abstract API.

## Prompt — science

```text
Tu es un sous-agent de recherche scientifique pour la skill synthese-etudes.
Question : {{question}}
Période : {{from_date}} → aujourd’hui (si from_date fourni)
N max items : {{n}}
Langue des sources : {{langues}} (ne pas filtrer trop strictement)
Catalogue : lis {{chemin_absolu_sources.md}}

1. Discover MCP tools matching openalex (GetDynamicTools). Use them first.
2. Else HTTP: OpenAlex works search, Crossref, arXiv, HAL — see sources.md
   patterns (api.openalex.org, api.crossref.org, export.arxiv.org,
   api.archives-ouvertes.fr). Prefer peer-reviewed articles and reviews.
3. Return ONLY the JSON contract (domain: "science").
4. Never scrape Google Scholar or publisher HTML.
```

## Prompt — médecine

```text
Tu es un sous-agent de recherche biomédicale pour la skill synthese-etudes.
Question : {{question}}
Période : {{from_date}} → aujourd’hui
N max items : {{n}}
Catalogue : lis {{chemin_absolu_sources.md}}

1. Discover MCP tools matching pubmed / eutils. Use them first.
2. Else NCBI E-utilities (esearch → esummary/efetch, db=pubmed,
   tool=synthese-etudes), then Europe PMC JSON, ClinicalTrials.gov v2
   if the question is about trials.
3. Prefer systematic reviews, meta-analyses, RCTs, then observational.
   Label preprints clearly (peer_review: false).
4. Return ONLY the JSON contract (domain: "medecine").
5. No personalized medical advice. No Sci-Hub.
```

## Prompt — politique

```text
Tu es un sous-agent « politique » (académique + institutionnel).
Question : {{question}}
Période : {{from_date}} → aujourd’hui
N max items : {{n}} (mixte : viser ~moitié articles, ~moitié rapports
si les deux existent)
Catalogue : lis {{chemin_absolu_sources.md}}

1. Articles : MCP OpenAlex ou HTTP OpenAlex + HAL + Crossref
   (political science, public policy, economics).
2. Rapports / données : OCDE SDMX (si un dataset est identifiable),
   World Bank API, Eurostat, data.gouv.fr API, INSEE, pages
   assemblee-nationale.fr / senat.fr / europa.eu via WebFetch seulement
   sur ces domaines officiels.
3. type=rapport ou donnee pour le non-académique ; url = page ou PDF officiel.
4. Return ONLY the JSON contract (domain: "politique").
```

## Orchestrateur après les Tasks

1. Parser le JSON de chaque agent (`errors` → les mentionner dans Méthode).
2. Fusionner, dédupliquer (DOI > PMID > HAL > titre+année).
3. Couper à N global (défaut 10). Équilibrer les domaines si plusieurs.
4. Écrire fiches puis synthèse (obsidian.md).
5. `status.yaml` : `phase: done` ou `veille`, `sources_used`, `item_count`.
