# Exports, paquet et plan de montage

Charge cette référence pendant `EXPORT`, `DOCUMENT` et `VERIFY_PACKAGE`.

## Arborescence finale

```text
docs/modeles-3d/<slug>/
├── <slug>.md
├── status.yaml
├── manifest.json
├── sources/
├── exports/
│   ├── stl/
│   └── <slug>.3mf
├── slicer/
├── controls/
├── evidence/
├── BOM.yaml
└── docs/
    └── montage.pdf
```

Le dossier `sources/` contient les fichiers natifs, le registre des paramètres
et, pour un flux hybride, les sources Blender et Fusion 360.

## Nommage et export

- Utilise un identifiant stable par pièce dans source, STL, 3MF, BOM et PDF.
- Exporte un STL par pièce imprimable; déclare explicitement son unité.
- Préserve origine et orientation approuvées.
- Le 3MF contient les objets distincts et les profils si le slicer le permet.
- N'écrase pas une version approuvée; augmente la version.
- Enregistre SHA-256, type média, taille, moteur et version de chaque fichier.

Après export, réimporte ou inspecte les fichiers pour confirmer dimensions,
nombre de pièces et absence de perte géométrique.

## BOM

Pour chaque élément :

```yaml
- id: P001
  name: corps
  kind: printed | purchased | consumable
  version: 1
  quantity: 1
  file_or_reference: exports/stl/P001-corps-v1.stl
  material: null
  notes: null
```

Pour la quincaillerie, ajoute norme/référence fournisseur, dimensions,
matériau ou classe pertinente et outil nécessaire.

## PDF de montage

Le PDF contient dans cet ordre :

1. titre, version, date et identifiant du projet ;
2. usage prévu, périmètre et limites ;
3. avertissements de sécurité ;
4. configuration d'impression ciblée ;
5. liste des pièces imprimées ;
6. nomenclature de quincaillerie ;
7. orientation de chaque pièce ;
8. profils requis et leur provenance ;
9. post-traitement ;
10. vue éclatée avec repères ;
11. étapes de montage numérotées ;
12. outils nécessaires ;
13. contrôles après montage ;
14. démontage si demandé ;
15. hypothèses, checks non exécutés et risques résiduels ;
16. historique de version.

Chaque étape montre les pièces, leur orientation, la quincaillerie, la quantité
et le résultat attendu. Une image esthétique seule n'est pas une preuve.

## Vérification du paquet

Bloque `DONE` si :

- un livrable obligatoire manque ou ne s'ouvre pas ;
- un nom, une quantité ou une version diverge entre export, BOM et PDF ;
- les dimensions exportées divergent du modèle approuvé ;
- l'empreinte ne correspond pas au manifeste ;
- un contrôle bloquant est en échec ;
- le PDF omet une hypothèse ou un risque résiduel connu.

Si une génération PDF directe est indisponible, crée d'abord une source
reproductible puis utilise un convertisseur local disponible. Ne remplace pas
le PDF par du Markdown.
