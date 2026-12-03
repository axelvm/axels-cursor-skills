/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment:
        "Les cycles d'imports rendent les features impossibles à extraire et à déployer seules.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "no-cross-feature-imports",
      comment:
        "Une feature n'importe jamais une autre feature. Passer par shared/ ou par la composition au niveau de la page.",
      severity: "error",
      from: { path: "(^|/)features/([^/]+)/" },
      to: {
        path: "(^|/)features/([^/]+)/",
        pathNot: "(^|/)features/$2/",
      },
    },
    {
      name: "no-deep-feature-imports",
      comment:
        "Depuis l'extérieur, n'importer une feature que via son index (API publique).",
      severity: "error",
      from: { pathNot: "(^|/)features/([^/]+)/" },
      to: {
        path: "(^|/)features/[^/]+/.+",
        pathNot: "(^|/)features/[^/]+/index\\.tsx?$",
      },
    },
    {
      name: "no-feature-internals-from-other-feature",
      comment:
        "Même via un chemin relatif ou un alias, pas d'accès aux fichiers internes d'une autre feature.",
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
