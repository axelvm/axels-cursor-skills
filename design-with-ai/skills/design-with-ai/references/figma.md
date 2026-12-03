# Figma

Créer un design Figma à proposer à l'utilisateur en utilisant le MCP Figma :

- Vérifier la présence du MCP Figma dans l'environnement
- Utilise la skill figma-generate-design pour créer le design en question

Un lien vers le Figma est proposé, puis GATE_FIGMA via `AskQuestion` (boutons). Jamais « réponds valide » en chat.

## Vérifier le MCP

1. `GetDynamicTools` avec `pattern` du type `figma|use_figma|generate_figma`.
2. Inspecter `namespaceStatus`. `needsAuth` → `mcp_auth` puis réinspecter.
3. `error` / namespace absent → **stop**. Demander d’activer le MCP Figma
   (plugin Figma). Ne pas inventer une maquette HTML à la place.

## Créer le fichier si besoin

Pas de `fileKey` / URL Figma → skill **figma-create-new-file** (ou outil
`create_new_file`), puis réutiliser la clé.

## Générer

1. Lis **immédiatement** la skill `figma-generate-design` (plugin Figma).
2. Lis aussi `figma-use` avant tout `use_figma`.
3. Passe le brief du doc (ambiance, tableau ou particularités, contenu).
4. Desktop + mobile si le contenu est une page publique.

## Après génération

Dans `{{designName}}.md` section Figma :

- URL du fichier
- fileKey
- frames (desktop / mobile)
- écarts vs brief

`status.yaml` : `figma_url`, `phase: gate_figma`.
