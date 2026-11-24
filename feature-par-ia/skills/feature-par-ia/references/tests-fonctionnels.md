# Rédaction des tests fonctionnels

Ces tests sont d'abord **pour un humain**. Ils vivent dans le document
de feature. Les fichiers TU et TE2E n'arrivent qu'après GATE_TESTS,
dans WRITE_TESTS, avant le build de l'étape.

## Structure imposée (ne pas s'en écarter)

```markdown
### Titre du test

- Description : on teste {{la feature / l'étape}}, en exerçant {{le
  comportement}}, et on s'attend à {{le résultat observable}}.
  - Input : …
  - Output attendu : …
```

Quatre éléments, toujours :

| Élément | Rôle |
| --- | --- |
| **Titre** | Phrase courte, unique dans le document, verbe à l'infinitif ou fait observable (`Refuse un panier vide à la commande`). |
| **Description** | Une à trois phrases. Cite la feature (ou l'étape), le comportement exercé, le comportement attendu. |
| **Input** | État de départ + action. Données concrètes (pas « un utilisateur » : « un client connecté, panier avec 2 lignes : A ×1 à 10 €, B ×2 à 5 € »). |
| **Output attendu** | Résultat observable : UI, message, état métier, refus, montant. Pas un nom de fonction. |

## Niveau de détail

Assez précis pour qu'un QA reproduise sans poser de question, et assez
fonctionnel pour qu'un changement d'implémentation ne casse pas le texte.

- Donne des valeurs (quantités, montants, identifiants métier visibles).
- Nomme l'acteur (visiteur, client connecté, admin).
- Dis **où** ça se voit (page, e-mail, récapitulatif) si c'est E2E.
- Sépare clairement l'input de l'output : pas de « quand X alors Y » tout
  mélangé dans une seule ligne.

## Couverture minimale par étape

Pour chaque étape, au moins :

1. **Nominal** — le happy path de l'étape.
2. **Refus / erreur** — entrée invalide, droit manquant, ressource absente.
3. **Bord utile** — doublon, zéro, déjà-fait, idempotence, si ça existe
   dans le périmètre de l'étape.

N'invente pas de cas hors du découpage validé. Si un cas important
déborde de l'étape, signale-le et propose de l'ajouter au découpage
(ça re-déclenche GATE_DECOUPAGE pour cette modification).

## Interdit

- Mentionner des fichiers, mocks, spies, HTTP status internes, SQL.
- Écrire « le service retourne `AddItemResult` ».
- Des titres génériques (`Test 1`, `Cas nominal`, `Ça marche`).
- Copier-coller le même test en changeant un mot.
- Tester deux comportements indépendants dans un seul cas : scinde.

## Lien avec les fichiers de tests (après GATE_TESTS)

WRITE_TESTS matérialise les deux listes validées, avant BUILD_STEP :

- Un fichier ou un `it(...)` par TE2E.
- **Même titre** que dans le document.
- Ajoute sous le TE2E documenté la ligne `_Automatisé : \`chemin\``.
- Le TE2E automatisé échoue tant que le métier n'est pas là. Ne le skip
  pas, ne le marque pas `todo` une fois l'étape en BUILD_STEP.
- Les TU validés dans la 4ᵉ partie deviennent les fichiers de TU, avec
  le commentaire fonctionnel. Eux aussi échouent tant que BUILD_STEP
  n'a pas remplacé les stubs.

## Lien avec les TU (phase SPEC, puis WRITE_TESTS)

Les TU ne remplacent pas les TE2E. Un TU cible une unité de logique ;
le TE2E cible un comportement utilisateur / métier de bout en bout
(même s'il est encore étroit, à l'échelle de l'étape).

En SPEC, les TU sont rédigés dans le document pour être validés avec
les TE2E. Leurs fichiers n'existent qu'à partir de WRITE_TESTS.

Si un comportement n'a de sens qu'au niveau d'une fonction pure, il
va dans les TU et dans la 4ᵉ partie du document, pas dans les E2E.

## Commentaire obligatoire au-dessus de chaque TU

Reproduis le même niveau de détail, dans la langue de la conversation :

```ts
/**
 * Titre : Refuse un article sans identifiant
 * Description : On teste l'ajout au panier. Un article sans identifiant
 *   est présenté ; le panier reste inchangé et l'ajout est rejeté.
 * Input : panier vide ; article { id: "", label: "Thé", quantity: 1 }.
 * Output attendu : erreur métier "identifiant obligatoire" ;
 *   panier toujours vide.
 */
```

Adapte la syntaxe de commentaire au langage (`//`, `"""`, `--`).
Le titre dans le commentaire = nom du test dans le runner autant que
possible.
