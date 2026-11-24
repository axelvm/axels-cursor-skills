# Sources officielles (gratuites)

Priorité : **MCP connecté → API HTTP → page `.gouv` / institutionnelle**.
Jamais Google Scholar, ResearchGate, Sci-Hub, HTML d’éditeur payant.

Identifier les requêtes (`tool=synthese-etudes`, `mailto` / `email` réel si
connu, sinon omettre plutôt que d’inventer une adresse).

Rate limits : sérialiser les appels NCBI (~3/s sans clé). OpenAlex : polite
pool avec `mailto`.

## MCP (opt-in)

Voir [README du plugin](../../../README.md).

| Serveur | URL / commande | Usage |
| --- | --- | --- |
| OpenAlex (hébergé) | `https://openalex.caseyjhand.com/mcp` | works, auteurs, citations |
| OpenAlex (local) | `npx -y @cyanheads/openalex-mcp-server` | idem + `OPENALEX_MAILTO` |
| PubMed (hébergé) | `https://pubmed.caseyjhand.com/mcp` | PubMed, PMC, Europe PMC, Unpaywall |

Outils typiques OpenAlex : `openalex_search_entities`, `openalex_resolve_name`,
`openalex_get_citation_graph`. Filtrer `type:article|review|preprint|report`.

Outils typiques PubMed : search / fetch / fulltext OA. Ne pas exiger le
full text si seul l’abstract est disponible.

## Science / transversal (HTTP)

| Source | Endpoint | Notes |
| --- | --- | --- |
| OpenAlex | `https://api.openalex.org/works?search=…` | `per_page` ≤ 25 ; `mailto=` |
| Crossref | `https://api.crossref.org/works?query.bibliographic=…` | User-Agent avec mailto |
| arXiv | `https://export.arxiv.org/api/query?search_query=…` | Atom XML ; preprints |
| HAL | `https://api.archives-ouvertes.fr/search/?q=…&wt=json` | FR ; `fl=title_s,authFullName_s,doiId_s,uri_s,abstract_s,producedDateY_i` |

Exemple OpenAlex :

`GET https://api.openalex.org/works?search=climate%20adaptation&filter=from_publication_date:2020-01-01&per_page=10&mailto=toi@example.com`

## Médecine (HTTP)

| Source | Endpoint | Notes |
| --- | --- | --- |
| PubMed ESearch | `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi` | `db=pubmed&retmode=json&term=…` |
| PubMed ESummary | `…/esummary.fcgi` | `db=pubmed&id=PMID,PMID` |
| PubMed EFetch | `…/efetch.fcgi` | abstracts XML |
| Europe PMC | `https://www.ebi.ac.uk/europepmc/webservices/rest/search` | `query=…&format=json&pageSize=10` |
| ClinicalTrials.gov | `https://clinicaltrials.gov/api/v2/studies?query.term=…` | protocol / results |
| Unpaywall | `https://api.unpaywall.org/v2/{doi}?email=…` | OA location seulement |

ESearch puis ESummary. Champ `tool=synthese-etudes`. Clé NCBI optionnelle
(`api_key=`).

## Politique — académique

Mêmes APIs science : OpenAlex (`concepts` political science, public policy,
economics), HAL (`subject_t` science politique), Crossref.

## Politique — institutionnel

| Source | Endpoint / page | Notes |
| --- | --- | --- |
| OCDE SDMX | `https://sdmx.oecd.org/public/rest/` | données ; Data Explorer pour l’URL exacte |
| Banque mondiale | `https://api.worldbank.org/v2/indicator/{id}?format=json` | indicateurs |
| Eurostat | `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/{dataset}` | |
| INSEE | `https://api.insee.fr` | jeton si exigé ; sinon pages insee.fr |
| data.gouv.fr | `https://www.data.gouv.fr/api/1/datasets/?q=…` | jeux FR |
| Publications UE | Cellar / search OP | rapports COM, études |
| Assemblée / Sénat | open data ou `WebFetch` `assemblee-nationale.fr`, `senat.fr` | pas de PDF payant |

Pour un **rapport** : titre, organisme, année, URL `.pdf` ou page canonique,
résumé à partir de l’abstract / executive summary officiel.

## RSS / veille

À croiser avec `from_date` :

- arXiv : `https://rss.arxiv.org/rss/<cat>`
- PubMed : ESearch `mindate` / `maxdate` ou `datetype=pdat`
- OpenAlex : `from_publication_date`
- HAL : `producedDate_tdate:[YYYY-MM-DD TO *]`
- data.gouv.fr : paramètre de recherche daté si disponible

## Interdit / hors scope

- Google Scholar, Semantic Scholar **scraping** HTML (l’API Graph est OK si
  l’agent l’appelle explicitement, clé optionnelle)
- Cairn, JSTOR, Elsevier HTML
- blogs, Wikipedia comme source primaire (OK pour orienter une requête API)
