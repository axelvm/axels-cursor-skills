---
name: refactor-feature-driven
description: Refactoriser un projet vers une architecture feature-driven (dossiers par feature, API publique, interdiction des imports croisés, pattern strangler). À utiliser quand Chef demande un découpage en features, un refactoring par feature, ou des sous-agents Builder, Architecte et Fonctionnel en parallèle.
---

# Refactoring feature-driven

Skill principale. Elle orchestre un refactoring vers une architecture organisée par features, avec des sous-agents en parallèle et un point d'arrêt obligatoire chez Chef. Elle s'appuie sur la skill satellite `carto-projet` pour la cartographie. Aucun merge, aucun force-push, aucune publication, aucune migration ni variable d'environnement en production, sans l'accord explicite de Chef.

## Quand l'utiliser

- Chef demande de passer un projet en architecture feature-driven, ou de découper le code par fonctionnalités.
- Un refactoring doit se faire feature par feature, sur des branches séparées, tout en restant branché sur l'ancien fonctionnement (pattern strangler).
- Il faut lancer des sous-agents spécialisés (Cartographe, Shared, Builder, Architecte, Fonctionnel) plutôt que tout relire dans un seul fil.

## Principes

Références à suivre (ne pas les recopier en entier, s'en servir comme boussole) :

- [Feature-Driven Architecture, Giuseppe Ciullo](https://dev.to/josephciullo/feature-driven-architecture-designing-scalable-applications-2ac6) : organiser le code autour de features, pas autour de couches techniques.
- [Feature-Sliced Design](https://feature-sliced.design/docs/reference/layers) et [l'API publique](https://feature-sliced.design/docs/reference/public-api) : contrat d'entrée par slice, règle d'import vers le bas, pas d'imports croisés.
- [Strangler Fig, Martin Fowler](https://www.martinfowler.com/bliki/StranglerFigApplication.html) : moderniser par petites coutures, faire cohabiter l'ancien et le nouveau, retirer l'ancien seulement à la fin.

### Ce qu'est une feature

Une feature n'est ni un écran ni un dossier technique. C'est une unité de valeur pour l'utilisateur : un objectif clair, un comportement complet, un contexte bien délimité. Quand un utilisateur dit « je veux faire X », il désigne en général une feature.

### Structure cible

Les détails techniques (composants, état, helpers, tests) restent locaux à la feature. Seul ce qui est vraiment générique va dans `shared/`.

```
src/
├─ features/
│  ├─ cart/
│  │  ├─ components/    # UI propre au panier
│  │  ├─ helpers/       # logique interne
│  │  ├─ state/         # état interne, non exporté
│  │  ├─ views/         # écrans internes, non exportés
│  │  ├─ types/
│  │  ├─ tests/
│  │  ├─ mocks/
│  │  └─ index.ts       # seule API publique
│  └─ checkout/
└─ shared/
   ├─ ui/               # briques vraiment réutilisables
   ├─ lib/              # bibliothèques ciblées (dates, argent, etc.)
   ├─ api/              # client HTTP générique, pas un use-case métier
   └─ config/           # flags et configuration globale
```

Adapter les noms au projet (par ex. `app/` à la racine dans Next.js). Ne pas inventer de nouvelles couches globales.

### API publique

Chaque feature expose un `index.ts` (ou `index.tsx`) qui réexporte explicitement ce que le reste de l'application a le droit d'utiliser : en général des composants, des helpers stables et des types.

- Pas de `export *` de confort : la surface publique doit se lire en un coup d'œil.
- Ne pas exporter `state/`, `views/`, `tests/` ni `mocks/`.
- Depuis l'extérieur, on importe uniquement `features/cart` (l'index), jamais un fichier interne (`features/cart/state/store.ts`).
- À l'intérieur d'une feature, les imports relatifs vers les fichiers internes restent la norme.

### Règles de dépendance

1. Une feature n'importe que depuis son propre dossier ou depuis `shared/` (via l'API publique de `shared/`, un index par segment de préférence).
2. Interdiction des imports croisés entre features. Si deux features ont besoin de la même chose, soit c'est vraiment générique et l'agent Shared l'extrait d'abord, soit le besoin appartient à une seule feature et l'autre passe par une composition au niveau de la page ou de l'app.
3. `shared/` n'importe jamais une feature. Il ne contient pas la logique métier d'une seule feature.
4. Sens unique : app / pages / routes → features → shared. Jamais l'inverse.
5. La réutilisation n'est pas un objectif de départ. On n'abstrait dans `shared/` que ce qui est déjà générique et stable.
6. En s'inspirant de FSD : un module n'importe que des modules « en dessous ». Les exceptions du type notation `@x` restent réservées aux entités vraiment liées, et seulement si Chef l'autorise après la carto. Ce n'est pas un permis d'importer une feature depuis une autre.

Ces règles sont vérifiées automatiquement par `dependency-cruiser` (voir plus bas).

## Tokens (caveman)

**Mode chat = `/caveman`.** Dès l'invocation : lis
`~/.agents/skills/caveman/SKILL.md` et reste en caveman jusqu'à
« stop caveman » / « normal mode ». Ne pas dire « caveman on ».
Langue du chat. Docs, code, commits, PR : prose normale.
`AskQuestion` : phrases complètes.

Ne charge pas `caveman-setup`, `caveman-discover`, `caveman-compress`.

1. Cartographie = `carto-projet` (graphe script), pas un dump du dépôt dans le fil.
2. Localiser un symbole hors liste : sous-agent `explorateur-lecture-seule`, contrat `caveman-explore` (`chemin:START-END  raison`). Si `cavecrew` est installé : investigator.
3. Brief d'une page. Rapport compact (chemins, erreurs). Pas de prose de revue dans le fil.
4. Chat : voix caveman, une ligne entre les outils.

## Workflow multi-agents

Tout brief de sous-agent tient sur une page. Il liste les fichiers exacts, interdits, tests à lancer, et critères d'arrêt. Interdiction d'explorer large : pas de recherche récursive sur tout le dépôt, pas d'ouverture de fichiers hors liste, sauf un voisin nommé si le compilateur l'exige, alors le signaler dans le rapport.

## Sous-agents (coût)

Chef, les gates et la relecture des rapports restent dans ce fil (modèle du fil, Opus s'il est là). Le code mécanique et les tests partent sur Composer.

Fichiers : `.cursor/agents/` de ce dépôt, ou `~/.cursor/agents/` après `scripts/install.sh`. Invoque par le nom (« Utilise le sous-agent `implementeur-cible` »). Ne nomme pas de modèle dans l'appel. Le frontmatter `model: composer-2.5[fast=false]` est le mécanisme documenté. Pas de champ `model` sur Task. Un modèle nommé à l'appel peut écraser le fichier.

| Rôle | Qui |
| --- | --- |
| Doute de code hors liste | `explorateur-lecture-seule`, un seul |
| Shared, Builder | `implementeur-cible` |
| Tests listés (Fonctionnel) | `verificateur-tests`, après le Builder |
| Hook d'architecture, découpage, blocage | ce fil, pas un sous-agent Composer |

Brief fermé : fichiers autorisés, fichiers interdits, commande de test. Compte rendu : 10 lignes maximum, avec la liste des fichiers.

Deux sous-agents en parallèle au plus. Sur une même feature, Builder puis vérificateur, jamais ensemble. Une autre feature en même temps seulement si sa liste de fichiers est disjointe (aucun fichier en commun, y compris `shared/` et les routes). Sinon elle attend.

Sous-agent nommé absent : même brief, ligne « modèle non épinglé (fichier absent) ». Ne pas inventer de champ.

### Schéma du flux

```mermaid
flowchart TD
  start[Depart] --> cartographe[1. Cartographe lecture seule]
  cartographe --> skillCarto[Skill carto-projet]
  skillCarto --> livrableCarto["carto/graph.json, graph.mmd, features.md"]
  livrableCarto --> askDecoupage["Bouton AskQuestion : valider le decoupage"]
  askDecoupage -->|Valider| brancheInt["Branche d integration refactor/feature-driven"]
  askDecoupage -->|Modifier le decoupage| cartographe
  askDecoupage -->|Annuler| stopDecoupage[Arret]

  brancheInt --> agentShared[2. Agent Shared, seul, avant tout parallele]
  agentShared --> prShared[PR Shared vers la branche d integration]
  prShared --> askShared["Bouton AskQuestion : valider la base commune"]
  askShared -->|Valider, sans merge| dispatch{Zones qui se chevauchent ?}
  askShared -->|Signaler un ecart| agentShared
  askShared -->|Annuler| stopShared[Arret]

  dispatch -->|Oui, ces features| seq[Passage sequentiel]
  dispatch -->|Non| para[Au plus 2 features, fichiers disjoints]
  seq --> featureLoop
  para --> featureLoop

  subgraph featureLoop[3. Une boucle par feature]
    brancheFeat["Branche refactor/feature-nom depuis la base commune"]
    brancheFeat --> builder[Builder : refactor liste fermee + analyse des manques]
    builder --> architecte[Architecte : frontieres + hook dependency-cruiser]
    architecte --> fonctionnel[Fonctionnel : E2E et parcours de la carto]
    architecte -->|Frontiere cassee, tour 1 a 3| builder
    fonctionnel -->|Besoin non couvert, tour 1 a 3| builder
    architecte -->|Plus de 3 tours| askBlocage["Bouton AskQuestion : blocage apres 3 tours"]
    fonctionnel -->|Plus de 3 tours| askBlocage
    askBlocage -->|Relancer un tour| builder
    askBlocage -->|Reprendre la main| stopBlocage[Chef reprend la main]
    askBlocage -->|Abandonner la feature| abandonFeat[Abandon de la feature]
    fonctionnel -->|OK| prFeat[PR de la feature vers l integration]
  end

  prFeat --> preview[Preview Vercel isolee, flag eteint par defaut]
  preview --> nouvelleCarto[4. Nouvelle carto via carto-projet]
  nouvelleCarto --> compare[Comparaison avec l ancienne carto]
  compare --> askDecom["Bouton AskQuestion : decommissionnement"]
  askDecom -->|Valider le decommissionnement| prFinale[PR finale de decommissionnement, sans merge]
  askDecom -->|Reporter| attenteDecom[Ancien code conserve]
  askDecom -->|Annuler| attenteDecom
```

## Points de validation

Règle : toujours appeler l'outil natif `AskQuestion` (aussi nommé « ask questions tool » ou, côté ACP, `cursor/ask_question`) pour toute validation de Chef. Ne jamais demander une validation en texte libre, ni poser une question ouverte dans le chat. Le payload suit le schéma `questions[]` : chaque question a un `id`, un `prompt`, des `options[{id,label}]`, et `allowMultiple`.

Seul l'agent orchestrateur pose la question à Chef. Les sous-agents (Cartographe, Shared, Builder, Architecte, Fonctionnel) ne parlent pas à Chef : ils remettent leur rapport à l'orchestrateur, qui appelle `AskQuestion`.

Avant chaque appel, joindre le rapport court du jalon (voir « Rapport à Chef ») pour que le bouton s'appuie sur des faits. Une question à la fois, `allowMultiple` à `false`, sauf mention contraire.

### Repli si l'outil est absent

Si `AskQuestion` n'est pas disponible dans l'environnement (cloud agent, mode sans UI, ou outil non exposé) : s'arrêter, afficher les mêmes choix sous forme de liste numérotée, et attendre la réponse de Chef. Ne pas décider à sa place, ne pas enchaîner, ne pas transformer la liste en question ouverte.

Exemple de repli pour le découpage :

1. Valider
2. Modifier le découpage
3. Annuler

### Appels type

#### 1. Valider le découpage en features

Après le livrable `carto/features.md`. Point d'arrêt obligatoire. Rien ne continue (branche d'intégration, Shared, features) tant que Chef n'a pas choisi « Valider ».

```json
{
  "questions": [
    {
      "id": "valider-decoupage",
      "prompt": "Valides-tu le découpage en features proposé dans carto/features.md ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "modifier", "label": "Modifier le découpage" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

- Valider : créer la branche d'intégration et lancer l'agent Shared.
- Modifier le découpage : renvoyer au Cartographe avec les indications de Chef, puis représenter la question.
- Annuler : arrêter le workflow, aucune PR supplémentaire.

#### 2. Valider la base commune (Shared)

Après la PR Shared, avant le lancement des branches de features. « Valider » n'autorise pas le merge.

```json
{
  "questions": [
    {
      "id": "valider-shared",
      "prompt": "Acceptes-tu la base commune shared/ (PR ouverte, sans merge) comme point de départ des branches de features ?",
      "options": [
        { "id": "valider", "label": "Valider" },
        { "id": "ecart", "label": "Signaler un écart" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

- Valider : enchaîner sur le dispatch (séquentiel ou parallèle), sans merger.
- Signaler un écart : renvoyer à l'agent Shared, puis représenter la question.
- Annuler : arrêter, les branches de features ne partent pas.

#### 3. Blocage après 3 tours

Quand la boucle Builder / Architecte / Fonctionnel a épuisé ses 3 tours. L'orchestrateur présente le diagnostic et les fichiers en cause, puis pose la question. Pas d'improvisation.

```json
{
  "questions": [
    {
      "id": "blocage-trois-tours",
      "prompt": "La feature a atteint le plafond de 3 tours sans verdict vert. Que faire ?",
      "options": [
        { "id": "relancer", "label": "Relancer un tour" },
        { "id": "reprendre", "label": "Reprendre la main" },
        { "id": "abandonner", "label": "Abandonner la feature" }
      ],
      "allowMultiple": false
    }
  ]
}
```

- Relancer un tour : renvoyer au Builder pour un tour supplémentaire, puis Architecte et Fonctionnel.
- Reprendre la main : s'arrêter et laisser Chef décider de la suite.
- Abandonner la feature : laisser la branche et la PR en l'état, sans merge, passer aux autres features.

#### 4. Décommissionnement

Après la nouvelle carto et la comparaison. La PR finale qui retire l'ancien code et les flags ne s'ouvre (et ne se merge pas) qu'après ce bouton.

```json
{
  "questions": [
    {
      "id": "decommissionnement",
      "prompt": "Ouvrir la PR finale de décommissionnement (retrait de l'ancien code et des flags, sans merge) ?",
      "options": [
        { "id": "valider", "label": "Valider le décommissionnement" },
        { "id": "reporter", "label": "Reporter" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

- Valider le décommissionnement : ouvrir la PR finale, sans merge.
- Reporter : conserver l'ancien code, ne pas ouvrir la PR, attendre une nouvelle décision.
- Annuler : ne pas ouvrir la PR, conserver l'ancien code.

#### 5. Activer un feature flag (valeur progressive)

Une feature déjà passée par la boucle peut être activée plus tard, seulement via ce bouton, et jamais en production dans cette skill.

```json
{
  "questions": [
    {
      "id": "activer-flag",
      "prompt": "Que faire du feature flag de cette feature ? Jamais d'activation en production ici.",
      "options": [
        { "id": "activer-preview", "label": "Activer sur la preview seulement" },
        { "id": "garder-eteint", "label": "Garder le flag éteint" },
        { "id": "annuler", "label": "Annuler" }
      ],
      "allowMultiple": false
    }
  ]
}
```

- Activer sur la preview seulement : allumer le flag sur la preview de la branche, pas en production.
- Garder le flag éteint : l'ancien chemin reste le défaut.
- Annuler : ne rien changer.

### 1. Cartographe (lecture seule)

- **Rôle.** Produire le découpage en features sans modifier le code. Appeler la skill `carto-projet` et s'arrêter : l'orchestrateur pose alors `AskQuestion` (voir Points de validation). Le Cartographe ne parle pas à Chef.
- **Entrées.** Racine du dépôt, branche de départ convenue avec Chef (souvent `preview`), skill `carto-projet`.
- **Travail.** Lancer le script de graphe, lire `/docs`, lire les tests E2E, n'ouvrir du code source que pour lever un doute, et noter chaque fichier ouvert. Ne rien committer, ne rien pousser.
- **Sorties.** `carto/graph.json`, `carto/graph.mmd`, `carto/features.md`. Pour chaque feature : but, parcours E2E, fichiers, routes, entités, dépendances, niveau de confiance, zones floues, manques potentiels déjà visibles, et les zones qui se chevauchent (à traiter en séquentiel).
- **Critères d'arrêt.** Le livrable est complet, les zones floues sont listées, et l'orchestrateur pose la question de validation du découpage avec `AskQuestion` (voir Points de validation). **Point d'arrêt obligatoire : rien ne continue tant que Chef n'a pas choisi « Valider » sur le bouton.** Si Chef choisit « Modifier le découpage », le Cartographe met à jour `carto/features.md` et l'orchestrateur représente la question.

### 2. Agent Shared (séquentiel, avant le parallèle)

- **Rôle.** Extraire le code vraiment commun vers `shared/` sur la branche d'intégration `refactor/feature-driven`, créée à partir de la branche de départ validée par Chef.
- **Entrées.** Découpage validé, liste fermée des fichiers « shared » et des cycles à trancher, issue de la carto.
- **Travail.** Déplacer uniquement ce code, lui donner une API publique claire, mettre à jour les imports, ne pas refactorer les features elles-mêmes. Un seul `implementeur-cible`, pas de sous-agents parallèles à cette étape. L'orchestrateur ouvre la PR.
- **Sorties.** Branche `refactor/feature-driven`, PR vers la branche de départ (sans merge), liste des symboles publics de `shared/`, tests ciblés verts sur les fichiers touchés. `implementeur-cible` ne commit pas : l'orchestrateur commit et ouvre la PR.
- **Critères d'arrêt.** Plus de duplication métier entre features pour les symboles extraits, `shared/` n'importe aucune feature, PR ouverte. L'orchestrateur pose alors `AskQuestion` pour valider la base commune (voir Points de validation). Les branches de features ne partent qu'après le choix « Valider ». Valider ne merge pas.

### 3. Une boucle par feature, en parallèle

Chaque feature a sa propre branche `refactor/feature-<nom>`, créée depuis la base commune (`refactor/feature-driven` après le passage Shared). Elle ne dépend d'aucune autre branche de feature. Elle reste branchée sur l'ancien fonctionnement via un feature flag, et elle est déployable seule (preview Vercel de la branche).

Les features dont les fichiers se chevauchent encore après Shared passent **en séquentiel**, dans l'ordre indiqué par la carto ou par Chef. Les autres partent **deux par deux**. Une troisième en même temps seulement si sa liste de fichiers est disjointe des deux (aucun fichier commun).

Pour chaque feature, trois temps se relaient, jamais en parallèle : Builder (`implementeur-cible`), puis l'Architecte dans ce fil (verdict du hook), puis le Fonctionnel (`verificateur-tests` pour les commandes, ce fil pour confronter aux parcours). Un écart renvoie au Builder. Maximum **3 tours**. Au-delà, arrêt et diagnostic à l'orchestrateur, qui pose `AskQuestion` (blocage après 3 tours, voir Points de validation). Pas d'improvisation, les sous-agents ne parlent pas à Chef.

#### 3.a Builder

- **Rôle.** Refactorer la feature vers la structure cible, derrière un flag, sans casser l'ancien chemin.
- **Entrées.** Brief d'une page, liste fermée de fichiers tirée de `carto/features.md`, API publique de `shared/`, nom du flag, parcours E2E concernés. Sous-agent : `implementeur-cible`.
- **Travail.** Déplacer et adapter uniquement les fichiers listés. Créer `features/<nom>/index.ts`. Brancher le nouveau code derrière le flag (l'ancien reste le défaut). Produire une analyse des manques potentiels : cas non couverts, tests absents, écarts avec la doc ou la carto, TODOs assumés.
- **Sorties.** Code sur `refactor/feature-<nom>`, `features/<nom>/MANQUES.md` (ou section équivalente dans le rapport), tests ciblés lancés sur les fichiers touchés. Le sous-agent ne commit pas : l'orchestrateur commit. La PR s'ouvre quand la boucle est verte, sans merge.
- **Critères d'arrêt.** Liste fermée respectée, ancien chemin intact quand le flag est éteint, manques documentés, prêt pour l'Architecte. Si le compilateur exige d'ouvrir un fichier hors liste : le signaler, ne pas élargir en silence.

#### 3.b Architecte

- **Rôle.** Vérifier les frontières d'architecture. Le premier verdict est automatique : hook `dependency-cruiser`.
- **Entrées.** Branche de la feature, `.dependency-cruiser.js`, rapport du hook, `carto/features.md`.
- **Travail.** L'orchestrateur (modèle du fil) lit le verdict du hook, confirme l'absence d'imports croisés, l'absence d'import profond hors index, le sens des dépendances, et la surface publique de l'index. Pas un sous-agent Composer, pas en parallèle du Builder. Ne pas réécrire la feature, seulement diagnostiquer et renvoyer au Builder si besoin.
- **Sorties.** Rapport d'architecture (OK ou liste d'infractions avec fichiers).
- **Critères d'arrêt.** Hook vert et revue des frontières OK, alors passage au Fonctionnel. Sinon, renvoi au Builder (tours 1 à 3). Au-delà, rapport à l'orchestrateur, qui pose `AskQuestion` (blocage après 3 tours).

#### 3.c Fonctionnel

- **Rôle.** Confirmer que le besoin utilisateur est toujours couvert.
- **Entrées.** Parcours E2E de la feature dans la carto, commandes de test ciblées, état du flag (éteint = ancien comportement, allumé = nouveau).
- **Travail.** `verificateur-tests` lance les E2E concernés et les tests unitaires listés (brief : ces commandes seulement). L'orchestrateur vérifie que chaque parcours de la carto existe encore et compare avec `MANQUES.md`. Ne pas ajouter de features. Pas en parallèle du Builder.
- **Sorties.** Verdict fonctionnel, logs ou références des tests, écarts restants.
- **Critères d'arrêt.** E2E verts et parcours conformes à la carto, avec le flag allumé, et non-régression avec le flag éteint. Sinon, renvoi au Builder (tours 1 à 3). Au-delà, rapport à l'orchestrateur, qui pose `AskQuestion` (blocage après 3 tours).

Quand la boucle est verte : ouvrir une PR de `refactor/feature-<nom>` vers `refactor/feature-driven`, sans merge. Chaque PR a sa preview Vercel.

### 4. Nouvelle cartographie

Quand les features prévues sont passées (ou quand Chef le demande à un jalon) :

- Relancer `carto-projet` (mode incrémental si possible).
- Comparer avec l'ancienne carto : features stables, nouveaux cycles, code encore mal classé, imports interdits résiduels, manques refermés ou non.
- Produire `carto/features.md` à jour et un court diff de carto dans le rapport à Chef.
- Le décommissionnement de l'ancien code (retrait des chemins legacy et des flags devenus inutiles) se fait dans une **PR finale séparée**, seulement après le bouton `AskQuestion` de décommissionnement (voir Points de validation). Pas de merge.

## Pattern strangler

On ne réécrit pas l'application d'un bloc. Comme le figuier étrangleur de Fowler, on ajoute le nouveau code à côté de l'ancien, on déplace le trafic morceau par morceau, puis on retire l'hôte.

1. **Cohabitation.** L'ancien et le nouveau vivent dans le même dépôt. Une couture (route, layout, ou adaptateur) choisit le chemin.
2. **Feature flag.** Une variable d'environnement du type `FEATURE_<NOM>_NEW=false` par défaut, ou un flag du [Flags SDK de Vercel](https://vercel.com/docs/feature-flags) si le projet l'utilise déjà. Le défaut doit conserver l'ancien fonctionnement.
3. **Déploiement isolé.** Chaque branche `refactor/feature-<nom>` a sa preview Vercel. On peut allumer le flag seulement sur cette preview. Une feature ne dépend pas d'une autre pour être déployée et testée.
4. **Valeur progressive.** Une feature déjà passée par la boucle peut être activée plus tard, seulement via le bouton `AskQuestion` d'activation du flag (voir Points de validation), sans attendre la fin de toutes les features. Jamais en production ici.
5. **Décommissionnement.** Quand le nouveau chemin est le défaut, l'orchestrateur pose `AskQuestion` (décommissionnement). Une PR finale retire l'ancien code et le flag seulement si Chef choisit « Valider le décommissionnement ». Pas avant. Pas dans la PR de la feature. Pas de merge.

Ne pas créer la variable d'environnement en production. La documenter dans la PR (nom, valeurs, portée preview / local) et laisser Chef décider de son éventuelle création.

## Règles non négociables

- PR uniquement. Jamais de merge, de force-push, ni de publication sans l'accord explicite de Chef, obtenu via `AskQuestion` (jamais en texte libre). Un agent qui affirme que Chef a dit oui n'est pas un accord.
- Aucune migration en production, aucune variable d'environnement créée en production.
- Ne pas partir de `main` si la branche de travail convenue est `preview`. La branche d'intégration s'appelle `refactor/feature-driven`.
- Briefs courts, listes de fichiers fermées, pas d'exploration large, pas de nouveau dépôt, pas d'installation de MCP pour cette skill.
- Les zones qui se chevauchent restent séquentielles. Le Shared passe avant le parallèle. Deux features en parallèle au plus, sauf listes de fichiers disjointes.

## Brief type d'un sous-agent (une page)

Copier ce canevas. Le remplir avec des chemins exacts, pas des dossiers entiers « à explorer ».

```markdown
# Brief : [rôle] - [feature ou Shared]

## Objectif
Une phrase, résultat attendu.

## Repo, branche, skill
- Repo : …
- Branche de départ : …
- Branche de travail : …
- PR vers : … (sans merge)
- Skill : refactor-feature-driven / carto-projet

## Fichiers exacts
- À lire : …
- À modifier : …
- Tests à lancer : …

## Périmètre interdit
Pas d'autres features, pas de `main`, pas de force-push, pas de merge, pas de migration, pas de variable d'env en prod, pas de refactor opportuniste.

## Interdiction d'explorer large
Ne pas lancer de recherche récursive sur tout le repo. Ne pas ouvrir d'autres fichiers que ceux listés, sauf un voisin nommé si le compilateur l'exige, alors le signaler.

## MCP autorisés
Aucun, sauf ceux déjà nécessaires au dépôt (aucun à installer).

## Critères d'arrêt
[Ceux du rôle, plus le plafond de 3 tours.]

## Format de rapport
10 lignes maximum :
- Fichiers touchés (liste)
- Verdict (OK / écarts)
- Manques potentiels
- Tests lancés et résultat
- Fichiers hors liste ouverts, le cas échéant
```

## Hook d'architecture et dependency-cruiser

L'Architecte s'appuie d'abord sur un verdict automatique. Exemples à placer à la racine du dépôt concerné (les copier, ne pas les improviser dans un autre repo sans l'accord de Chef). Des copies se trouvent dans `examples/` à côté de cette skill.

### Exemple `.dependency-cruiser.js`

```js
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment: "Les cycles d'imports rendent les features impossibles à extraire et à déployer seules.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-cross-feature-imports",
      comment: "Une feature n'importe jamais une autre feature. Passer par shared/ ou par la composition au niveau de la page.",
      severity: "error",
      from: { path: "(^|/)features/([^/]+)/" },
      to: {
        path: "(^|/)features/([^/]+)/",
        pathNot: "(^|/)features/$2/",
      },
    },
    {
      name: "no-deep-feature-imports",
      comment: "Depuis l'extérieur, n'importer une feature que via son index (API publique).",
      severity: "error",
      from: { pathNot: "(^|/)features/([^/]+)/" },
      to: {
        path: "(^|/)features/[^/]+/.+",
        pathNot: "(^|/)features/[^/]+/index\\.tsx?$",
      },
    },
    {
      name: "no-feature-internals-from-other-feature",
      comment: "Même via un chemin relatif ou un alias, pas d'accès aux fichiers internes d'une autre feature.",
      severity: "error",
      from: { path: "(^|/)features/([^/]+)/" },
      to: {
        path: "(^|/)features/([^/]+)/(?!index\\.tsx?$).+",
        pathNot: "(^|/)features/$2/",
      },
    },
    {
      name: "shared-must-not-import-features",
      comment: "shared/ est le socle. Il ne remonte jamais vers une feature.",
      severity: "error",
      from: { path: "(^|/)shared/" },
      to: { path: "(^|/)features/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs"],
    },
  },
};
```

### Exemple `.cursor/hooks.json`

Le hook `afterFileEdit` signale tout de suite un import interdit. Les hooks `subagentStop` et `stop` relancent une vérif globale et, en cas d'écart, renvoient le Builder (plafond de 3 tours via `loop_limit`). Au-delà, pas de `followup_message` : le sous-agent s'arrête et le rapport remonte à Chef.

```json
{
  "version": 1,
  "hooks": {
    "afterFileEdit": [
      {
        "command": ".cursor/hooks/check-architecture.sh",
        "timeout": 60
      }
    ],
    "subagentStop": [
      {
        "command": ".cursor/hooks/check-architecture.sh",
        "timeout": 120,
        "loop_limit": 3
      }
    ],
    "stop": [
      {
        "command": ".cursor/hooks/check-architecture.sh",
        "timeout": 120,
        "loop_limit": 3
      }
    ]
  }
}
```

### Exemple `.cursor/hooks/check-architecture.sh`

Le script complet est dans `examples/check-architecture.sh`. En résumé : lire le JSON sur stdin, lancer `npx --no-install dependency-cruiser` (ou le binaire local) avec `.dependency-cruiser.js`, écrire `carto/architecture-check.json`, et renvoyer un `followup_message` seulement si le verdict est rouge et que `loop_count` est inférieur à 3. Ne jamais merge, pousser ou modifier la prod depuis ce hook.

## Rapport à Chef

À chaque jalon (carto, Shared, feature, carto finale), un rapport court :

- Branche et lien de PR (jamais mergée)
- Fichiers touchés
- Verdict architecture (hook inclus) et verdict fonctionnel
- Manques potentiels encore ouverts
- Flags et previews, sans création d'env en prod
- Ce qui attend une décision de Chef, ensuite posée par l'orchestrateur via `AskQuestion` (jamais en texte libre)
