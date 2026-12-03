# Intégration marketplace

Charge cette référence pendant `MARKETPLACE`.

La skill prépare un paquet générique adaptable à un marketplace de modèles 3D.
Elle ne publie, ne tarifie et n'accepte aucune condition juridique sans demande
explicite de l'utilisateur.

## Canal cible

Collecte ou marque comme inconnus :

- nom du marketplace ;
- formats, tailles et nombre de fichiers autorisés ;
- dimensions, ratios et poids des visuels ;
- champs, langues et limites de caractères ;
- catégories, tags et classification d'âge ;
- licence, droits commerciaux et attribution ;
- politique sur les contenus générés par IA ;
- prix, devise, taxes et frais ;
- exigences de sécurité ou de conformité.

Si le canal est inconnu, prépare le paquet canonique sans inventer ses règles.

## Paquet canonique

```text
marketplace/
├── listing.yaml
├── visuals.json
├── visuals/
│   ├── cover.*
│   ├── assembled.*
│   ├── exploded.*
│   ├── print-orientation.*
│   └── dimensions.*
├── package/
│   ├── sources/
│   ├── stl/
│   ├── model.3mf
│   ├── montage.pdf
│   ├── BOM.yaml
│   ├── LICENSE
│   └── README.*
└── report.json
```

N'inclus les sources natives que si la licence et la demande l'autorisent.

## Visuels

Produis au minimum :

- couverture lisible sans texte trompeur ;
- objet assemblé ;
- vue éclatée ;
- orientation d'impression par pièce ;
- dimensions ou interfaces principales ;
- contenu exact du téléchargement.

Les rendus peuvent améliorer lumière, fond et cadrage, mais ne doivent pas
changer la géométrie, masquer supports nécessaires ou simuler une fonctionnalité
non validée. Conserve le lien entre rendu, modèle et empreinte source.

## Fiche produit

`listing.yaml` contient :

```yaml
title: null
short_description: null
long_description: null
category: null
tags: []
included_files: []
printer_requirements: []
material_requirements: []
assembly_required: true
hardware_required: []
tested_with: []
known_limitations: []
safety_warnings: []
license: null
ai_disclosure: null
version: null
```

Chaque compatibilité et chaque affirmation technique doit provenir d'un
contrôle, d'un essai ou du cahier des charges approuvé. Utilise « non testé »
plutôt qu'une compatibilité supposée.

## Contrôle avant publication

Bloque le paquet si :

- visuel, titre ou description ne correspond pas à la version livrée ;
- un fichier annoncé manque ;
- licence ou droits sont inconnus ;
- un avertissement de sécurité est absent ;
- une marque, référence ou ressource tierce n'est pas autorisée ;
- les exigences connues du canal ne sont pas satisfaites ;
- les empreintes divergent du manifeste.

Le rapport final distingue `ready_to_upload`, `needs_user_input` et `blocked`.
L'upload reste une action externe distincte nécessitant une demande explicite.

## Intégration au marketplace Cursor

Pour distribuer la skill elle-même :

1. conserver `modelisation-3d-fdm/.cursor-plugin/plugin.json` ;
2. conserver son entrée dans `.cursor-plugin/marketplace.json` à la racine ;
3. vérifier que `source` pointe sur `modelisation-3d-fdm` ;
4. tester `./scripts/install.sh --dry-run` ;
5. incrémenter la version du plugin lors d'une publication ;
6. ne publier qu'après `AskQuestion` (Publier / Ne pas publier) et
   contrôle du JSON, des liens et des fichiers référencés.
