# Orchestration des sous-agents

Charge cette référence avant chaque délégation.

## Modèle et volume

Le fil principal garde les gates et la relecture. Invoque le sous-agent
par son nom, sans modèle dans l'appel.

- Fichier dans le dépôt : `explorateur-lecture-seule`.
- Artefact texte borné : `implementeur-cible`.
- MCP CAO : pas ces fichiers. Ne pas inventer un champ `model`. Si aucun
  fichier `.cursor/agents/` ne porte ce rôle, le dire dans le compte
  rendu (« modèle non épinglé »). Le pin documenté reste le frontmatter
  `model: composer-2.5[fast=false]`.

Compte rendu : environ 10 lignes, avec la liste des fichiers, puis
`status`, `output_path`, `sha256`, `assumptions`, `warnings`, `errors`.

Deux sous-agents en parallèle au plus. Au-delà, seulement des sorties
sur des chemins disjoints, sans modification de la source canonique.

## Règles d'isolation

- Crée un sous-agent distinct par responsabilité.
- N'envoie jamais la conversation complète.
- Transmets uniquement le contrat, les fichiers nécessaires et les extraits
  directement applicables.
- Donne un chemin de sortie unique; le sous-agent ne modifie aucun autre
  artefact.
- Exige une réponse finale courte : `status`, `output_path`, `sha256`,
  `assumptions`, `warnings`, `errors`.
- L'orchestrateur valide l'artefact, met à jour l'état et décide de la suite.
- Ne reprends pas un sous-agent pour une autre responsabilité.
- Réutilise l'artefact si ses empreintes d'entrée sont inchangées.

## Contrat commun

```yaml
task:
  role: null
  objective: null
  inputs:
    files: []
    excerpts: []
    hashes: []
  allowed_tools: []
  forbidden_actions: []
  output:
    path: null
    schema: null
  acceptance_checks: []
  context_budget:
    max_files: null
    max_reference_sections: null
```

Le prompt doit dire explicitement de ne pas explorer le dépôt hors des chemins
listés.

## A — Cahier des charges

Entrées minimales :

- demande brute ;
- réponses au formulaire FDM ;
- liste et chemins des références utilisateur ;
- `references/cadrage.md`.

Sortie unique : `specification/spec.yaml` et un rendu compact intégré au
document projet.

Responsabilités :

- détecter les données manquantes ;
- structurer pièces, interfaces, contraintes et acceptation ;
- proposer Blender, Fusion 360 ou hybride avec justification ;
- lister hypothèses, coupons et preuves.

Interdits : appeler un MCP CAO, modéliser, exporter, rédiger la notice.

## B — Modélisation

Entrées minimales :

- `specification/spec.yaml` approuvé et son empreinte ;
- plan de modélisation ;
- uniquement les fichiers géométriques de référence nécessaires ;
- route CAO et contrat MCP ;
- registre des interfaces.

Sorties :

- source native dans `sources/` ;
- `controls/model-summary.json` ;
- vues de contrôle dans `evidence/model/`.

Responsabilités :

- construire la géométrie avec le seul MCP retenu ;
- préserver les paramètres et la reproductibilité ;
- produire dimensions, inventaire et écarts.

Interdits : modifier la spécification, approuver une gate, exporter les
livrables finaux, rédiger la notice ou la fiche produit.

## C — Notice de montage

Entrées minimales :

- BOM figée ;
- identifiants et versions des exports ;
- vues éclatées et rendus techniques ;
- séquence de montage validée ;
- matrice de contrôles, avertissements et risques.

Sorties :

- source reproductible de la notice ;
- `docs/montage.pdf`.

Interdits : ouvrir la conversation brute, modifier la géométrie, inventer une
référence de quincaillerie ou masquer un contrôle non exécuté.

## D — BOM

Utilise un script déterministe si les métadonnées sont complètes. Sinon, lance
un sous-agent borné qui reçoit seulement inventaire des pièces, quincaillerie
validée et schéma BOM.

Sortie : `BOM.yaml`. Toute référence incertaine reste `null` avec avertissement.

## E — Contrôles FDM, STL et 3MF

Privilégie les outils déterministes :

- unités, dimensions, empreintes et nombre d'objets ;
- manifold, normales, intersections et géométrie dégénérée ;
- cohérence STL/3MF avec le modèle approuvé ;
- résultat du tranchage et présence des détails.

Un sous-agent contrôleur indépendant intervient seulement pour interpréter les
preuves d'un assemblage complexe ou d'un risque fonctionnel. Il reçoit rapports,
captures ciblées et critères d'acceptation, jamais les sources de conception
complètes.

Sortie : `controls/export-validation.json`.

## F — Visuels marketplace

Entrées minimales :

- modèle figé ou exports approuvés ;
- liste de vues exigées ;
- charte visuelle et contraintes du canal ;
- noms publics des pièces.

Sorties : `marketplace/visuals/` et `marketplace/visuals.json`.

Le sous-agent peut cadrer, éclairer et rendre; il ne modifie pas la géométrie
canonique. Chaque visuel indique son rôle, ses dimensions et sa source.

## G — Texte de fiche produit

Entrées minimales :

- résumé factuel approuvé ;
- BOM publique ;
- compatibilités démontrées ;
- avertissements, licence et contenu du paquet ;
- contraintes éditoriales du canal.

Sortie : `marketplace/listing.yaml`.

Interdits : promesse non prouvée, superlatif inventé, suppression d'un risque,
prix ou licence supposés.

## H — Paquet marketplace

Assemble de façon déterministe les visuels, le texte, les exports autorisés,
la licence et les instructions. Sortie :
`marketplace/package/` et `marketplace/report.json`.

## Ordre et parallélisme

```text
SPEC_AGENT → GATE_SPEC → MODEL_AGENT → CHECK_MODEL → GATE_MODEL → EXPORT
                                                               ├→ BOM
                                                               ├→ CONTROLS
                                                               └→ VISUALS
BOM + CONTROLS + VISUALS → NOTICE_AGENT
BOM + CONTROLS + VISUALS → PRODUCT_COPY → MARKETPLACE_PACKAGE
```

`BOM`, `CONTROLS` et `VISUALS` n'écrivent pas la source canonique.
Deux sous-agents à la fois. Le troisième attend, sauf chemins de
sortie déjà disjoints. Les scripts ne comptent pas dans ce plafond.
`NOTICE_AGENT` et `PRODUCT_COPY` attendent leurs entrées respectives. Le paquet
marketplace attend tous ses composants.
