# Développement

- On créé un plan du développement (mode plan de cursor)
- On Ajoute ce plan dans le doc
- On fait valider le plan à l'utilisateur via `AskQuestion` (boutons)
- On Lance le développement une fois le plan validé

## Plan (avant code)

1. `SwitchMode` → Plan.
2. Plan concret : fichiers, tokens `styles/`, composants, libs **déjà
   présentes** vs libs à demander.
3. Copier le plan dans le `.md` (section Plan de développement).
4. GATE_PLAN. Pas de code dans le même tour.

## Règles de développement

- On créé des composants unitaires et réutilisables
- On met le CSS commun dans le dossier style de la racine et on l'organise en thématique si nécessaire :
	- ex : la class .report ne concerne que le style de la partie admin on la met dans un sous dossier admin/admin.css(scss)
- On fait en sorte pour le placement et autre d'utiliser les classes tailwindcss à disposition, sans trop forcer sur la taille des classes.
- On utilise si on peut les composants de librairies UX UI reconnus. Et on n'installe pas trop de librairies différentes.
- En cas de doute : `AskQuestion` avec options concrètes. On n'installe rien sans le bouton d'accord.

## Mapping repo

Suis d’abord l’organisation déjà en place. Sinon, convention par défaut :

| Intention | Où |
| --- | --- |
| Tokens, :root, @theme | `styles/globals.css` (ou scss global sous `styles/`) |
| Thème d’un domaine (ex. admin) | `styles/<domaine>/` |
| Style d’un composant | le fichier du composant / de la vue |
| Layout, spacing, flex/grid | classes Tailwind, utilitaires courts |

Pas de nouvelle lib UI (shadcn, Framer, GSAP, etc.) sans bouton `AskQuestion` d'accord.
Préférer ce qui est déjà dans le projet.

BUILD : un sous-agent `implementeur-cible` sur la liste fermée du plan,
puis un `verificateur-tests`. Le fil principal garde la relecture
visuelle. Après BUILD : vérifier le flux dans le navigateur (règle du repo).
Mettre `phase: done` quand le livrable visuel correspond au Figma validé
(écarts documentés dans Décisions).
