# Exemple de document (référence agent)

Ceci n'est **pas** une feature du repo. Recopie la structure, pas le
métier. Feature fictive : `panier-achat`.

```markdown
# Panier d'achat

## Résumé

Un visiteur peut constituer un panier d'articles, en modifier les
quantités, et voir un total TTC à jour avant de commander. La commande
est refusée si le panier est vide. Le stock n'est pas réservé à ce
stade : c'est hors-scope.

### Points principaux

- Ajouter un article identifié, avec une quantité entière positive.
- Modifier la quantité d'une ligne déjà présente, ou la retirer.
- Recalculer le total TTC à chaque changement.
- Refuser la commande d'un panier vide.

### Découpage

1. Ajouter un article — création de ligne, rejet si identifiant ou quantité invalide.
2. Recalculer le total — somme TTC après chaque mutation du panier.
3. Commander — acceptation si au moins une ligne, refus si vide.

## Features liées

- [[catalogue-articles]] — le panier ne connaît que `id` / `label` / `unitPriceTtc`
  exposés par `src/catalog/article.ts`, importés dans `src/cart/add-item.ts`.
- [[auth-session]] — lien prévu, pas encore câblé : le panier actuel n'est
  pas rattaché à un utilisateur (`src/cart/cart.ts` n'importe pas encore
  `src/auth/session.ts`).

## Tests fonctionnels E2E

### Étape 1 — Ajouter un article

#### Ajoute une première ligne dans un panier vide

- Description : on teste l'ajout au panier. Un client pose un article
  connu, quantité 1, dans un panier vide. Une seule ligne apparaît avec
  ce libellé et cette quantité.
  - Input : panier vide ; article « Thé vert », id `tea-green`, quantité 1,
    prix unitaire TTC 8 €.
  - Output attendu : panier à 1 ligne « Thé vert » ×1 ; total affiché 8 €.

_Automatisé : `tests/e2e/panier-achat/etape-1-ajouter-un-article.test.ts`_

#### Refuse un article sans identifiant

- Description : on teste l'ajout au panier. Un article sans identifiant
  est présenté ; l'ajout est rejeté et le panier ne change pas.
  - Input : panier vide ; article { id: "", label: "Thé", quantity: 1 }.
  - Output attendu : message « identifiant obligatoire » ; panier toujours vide.

_Automatisé : `tests/e2e/panier-achat/etape-1-ajouter-un-article.test.ts`_

#### Incrémente la quantité si l'article est déjà dans le panier

- Description : on teste l'ajout au panier. Le même article est ajouté
  une seconde fois ; aucune nouvelle ligne n'est créée, la quantité
  existante augmente.
  - Input : panier avec « Thé vert » ×1 ; nouvel ajout `tea-green` ×1.
  - Output attendu : toujours 1 ligne « Thé vert » ×2 ; total 16 €.

_Automatisé : `tests/e2e/panier-achat/etape-1-ajouter-un-article.test.ts`_

### Étape 2 — Recalculer le total

_Les tests de cette étape seront rédigés au moment venu._

### Étape 3 — Commander

_Les tests de cette étape seront rédigés au moment venu._

## Tests unitaires

### `src/cart/add-item.ts`

_Fichier de TU : `src/cart/add-item.test.ts`_

_Chaque ligne du tableau a son bloc titre / description / input / output. Un seul est déplié ici._

#### Refuse un article sans identifiant

- Description : on teste l'ajout au panier. Un article sans identifiant
  est présenté ; l'ajout est rejeté et le panier ne change pas.
  - Input : panier vide ; article { id: "", label: "Thé", quantity: 1 }.
  - Output attendu : erreur métier « identifiant obligatoire » ; panier toujours vide.

| Test | Comportement couvert |
| --- | --- |
| Ajoute une première ligne dans un panier vide | une ligne, quantité demandée |
| Refuse un article sans identifiant | erreur métier, panier inchangé |
| Refuse une quantité non positive | erreur métier, panier inchangé |
| Incrémente la quantité si l'article est déjà dans le panier | pas de doublon de ligne |
```
