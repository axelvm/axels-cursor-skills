# Conventions Obsidian (`docs/etudes/`)

Vault = le **projet ouvert**. Chemins relatifs au repo git (ou `$PWD`).

## Arborescence

```text
docs/etudes/
  README.md                 # index, créé par init-etude.sh
  <slug>/
    <slug>.md               # synthèse ; wikilink [[slug]]
    status.yaml
    fiches/
      <annee>-<slug-court>.md
```

`<slug-court>` : kebab-case ASCII, max ~60 caractères, dérivé du titre
(sans accents). Ex. `2024-vitamin-d-fractures.md` → `[[fiches/2024-vitamin-d-fractures]]`.

## YAML synthèse

Champs : `type: synthese-etudes`, `sujet`, `slug`, `date` (ISO), `mode`
(`synthese` | `veille`), `sources_interrogees` (liste), `n_etudes`.

## YAML fiche

`type: fiche-etude`, `parent` (slug), `annee`, `statut` (`peer-review` |
`preprint` | `rapport` | `essai-clinique` | `donnee-institutionnelle`),
`identifiants.doi|pmid|hal` (`null` si absent), `source`, `url` canonique.

`doiLien` : `[10.1234/x](https://doi.org/10.1234/x)` ou `—`.

## Citations

Référence en **APA 7** (auteur-date) dans le champ **Référence** de la fiche.
Dans la synthèse, lister les études avec wikilink + identifiant court :

```markdown
- [[fiches/2024-vitamin-d-fractures]] — DOI 10.1000/xyz (RCT, n=1200)
```

## Reprise / veille

Relire `status.yaml` : `from_date` = dernière revue. En mode veille, n’ajouter
que les items plus récents. Mettre à jour `from_date` à la date du run.
Ne pas dupliquer une fiche déjà présente (même DOI).
