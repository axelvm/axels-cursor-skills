---
name: modelisation-3d-fdm
description: >-
  Conçoit avec Blender ou Fusion 360 des modèles 3D FDM modifiables et prêts
  à imprimer, puis produit STL, 3MF, contrôles, nomenclature et plan de montage
  PDF. Use when the user asks for a printable 3D model, pièce mécanique,
  assemblage, boîtier, prototype, STL, 3MF, plan de montage, Blender or
  Fusion 360; or invokes /modelisation-3d-fdm.
icon: box
color: blue
---

# Modélisation 3D FDM

Protocole obligatoire de conception, validation et documentation d'un modèle
FDM. Ne saute aucune gate. Ne présente jamais un modèle comme prêt à imprimer
sans preuve de fabricabilité.

Lis ce fichier en entier. Charge ensuite uniquement la référence de la phase
en cours :

| Phase | Fichier |
| --- | --- |
| Cadrage et routage | [references/cadrage.md](references/cadrage.md) |
| Orchestration | [references/sous-agents.md](references/sous-agents.md) |
| Fabricabilité et qualité | [references/fabricabilite.md](references/fabricabilite.md) |
| Exports et PDF | [references/livrables.md](references/livrables.md) |
| Marketplace produit | [references/marketplace.md](references/marketplace.md) |
| Coûts et délégation | [references/observabilite.md](references/observabilite.md) |

Templates : [assets/PROJET-3D.md.template](assets/PROJET-3D.md.template),
[assets/status.yaml.template](assets/status.yaml.template),
[assets/manifest.json.template](assets/manifest.json.template).

La skill est globale. Tous les artefacts sont écrits dans le projet courant,
sous `docs/modeles-3d/<slug>/`; jamais dans le dossier de la skill.

Initialise le projet avec `scripts/init-modele-3d.sh <nom> [titre]`.

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. Docs, code, commits : prose normale.
`AskQuestion` : phrases complètes.

Ne charge pas `caveman-setup`, `caveman-discover`, `caveman-compress`.
Pendant ce workflow :

1. **Références** : uniquement le fichier de la phase (cadrage,
   sous-agents, fabricabilite, livrables, marketplace, observabilite).
2. **Sous-agents** : contexte minimal déjà prévu. Rapport ≈ 10 lignes,
   chemins + empreintes + erreurs, pas de prose (même idée que
   `caveman-explore`). Voir « Modèle des sous-agents ».
3. **MCP** : n'appelle que le moteur retenu. Pas de second moteur « pour
   comparer ».
4. **Chat** : voix caveman, une ligne entre les outils.

## Installation sur le Mac

La copie de référence destinée à l'utilisateur doit aussi être installée sous
un dossier nommé exactement `Modélisation fait par moi`.

1. Cherche ce dossier dans le dossier personnel, les volumes montés et les
   espaces cloud accessibles.
2. S'il existe, copie la skill dans
   `<dossier trouvé>/modelisation-3d-fdm/` sans écraser d'autres contenus.
3. Vérifie que le `SKILL.md`, les références, assets et scripts sont présents.
4. Enregistre le chemin absolu et l'empreinte du `SKILL.md` copié dans le
   manifeste d'installation.
5. Si le dossier est absent, n'invente pas son emplacement : `AskQuestion`
   pour choisir un emplacement proposé ou « Autre », puis bloque la copie
   avec `E_INSTALL_TARGET_MISSING` tant qu'il n'est pas validé.

Après choix explicite de l'emplacement, exécute
`scripts/install-personal-copy.sh "<dossier>"`.

Cette copie ne remplace pas l'installation Cursor sous
`~/.cursor/skills/modelisation-3d-fdm`.

## Machine d'états

```text
INIT
  → SPEC_AGENT
  → GATE_SPEC          ★ stop — cahier des charges et moteur
  → PLAN_MODEL
  → MODEL_AGENT
  → CHECK_MODEL
  → GATE_MODEL         ★ stop — géométrie, vues et avertissements
  → EXPORT
  → POST_EXPORT        (BOM + contrôles + visuels en parallèle)
  → NOTICE_AGENT
  → MARKETPLACE
  → VERIFY_PACKAGE
  → DONE
```

