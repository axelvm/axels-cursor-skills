# Fabricabilité et qualité FDM

Charge cette référence pendant `CHECK_MODEL` et `VERIFY_PACKAGE`.

Statuts : `PASS`, `FAIL`, `WARNING`, `NOT_RUN`, `NOT_APPLICABLE`.
Une vérification sans preuve ne peut pas être `PASS`.

## Contrôles bloquants

Pour chaque pièce finale :

- unités, origine et dimensions hors-tout conformes ;
- volume contenu dans le volume utile de l'imprimante ;
- maillage fermé et manifold ;
- normales cohérentes vers l'extérieur ;
- aucune auto-intersection, face interne non voulue, géométrie dégénérée ou
  épaisseur nulle ;
- transformations d'échelle appliquées avant mesure et export ;
- composants imprimables séparés correctement ;
- épaisseurs et détails fonctionnels présents ;
- aucune intersection d'assemblage non intentionnelle ;
- débattements et degrés de liberté attendus ;
- ordre de montage réalisable et accès aux outils ;
- supports enfermés absents ou explicitement sacrificiels/solubles ;
- orientation définie et justifiée.

Dans Blender, une échelle non uniforme non appliquée bloque la validation
d'épaisseur. Dans Fusion 360, exécute l'analyse d'interférences si disponible.

## Avertissements possibles

- triangles très allongés ou maillage disproportionné ;
- détails cosmétiques proches de la limite documentée ;
- surface susceptible d'être marquée par les supports ;
- slicer indisponible si le tranchage n'était pas exigé ;
- durée ou masse non estimée ;
- propriété mécanique non testée.

Un avertissement doit préciser cause, impact et réduction du risque. Il ne peut
pas couvrir un risque de sécurité, de fonction ou d'assemblage.

## Orientation et supports

Justifie pour chaque pièce :

- anisotropie et direction des couches ;
- surface d'appui, stabilité et gauchissement ;
- précision des trous et interfaces ;
- qualité des surfaces fonctionnelles ;
- ponts, surplombs et supports ;
- accès et retrait des supports.

Ne minimise pas les supports au détriment de la résistance ou d'une surface
fonctionnelle. N'utilise aucun seuil universel d'angle ou de pont : cite le
profil, le coupon ou marque l'hypothèse comme provisoire.

## Parois et détails

Dérive les épaisseurs du nombre de périmètres, de la largeur d'extrusion
effective, des charges, de l'orientation et du matériau. Vérifie dans le
slicer que parois, pointes, textes, reliefs, gravures, fonds de trous et
nervures ne disparaissent pas.

## Assemblage et quincaillerie

Vérifie :

- jeux fonctionnels et absence d'interférence involontaire ;
- pièce captive insérée au bon moment ;
- accès des doigts et outils ;
- démontabilité demandée et détrompage ;
- absence de sollicitation excessive entre couches.

Pour chaque composant acheté, documente désignation, norme ou référence,
dimensions, quantité, engagement, retenue et outil. Ne dimensionne jamais un
logement depuis le seul nom nominal d'une vis, d'un roulement ou d'un insert.

## Tranchage

Si un slicer compatible est disponible :

1. importe les exports finaux sans changer leur échelle ;
2. utilise les profils exacts machine, buse, matériau et impression ;
3. applique l'orientation approuvée ;
4. tranche et inspecte les couches critiques ;
5. conserve le projet 3MF et les preuves.

Contrôle première couche, îlots, parois, détails, ponts, supports, couches
vides, trajectoires autour des inserts, plateau, durée et matière.

Échec, changement d'échelle ou disparition d'une géométrie fonctionnelle :
`FAIL`. Slicer indisponible : `NOT_RUN`, bloquant seulement s'il était exigé.

## Matrice minimale

```yaml
validation_matrix:
  - {id: G0, check: contraintes machine et usage, severity: BLOCK}
  - {id: G1, check: sources des ajustements, severity: BLOCK}
  - {id: G2.1, check: unités et dimensions, severity: BLOCK}
  - {id: G2.2, check: manifold normales intersections, severity: BLOCK}
  - {id: G2.3, check: épaisseurs et détails, severity: BLOCK}
  - {id: G3.1, check: interférences et débattements, severity: BLOCK}
  - {id: G3.2, check: séquence et accès outils, severity: BLOCK}
  - {id: G3.3, check: quincaillerie définie, severity: BLOCK}
  - {id: G4.1, check: orientation justifiée, severity: BLOCK}
  - {id: G4.2, check: supports retirables, severity: BLOCK}
  - {id: G4.3, check: ponts et surplombs sourcés, severity: BLOCK_IF_FUNCTIONAL}
  - {id: G5, check: tranchage inspecté, severity: BLOCK_IF_REQUIRED_ELSE_WARNING}
  - {id: G6, check: cohérence fichiers PDF BOM, severity: BLOCK}
```

## Verdict

```yaml
quality_verdict:
  status: PASS | PASS_WITH_WARNINGS | FAIL
  production_readiness: prototype_only | print_ready | production_ready
  blocking_failures: []
  warnings: []
  assumptions: []
  checks_not_run: []
  required_next_actions: []
  evidence_index: []
```

`production_ready` exige des ajustements validés sur la configuration réelle,
pas seulement une analyse numérique.
