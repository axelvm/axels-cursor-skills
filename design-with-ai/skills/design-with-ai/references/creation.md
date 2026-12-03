# Création

Pour le design à créer, On repère les éléments à créer dans le contenu du prompt.
On liste les particularités du design à réaliser
On questionne l'utilisateur sur ces choix et propose des précisions :

- Quels types de couleurs (si ce n'est pas déjà demandé)
- Souhaitez vous des animations
- Souhaitez vous utilisé des bibliothèques de composants spécifiques
- …

## Analyse

1. Extraire du contenu les surfaces (pages, blocs, états).
2. Lister les particularités (typo, densité, ton, contraintes).
3. Poser les précisions manquantes via `AskQuestion` (boutons, options concrètes).
4. Ne pas figer une palette, une lib ou des animations sans réponse.

## Liste (obligatoire dans le .md)

```markdown
## Particularités

- …

## Questions ouvertes

- Couleurs : …
- Animations : …
- Bibliothèques de composants : …
```

N’enchaîne pas vers Figma tant que les questions ouvertes du brief
n’ont pas de réponse (GATE_BRIEF).