Phases `status.yaml` : `init` | `spec_agent` | `gate_spec` | `plan_model` |
`model_agent` | `check_model` | `gate_model` | `export` | `post_export` |
`notice_agent` | `marketplace` | `verify_package` | `done` | `blocked` |
`aborted`.

## Reprise

1. Liste `docs/modeles-3d/*/status.yaml`.
2. Ouvre le projet demandé et reprends exactement à `phase`.
3. Vérifie les empreintes des entrées avant de réutiliser un artefact.
4. Si une gate attend, réaffiche son objet, rappelle `AskQuestion`, et
   arrête le tour.
5. Une modification de la spécification invalide le modèle et les exports.
6. Une modification géométrique invalide `GATE_MODEL` et tous les exports.

## Règles dures

1. Un modèle = un dossier `docs/modeles-3d/<slug>/`.
2. Le slug est en kebab-case ASCII.
3. Unités explicites partout; millimètres par défaut seulement après accord.
4. Ne jamais inventer une cote critique, un jeu, une tolérance ou une limite
   d'impression « standard ».
5. Les valeurs de fabrication citent leur source : utilisateur, profil,
   fiche fabricant, coupon mesuré ou hypothèse provisoire.
6. Une hypothèse provisoire interdit le verdict `production_ready`.
7. Ne jamais modéliser avant le bouton `AskQuestion` « Valider » de
   `GATE_SPEC`.
8. Ne jamais exporter ni produire le PDF avant le bouton « Valider » de
   `GATE_MODEL`.
9. Un contrôle sans preuve ne peut pas être `PASS`.
10. Un échec bloquant interdit « prêt à imprimer ».
11. Mets à jour `status.yaml` et `manifest.json` à chaque phase.
12. Après deux échecs identiques sans information nouvelle, arrête et expose
    le blocage.

## Inputs à collecter

Pose au maximum sept questions groupées via `AskQuestion` (options
concrètes, `allowMultiple` si plusieurs réponses). Charge
[references/cadrage.md](references/cadrage.md) pour distinguer données
bloquantes et reportables.

- fonction, environnement, charges et durée de vie ;
- dimensions, interfaces, pièces de référence et critères d'acceptation ;
- imprimante, volume utile, buse, slicer et profils disponibles ;
- matériau exact et contraintes d'usage ;
- assemblage, démontabilité, quincaillerie et outils ;
- fichiers, photos ou scans fournis ;
- destination : prototype, `print_ready` ou `production_ready`.

## Routage Blender / Fusion 360

Découvre les MCP disponibles, mais n'appelle que le moteur approuvé.

- **Fusion 360** : pièces fonctionnelles cotées, historique paramétrique,
  assemblages mécaniques, logements, filetages et révisions dimensionnelles.
- **Blender** : formes organiques, sculpture, relief, maillage, réparation ou
  géométrie procédurale.
- **Hybride** : seulement si les deux besoins sont démontrés. Fusion reste
  canonique pour les interfaces mécaniques; Blender pour les formes
  organiques. Documente le sens et le format des transferts.
- Ambigu : préfère Fusion pour une pièce fonctionnelle et Blender pour une
  pièce principalement esthétique. Ne lance jamais les deux pour comparer.

Si le MCP retenu est absent, arrête avec `E_MCP_UNAVAILABLE` et indique le
serveur attendu. N'improvise pas une automatisation d'interface.

## Modèle des sous-agents

L'orchestrateur garde les gates, le routage et la relecture du paquet
(modèle du fil). Le travail borné part sur Composer.

Mécanisme documenté : invoquer un sous-agent par son nom, sans nommer
de modèle dans l'appel. Le champ `model` du fichier
`.cursor/agents/<nom>.md` (ou `~/.cursor/agents/` après
`scripts/install.sh`) épingle le modèle. Valeur utilisée ici :
`composer-2.5[fast=false]`. Pas de champ `model` sur Task. Un modèle
nommé à l'appel peut écraser le fichier.

| Moment | Sous-agent |
| --- | --- |
| Retrouver un fichier du projet | `explorateur-lecture-seule`, un seul |
| Écrire un artefact texte listé (spec, BOM si pas un script, notice source, fiche) | `implementeur-cible` |
| MCP Blender ou Fusion | pas ces trois fichiers : brief fermé, un seul, et ligne « modèle non épinglé » s'il n'y a pas de fichier `.cursor/agents/` à son nom |

