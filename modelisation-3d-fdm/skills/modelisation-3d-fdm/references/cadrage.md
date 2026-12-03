# Cadrage et routage

Charge cette référence pendant `SPEC` et `PLAN_MODEL`.

## Données bloquantes

Ne passe pas `GATE_SPEC` sans :

- usage et environnement de la pièce ;
- dimensions d'encombrement et interfaces critiques ;
- unités ;
- imprimante ou volume utile cible ;
- buse et matériau envisagés ;
- contraintes de charge et de sécurité connues ;
- assemblage, démontabilité et quincaillerie imposée ;
- critères d'acceptation mesurables.

Le slicer, sa version et les profils exacts peuvent rester inconnus au cadrage,
mais bloquent un verdict `print_ready` si aucun tranchage représentatif n'est
possible.

## Registre des valeurs

Pour chaque jeu, tolérance, compensation, épaisseur ou limite d'impression :

```yaml
value:
  name: interface_couvercle
  amount: null
  unit: mm
  source_type: user_spec | printer_profile | material_datasheet | hardware_datasheet | measured_coupon | measured_part | provisional_assumption
  source_reference: null
  confidence: verified | empirical | provisional
  applies_to:
    printer: null
    material: null
    nozzle: null
    profile: null
    orientation: null
```

Ne transpose pas une mesure XY à Z, ni un résultat à un autre matériau, une
autre buse, orientation ou profil sans justification.

## Interfaces

Décris chaque interface :

```yaml
interface:
  parts: [piece_a, piece_b]
  function: sliding | locating | snap_fit | press_fit | rotating | removable | permanent
  nominal_dimension: null
  clearance_or_interference: null
  direction: XY | Z | radial | axial
  orientation_sensitive: true
  derivation: null
  acceptance_test: null
```

Un coupon est requis pour un ajustement critique sans mesure équivalente, ou
si matériau, buse, profil ou orientation changent.

## Décision de moteur

Score la priorité de chaque famille, sans appeler les MCP :

- Fusion 360 : cotation, historique paramétrique, solides, interfaces,
  assemblages, nomenclature, révisions dimensionnelles.
- Blender : organique, sculpture, relief, procédural, maillage ou réparation.

Choisis le score dominant. Un flux hybride exige au moins une contrainte forte
dans chaque famille et un contrat de transfert :

```yaml
transfer:
  canonical_mechanical_source: fusion360
  canonical_organic_source: blender
  direction: fusion360_to_blender | blender_to_fusion360
  format: STEP | OBJ | STL
  preserved: [units, origin, interfaces]
  lost: [history]
```

## Cahier des charges

Présente :

1. objectif et hors-périmètre ;
2. contexte d'usage et risques ;
3. liste des pièces ;
4. dimensions, interfaces et registres de valeurs ;
5. configuration FDM cible ;
6. assemblage et quincaillerie ;
7. critères d'acceptation ;
8. hypothèses et inconnues ;
9. moteur proposé et justification ;
10. contrôles, coupons et preuves prévus ;
11. estimation des appels par phase.
