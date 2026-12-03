# modelisation-3d-fdm

Workflow de conception FDM : cahier des charges, routage Blender/Fusion 360,
modélisation, contrôles, exports STL/3MF et plan de montage PDF.

- Skill : `skills/modelisation-3d-fdm/`
- Commande : `/modelisation-3d-fdm`
- Artefacts produits : `docs/modeles-3d/<slug>/`
- Gates humaines via `AskQuestion` (boutons) : cahier des charges, puis modèle avant export
- Coûts : traces LLM/MCP séparées des estimations de fabrication
- Sous-agents isolés : cahier des charges, modélisation, BOM, contrôles,
  notice, visuels marketplace et texte de fiche produit
- Marketplace : paquet produit générique et intégration au marketplace Cursor

Après `./scripts/install.sh` à la racine du dépôt, la skill est disponible via
`~/.cursor/skills/modelisation-3d-fdm`.

La skill attend un MCP Blender ou Fusion 360 disponible dans Cursor. Elle
sélectionne un seul moteur selon le besoin et s'arrête explicitement si le MCP
retenu n'est pas configuré.

Une seconde copie doit être conservée dans un dossier utilisateur nommé
`Modélisation fait par moi`. La skill recherche ce dossier et bloque
l'installation s'il est absent au lieu d'inventer son emplacement.

Après validation du chemin :

```bash
skills/modelisation-3d-fdm/scripts/install-personal-copy.sh \
  "$HOME/Documents/Modélisation fait par moi"
```