`verificateur-tests` ne remplace pas un contrôle mesh. Les scripts
déterministes restent des scripts.

Brief fermé : fichiers du contrat, interdiction d'explorer hors de ces
chemins. Compte rendu : environ 10 lignes, liste des fichiers lus et
écrits, `status`, `output_path`, empreinte, hypothèses, erreurs.

Deux sous-agents en parallèle au plus. Un troisième seulement si les
sorties sont des chemins disjoints et qu'aucun ne modifie la source
canonique. Jamais deux sur le même fichier. Sous-agent nommé absent :
même brief, ligne « modèle non épinglé (fichier absent) ».

## Orchestration par sous-agents

L'orchestrateur conserve seul l'état, les gates, le routage et le manifeste.
Charge [references/sous-agents.md](references/sous-agents.md) avant toute
délégation.

- Le **sous-agent cahier des charges** reçoit uniquement demande brute,
  références utiles et formulaire d'entrées. Il ne voit ni historique de chat
  complet ni outils CAO.
- Le **sous-agent modélisation** reçoit uniquement spécification approuvée,
  route Blender/Fusion, fichiers de référence et contrat de sortie.
- Le **sous-agent notice** reçoit uniquement modèle figé, BOM, vues,
  séquence de montage et risques. Il ne reçoit pas les échanges de conception.
- Après `GATE_MODEL`, sépare aussi BOM, contrôles d'exports, visuels marketplace
  et texte de fiche produit lorsque leurs entrées sont indépendantes.
- Chaque sous-agent écrit un artefact borné et retourne son chemin, son
  empreinte, ses hypothèses et ses erreurs; jamais un long compte rendu libre.
- Ne transfère à un sous-agent que les fichiers et extraits listés dans son
  contrat. Ne reprends pas un agent d'une autre responsabilité.
- Ne délègue jamais un contrôle déterministe et ne rappelle pas un agent si ses
  entrées n'ont pas changé.

## Phase INIT

1. Choisis le slug.
2. Lance le script d'initialisation.
3. Enregistre la demande brute sans la réécrire.
4. Passe à `spec_agent`.

## Phase SPEC_AGENT

Lance le sous-agent cahier des charges selon
[references/sous-agents.md](references/sous-agents.md), après avoir chargé
[references/cadrage.md](references/cadrage.md).

Produis le cahier des charges : périmètre, hors-périmètre, pièces, dimensions,
interfaces, contexte FDM, acceptation, inconnues, risques et moteur proposé
avec justification. Estime les appels LLM/MCP par phase, sans inventer leur
prix. Passe à `gate_spec`.

## Validations (boutons)

Toujours `AskQuestion` (`questions[]` : `id`, `prompt`,
`options[{id,label}]`, `allowMultiple`). Jamais de validation en texte
libre (« valide », « ok »). Une question à la fois, `allowMultiple` à
`false`, sauf cadrage multi-choix.

Si l'outil est absent : stop, mêmes choix en liste numérotée, attendre.
Les sous-agents ne parlent pas à l'utilisateur : l'orchestrateur pose
les boutons.

## GATE_SPEC ★

Présente le cahier des charges, les hypothèses, le moteur et le plan de
preuves. Appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-spec",
      "prompt": "Valides-tu le cahier des charges, le moteur et le plan de preuves ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "corriger", "label": "Corriger" },
        { "id": "abandonner", "label": "Abandonner" }
      ],
      "allowMultiple": false
    }
  ]
}
```

Arrête le tour. Après « Valider », fige `spec_hash`. Toute autre réponse
garde la gate bloquée.

## Phase PLAN_MODEL

Définis :

- source canonique et version de l'application ;
- paramètres nommés, unités, composants et ordre des opérations ;
- interfaces et coupons de calibration requis ;
- contrôles applicables et preuves attendues ;
- budget d'appels et tâches déléguées.

Initialise uniquement le MCP retenu. Passe à `model_agent`.

## Phase MODEL_AGENT

Lance un nouveau sous-agent de modélisation avec le contexte minimal défini
dans [references/sous-agents.md](references/sous-agents.md). Il crée la source
native, éditable et reproductible. Pour Fusion, conserve
l'historique paramétrique. Pour Blender, nomme objets, collections, modificateurs
et paramètres de Geometry Nodes applicables.

Génère les vues de contrôle et l'inventaire des paramètres. Documente tout
écart au cahier des charges. Passe à `check_model`.

## Phase CHECK_MODEL

Charge [references/fabricabilite.md](references/fabricabilite.md).

Exécute les contrôles disponibles sur les objets finaux, après transformations
et modificateurs. Chaque résultat contient statut, preuve, outil et version.
Un `FAIL` bloquant renvoie à `model`; sinon passe à `gate_model`.

## GATE_MODEL ★

Présente vues, dimensions, assemblage, orientation, contrôles, hypothèses,
checks non exécutés et risques résiduels. Appelle `AskQuestion` :

```json
{
  "questions": [
    {
      "id": "gate-model",
      "prompt": "Valides-tu la géométrie, les vues et les avertissements avant export ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "corriger", "label": "Corriger" },
        { "id": "abandonner", "label": "Abandonner" }
      ],
      "allowMultiple": false
    }
  ]
}
```

Arrête le tour.

Après validation, fige `model_hash`. Toute modification géométrique invalide
cette gate.

## Phase EXPORT

Charge [references/livrables.md](references/livrables.md).

Exporte depuis le modèle approuvé :

- sources natives et registre des paramètres ;
- un STL par pièce avec unité déclarée ;
- un projet 3MF conservant orientation et profils si disponibles ;
- BOM, rapports et preuves.

Si un slicer compatible existe, tranche avec les profils exacts et inspecte
les couches critiques. Une géométrie fonctionnelle perdue est bloquante.

## Phase POST_EXPORT

À partir des exports figés, lance seulement les tâches indépendantes.
Deux sous-agents en même temps au plus. Un troisième seulement si son
chemin de sortie est disjoint et qu'il ne touche pas la source canonique.

- génération de la BOM ;
- contrôles FDM, STL et 3MF ;
- rendus techniques et visuels marketplace ;
- préparation des données structurées de la notice.

Les contrôles déterministes restent des scripts, pas des sous-agents. Chaque
tâche écrit dans son propre chemin.

## Phase NOTICE_AGENT

Lance le sous-agent notice avec BOM, vues, séquence et contrôles figés. Produis
`docs/montage.pdf` selon [references/livrables.md](references/livrables.md).
Le PDF et la BOM emploient exactement les noms, versions et quantités des
exports.

## Phase MARKETPLACE

Charge [references/marketplace.md](references/marketplace.md). Délègue
séparément :

- le rendu des visuels à partir du modèle figé ;
- le texte de fiche produit à partir de faits validés ;
- l'assemblage du paquet marketplace, de préférence déterministe.

Ne publie rien sans bouton `AskQuestion` explicite (Publier / Ne pas
publier). Prépare seulement le paquet et son rapport de conformité.

## Phase VERIFY_PACKAGE

Vérifie présence, ouverture, empreinte, unités et cohérence de chaque livrable.
Calcule les totaux du manifeste selon
[references/observabilite.md](references/observabilite.md). Ne remplace jamais
une métrique absente par zéro.

Verdict : `PASS`, `PASS_WITH_WARNINGS` ou `FAIL`.
Readiness : `prototype_only`, `print_ready` ou `production_ready`.

## Phase DONE

Retourne les chemins du paquet, le moteur, le verdict, les avertissements,
les vérifications non exécutées et les prochaines actions. `phase: done`.

## Codes d'arrêt

`E_SPEC_INCOMPLETE`, `E_APPROVAL_REQUIRED`, `E_MCP_UNAVAILABLE`,
`E_SOURCE_NOT_EDITABLE`, `E_GEOMETRY_INVALID`, `E_SLICER_FAILURE`,
`E_EXPORT_MISMATCH`, `E_DELIVERABLE_MISSING`, `E_COST_UNAVAILABLE`,
`E_INSTALL_TARGET_MISSING`, `E_MARKETPLACE_INCOMPLETE`, `E_USER_ABORT`.
