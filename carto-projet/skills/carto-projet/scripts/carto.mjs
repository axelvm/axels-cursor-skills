#!/usr/bin/env node
/**
 * Cartographie déterministe d'un projet TS/JS, sans modèle d'IA.
 * Moteurs optionnels déjà présents : dependency-cruiser, madge, ts-morph.
 * Sinon : analyse statique intégrée. N'installe aucun paquet.
 */
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { pathToFileURL, fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const SOURCE_EXT = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".mts",
  ".cts",
]);
const IGNORE_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "out",
  "coverage",
  ".next",
  "target",
  ".cache",
  ".turbo",
  ".vercel",
  "vendor",
  ".output",
  ".nuxt",
  "tmp",
  ".venv",
  "__pycache__",
  "carto",
]);
const TEST_FILE_RE = /\.(test|spec)\.(t|j)sx?$/i;
const E2E_DIR_RE =
  /(^|\/)(e2e|tests\/e2e|test\/e2e|cypress|playwright)(\/|$)/i;

function parseArgs(argv) {
  const out = { root: ".", incremental: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--root") {
      out.root = argv[i + 1] || ".";
      i += 1;
    } else if (a === "--incremental") {
      out.incremental = true;
    } else if (a === "--help" || a === "-h") {
      out.help = true;
    } else {
      throw new Error(`Option inconnue : ${a}`);
    }
  }
  return out;
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function readText(file) {
  return fs.readFileSync(file, "utf8");
}

function exists(file) {
  try {
    fs.accessSync(file);
    return true;
  } catch {
    return false;
  }
}

function stripComments(code) {
  let out = "";
  let i = 0;
  const n = code.length;
  let state = "code";
  while (i < n) {
    const c = code[i];
    const next = i + 1 < n ? code[i + 1] : "";
    if (state === "code") {
      if (c === "/" && next === "/") {
        state = "line";
        i += 2;
        continue;
      }
      if (c === "/" && next === "*") {
        state = "block";
        i += 2;
        continue;
      }
      if (c === "'") {
        state = "sq";
        out += c;
        i += 1;
        continue;
      }
      if (c === '"') {
        state = "dq";
        out += c;
        i += 1;
        continue;
      }
      if (c === "`") {
        state = "tq";
        out += c;
        i += 1;
        continue;
      }
      out += c;
      i += 1;
      continue;
    }
    if (state === "line") {
      if (c === "\n") {
        state = "code";
        out += c;
      }
      i += 1;
      continue;
    }
    if (state === "block") {
      if (c === "*" && next === "/") {
        state = "code";
        i += 2;
        continue;
      }
      i += 1;
      continue;
    }
    if (state === "sq" || state === "dq") {
      if (c === "\\") {
        out += c + next;
        i += 2;
        continue;
      }
      out += c;
      if ((state === "sq" && c === "'") || (state === "dq" && c === '"')) {
        state = "code";
      }
      i += 1;
      continue;
    }
    if (state === "tq") {
      if (c === "\\") {
        out += c + (next || "");
        i += 2;
        continue;
      }
      out += c;
      if (c === "`") state = "code";
      i += 1;
    }
  }
  return out;
}

function parseJsonc(text) {
  const stripped = stripComments(text).replace(/,\s*([}\]])/g, "$1");
  return JSON.parse(stripped);
}

function walkFiles(dir, acc = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (IGNORE_DIRS.has(ent.name)) continue;
      if (ent.name.startsWith(".")) continue;
      walkFiles(full, acc);
    } else if (ent.isFile()) {
      acc.push(full);
    }
  }
  return acc;
}

function loadTsconfig(root) {
  const result = { baseUrl: root, paths: [] };
  for (const name of ["tsconfig.json", "jsconfig.json"]) {
    const file = path.join(root, name);
    if (!exists(file)) continue;
    try {
      const cfg = parseJsonc(readText(file));
      const opts = cfg.compilerOptions || {};
      const baseUrl = path.resolve(root, opts.baseUrl || ".");
      result.baseUrl = baseUrl;
      result.file = file;
      const paths = opts.paths || {};
      for (const [from, tos] of Object.entries(paths)) {
        const list = Array.isArray(tos) ? tos : [tos];
        result.paths.push({
          from,
          to: list.map((t) => path.resolve(baseUrl, t)),
        });
      }
      return result;
    } catch (err) {
      result.parseError = String(err.message || err);
    }
  }
  return result;
}

function candidateFiles(baseNoExt) {
  const exts = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".mts", ".cts"];
  const out = [];
  out.push(baseNoExt);
  for (const ext of exts) out.push(baseNoExt + ext);
  for (const ext of exts) {
    out.push(path.join(baseNoExt, "index" + ext));
  }
  return out;
}

function firstExisting(candidates) {
  for (const c of candidates) {
    if (exists(c) && fs.statSync(c).isFile()) return c;
  }
  return null;
}

function resolveAlias(specifier, tsconfig) {
  for (const alias of tsconfig.paths) {
    const star = alias.from.endsWith("*");
    if (star) {
      const prefix = alias.from.slice(0, -1);
      if (!specifier.startsWith(prefix)) continue;
      const rest = specifier.slice(prefix.length);
      for (const target of alias.to) {
        const mapped = target.endsWith("*")
          ? target.slice(0, -1) + rest
          : path.join(target, rest);
        const found = firstExisting(candidateFiles(mapped));
        if (found) return found;
      }
    } else if (specifier === alias.from) {
      for (const target of alias.to) {
        const found = firstExisting(candidateFiles(target));
        if (found) return found;
      }
    }
  }
  const fromBase = firstExisting(
    candidateFiles(path.resolve(tsconfig.baseUrl, specifier)),
  );
  return fromBase;
}

function resolveImport(fromFile, specifier, root, tsconfig) {
  if (!specifier || specifier.startsWith("node:")) {
    return { kind: "external", specifier };
  }
  if (specifier.startsWith(".")) {
    const base = path.resolve(path.dirname(fromFile), specifier);
    const found = firstExisting(candidateFiles(base));
    if (found) return { kind: "internal", file: found };
    return { kind: "unresolved", specifier };
  }
  const aliased = resolveAlias(specifier, tsconfig);
  if (aliased) return { kind: "internal", file: aliased };
  return { kind: "external", specifier };
}

function extractImportSpecs(code) {
  const src = stripComments(code);
  const specs = [];
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?[\s\S]*?\bfrom\s*['"]([^'"]+)['"]/g,
    /\bimport\s*['"]([^'"]+)['"]/g,
    /\bexport\s+\*\s+from\s*['"]([^'"]+)['"]/g,
    /\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const re of patterns) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(src))) {
      specs.push(m[1]);
    }
  }
  return [...new Set(specs)];
}

function extractExports(code) {
  const src = stripComments(code);
  const names = new Set();
  if (/\bexport\s+default\b/.test(src)) names.add("default");
  const decl =
    /\bexport\s+(?:async\s+)?(?:declare\s+)?(?:abstract\s+)?(?:type|interface|enum|class|function|const|let|var)\s+([A-Za-z_$][\w$]*)/g;
  let m;
  while ((m = decl.exec(src))) names.add(m[1]);
  const braced = /\bexport\s+(?:type\s+)?\{([^}]+)\}/g;
  while ((m = braced.exec(src))) {
    for (const part of m[1].split(",")) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const asMatch = cleaned.match(
        /^(?:type\s+)?(?:[A-Za-z_$][\w$]*)\s+as\s+(?:type\s+)?([A-Za-z_$][\w$]*)$/,
      );
      if (asMatch) names.add(asMatch[1]);
      else {
        const id = cleaned.replace(/^type\s+/, "").trim().split(/\s+/)[0];
        if (id && id !== "type") names.add(id);
      }
    }
  }
  if (/\bexport\s+\*/.test(src)) names.add("*");
  return [...names];
}

function extractApiCalls(code, rel) {
  const src = stripComments(code);
  const calls = [];
  const add = (callee, target) => {
    if (!target) return;
    calls.push({ file: rel, callee, target });
  };
  let m;
  const fetchRe = /\bfetch\s*\(\s*([`'"])([^`'"]+)\1/g;
  while ((m = fetchRe.exec(src))) add("fetch", m[2]);
  const axiosRe =
    /\baxios(?:\.(get|post|put|patch|delete|head))?\s*\(\s*([`'"])([^`'"]+)\2/g;
  while ((m = axiosRe.exec(src))) add(m[1] ? `axios.${m[1]}` : "axios", m[3]);
  const kyRe = /\b(ky|ofetch)(?:\.\w+)?\s*\(\s*([`'"])([^`'"]+)\2/g;
  while ((m = kyRe.exec(src))) add(m[1], m[3]);
  const apiRe = /[`'"](\/api\/[A-Za-z0-9_/?&=.-]*)/g;
  while ((m = apiRe.exec(src))) {
    if (!calls.some((c) => c.file === rel && c.target === m[1])) {
      add("path", m[1]);
    }
  }
  return calls;
}

function extractTestTitles(code) {
  const src = stripComments(code);
  const titles = [];
  const re =
    /\b(?:test|it|describe)\s*(?:\.(?:only|skip|fixme|concurrent))?\s*\(\s*([`'"])([\s\S]*?)\1/g;
  let m;
  while ((m = re.exec(src))) titles.push(m[2].replace(/\s+/g, " ").trim());
  return titles;
}

function parsePrismaSchemas(root, allFiles) {
  const schemas = allFiles.filter(
    (f) => path.basename(f) === "schema.prisma",
  );
  const models = [];
  const enums = [];
  for (const file of schemas) {
    const text = readText(file);
    const rel = toPosix(path.relative(root, file));
    let m;
    const modelRe = /^model\s+(\w+)/gm;
    while ((m = modelRe.exec(text))) {
      models.push({ name: m[1], file: rel });
    }
    const enumRe = /^enum\s+(\w+)/gm;
    while ((m = enumRe.exec(text))) {
      enums.push({ name: m[1], file: rel });
    }
  }
  return { files: schemas.map((f) => toPosix(path.relative(root, f))), models, enums };
}

function isRouteGroupOrSlot(seg) {
  return (
    (seg.startsWith("(") && seg.endsWith(")")) ||
    seg.startsWith("@") ||
    seg === "src"
  );
}

function segmentsToUrl(segments) {
  const parts = [];
  for (const raw of segments) {
    if (!raw || isRouteGroupOrSlot(raw)) continue;
    if (raw.startsWith("[[...") && raw.endsWith("]]")) {
      parts.push(`:${raw.slice(5, -2)}*?`);
      continue;
    }
    if (raw.startsWith("[...") && raw.endsWith("]")) {
      parts.push(`:${raw.slice(4, -1)}*`);
      continue;
    }
    if (raw.startsWith("[") && raw.endsWith("]")) {
      parts.push(`:${raw.slice(1, -1)}`);
      continue;
    }
    parts.push(raw);
  }
  const url = "/" + parts.join("/");
  return url === "/" ? "/" : url.replace(/\/+$/, "") || "/";
}

function detectRoutes(root, files) {
  const routes = [];
  for (const file of files) {
    const rel = toPosix(path.relative(root, file));
    const appRest = rel.match(/^(?:src\/)?app\/(.*)$/);
    if (appRest) {
      const rest = appRest[1];
      const page = rest.match(/^(?:(.*?)\/)?page\.(t|j)sx?$/);
      const route = rest.match(/^(?:(.*?)\/)?route\.(t|j)sx?$/);
      const layout = rest.match(/^(?:(.*?)\/)?layout\.(t|j)sx?$/);
      if (page) {
        const segs = page[1] ? page[1].split("/") : [];
        routes.push({
          path: segmentsToUrl(segs),
          file: rel,
          type: "page",
        });
      } else if (route) {
        const segs = route[1] ? route[1].split("/") : [];
        routes.push({
          path: segmentsToUrl(segs),
          file: rel,
          type: "api",
        });
      } else if (layout) {
        const segs = layout[1] ? layout[1].split("/") : [];
        routes.push({
          path: segmentsToUrl(segs),
          file: rel,
          type: "layout",
        });
      }
      continue;
    }
    const pagesRest = rel.match(/^(?:src\/)?pages\/(.+)$/);
    if (pagesRest) {
      let rest = pagesRest[1].replace(/\.(t|j)sx?$/, "");
      if (rest.endsWith("/index")) rest = rest.slice(0, -"/index".length);
      if (rest === "index") rest = "";
      const segs = rest ? rest.split("/") : [];
      const isApi = segs[0] === "api";
      routes.push({
        path: segmentsToUrl(segs),
        file: rel,
        type: isApi ? "api" : "page",
      });
    }
  }
  return routes;
}

function findCycles(internalEdges) {
  const graph = new Map();
  for (const e of internalEdges) {
    if (!graph.has(e.from)) graph.set(e.from, new Set());
    graph.get(e.from).add(e.to);
    if (!graph.has(e.to)) graph.set(e.to, new Set());
  }
  const index = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const stack = [];
  let i = 0;
  const sccs = [];

  function strongconnect(v) {
    index.set(v, i);
    lowlink.set(v, i);
    i += 1;
    stack.push(v);
    onStack.add(v);
    for (const w of graph.get(v) || []) {
      if (!index.has(w)) {
        strongconnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), index.get(w)));
      }
    }
    if (lowlink.get(v) === index.get(v)) {
      const comp = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        comp.push(w);
        if (w === v) break;
      }
      const selfLoop = comp.length === 1 && (graph.get(comp[0]) || new Set()).has(comp[0]);
      if (comp.length > 1 || selfLoop) sccs.push(comp.sort());
    }
  }

  for (const v of graph.keys()) {
    if (!index.has(v)) strongconnect(v);
  }
  return sccs;
}

function featureFromPath(rel) {
  const posix = toPosix(rel);
  const feat = posix.match(/(^|\/)features\/([^/]+)\//);
  if (feat) return feat[2];
  const shared = posix.match(/(^|\/)shared\//);
  if (shared) return "shared";
  return null;
}

function routeFeatureName(routePath) {
  const parts = routePath.split("/").filter(Boolean);
  if (parts[0] === "api") return parts[1] || "api";
  return parts[0] || "app";
}

function assignFeatures(relFiles, routes) {
  const assignment = new Map();
  for (const rel of relFiles) {
    const m = toPosix(rel).match(/(^|\/)features\/([^/]+)\//);
    if (m) assignment.set(rel, m[2]);
    else if (/(^|\/)shared\//.test(toPosix(rel))) assignment.set(rel, "shared");
  }
  const fileToRoutes = new Map();
  for (const r of routes) {
    if (!fileToRoutes.has(r.file)) fileToRoutes.set(r.file, []);
    fileToRoutes.get(r.file).push(r);
    if (!assignment.has(r.file)) {
      assignment.set(r.file, routeFeatureName(r.path));
    }
    // siblings in the same folder (app/cart/actions.ts)
    const dir = r.file.replace(/\/[^/]+$/, "");
    for (const rel of relFiles) {
      if (assignment.has(rel)) continue;
      if (rel.startsWith(dir + "/") || rel.replace(/\/[^/]+$/, "") === dir) {
        assignment.set(rel, assignment.get(r.file));
      }
    }
  }
  return assignment;
}

function isE2eFile(rel) {
  if (E2E_DIR_RE.test(rel)) return true;
  if (/playwright|cypress/i.test(rel) && TEST_FILE_RE.test(rel)) return true;
  return false;
}

function isUnitTest(rel) {
  return TEST_FILE_RE.test(rel) && !isE2eFile(rel);
}

function isSourceLike(rel, ext) {
  if (!SOURCE_EXT.has(ext)) return false;
  if (rel.startsWith("carto/")) return false;
  return true;
}

function findDocs(root, allFiles) {
  const docs = [];
  for (const file of allFiles) {
    const rel = toPosix(path.relative(root, file));
    if (/\.(md|mdx|rst|adoc)$/i.test(rel) && /(^|\/)docs\//.test(rel)) {
      docs.push(rel);
    }
  }
  for (const name of ["README.md", "README.MD", "AGENTS.md", "ARCHITECTURE.md"]) {
    if (exists(path.join(root, name))) {
      const rel = name;
      if (!docs.includes(rel)) docs.push(rel);
    }
  }
  // ADR often lives in docs/adr already captured, also adr/ at root
  for (const file of allFiles) {
    const rel = toPosix(path.relative(root, file));
    if (/(^|\/)adr\//i.test(rel) && /\.(md|mdx)$/i.test(rel) && !docs.includes(rel)) {
      docs.push(rel);
    }
  }
  return docs.sort();
}

function git(root, args) {
  try {
    return execSync(`git ${args}`, {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return "";
  }
}

function currentCommit(root) {
  return git(root, "rev-parse HEAD") || null;
}

function gitChangedFiles(root, baseCommit) {
  const names = new Set();
  const add = (text) => {
    for (const line of text.split("\n")) {
      const t = line.trim();
      if (t) names.add(t);
    }
  };
  if (baseCommit) add(git(root, `diff --name-only ${baseCommit} HEAD`));
  add(git(root, "diff --name-only"));
  add(git(root, "diff --name-only --cached"));
  add(git(root, "ls-files --others --exclude-standard"));
  return [...names];
}

function mermaidId(rel) {
  return "n_" + rel.replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "") || "n";
}

function escapeMermaidLabel(s) {
  return s.replace(/"/g, "'");
}

function buildMermaid(features, edges, cycles, sharedFiles) {
  const cycleSet = new Set();
  for (const cyc of cycles) {
    for (let i = 0; i < cyc.length; i += 1) {
      const a = cyc[i];
      const b = cyc[(i + 1) % cyc.length];
      cycleSet.add(`${a}->${b}`);
      cycleSet.add(`${b}->${a}`);
    }
  }
  const featureNames = Object.keys(features);
  const nodeCount = featureNames.reduce(
    (n, k) => n + (features[k].files || []).length,
    0,
  );
  const lines = ["flowchart LR"];
  if (nodeCount > 80 || featureNames.length > 0) {
    // Niveau feature, plus lisible et économe.
    for (const name of featureNames.sort()) {
      const id = mermaidId("feat_" + name);
      const label = escapeMermaidLabel(
        `${name} (${(features[name].files || []).length})`,
      );
      lines.push(`  ${id}["${label}"]`);
    }
    const used = new Set(featureNames);
    const featEdges = new Set();
    for (const e of edges) {
      if (e.kind !== "import") continue;
      const fromF = e.fromFeature;
      const toF = e.toFeature;
      if (!fromF || !toF || fromF === toF) continue;
      featEdges.add(`${fromF}=>${toF}`);
      used.add(fromF);
      used.add(toF);
    }
    if (used.has("shared") && !featureNames.includes("shared")) {
      lines.push(`  ${mermaidId("feat_shared")}["shared"]`);
    }
    for (const key of [...featEdges].sort()) {
      const [fromF, toF] = key.split("=>");
      const dashed = cycleSet.has(`${fromF}->${toF}`) ? " -.-> " : " --> ";
      lines.push(
        `  ${mermaidId("feat_" + fromF)}${dashed}${mermaidId("feat_" + toF)}`,
      );
    }
  }
  if (cycles.length) {
    lines.push("  %% Cycles de fichiers :");
    for (const cyc of cycles) {
      lines.push(`  %% ${cyc.join(" -> ")} -> ${cyc[0]}`);
    }
  }
  if (sharedFiles.length) {
    lines.push(`  %% Candidats shared : ${sharedFiles.join(", ")}`);
  }
  return lines.join("\n") + "\n";
}

function confidenceFor(feature, ctx) {
  const hasDocs = ctx.hasDocs;
  const hasE2e = (feature.e2e || []).length > 0;
  const hasFolder = (feature.files || []).some((f) =>
    new RegExp(`(^|/)features/${feature.name}/`).test(f),
  );
  const hasRoutes = (feature.routes || []).length > 0;
  if (ctx.fallback) return "basse";
  if (hasDocs && hasE2e && (hasFolder || hasRoutes)) return "haute";
  if (hasE2e || (hasDocs && hasRoutes) || hasFolder) return "moyenne";
  return "basse";
}

function renderFeaturesMd(graph) {
  const lines = [];
  lines.push("# Découpage en features");
  lines.push("");
  lines.push(
    `Généré le ${graph.generatedAtLocal || graph.generatedAt}. Moteur imports : ${graph.engine.imports}. Moteur structure : ${graph.engine.structure}. Mode incrémental : ${graph.incremental ? "oui" : "non"}.`,
  );
  lines.push("");
  if (graph.warnings?.length) {
    lines.push("## Avertissements");
    lines.push("");
    for (const w of graph.warnings) lines.push(`- ${w}`);
    lines.push("");
  }
  lines.push("## Synthèse");
  lines.push("");
  lines.push(`- Features proposées : ${graph.featureList.length}`);
  lines.push(`- Cycles fichiers : ${(graph.fileCycles || graph.cycles || []).length} ; cycles features : ${(graph.featureCycles || []).length}`);
  lines.push(
    `- Candidats shared : ${graph.shared.files.length} fichier(s)`,
  );
  lines.push(
    `- Docs : ${graph.docs.length ? graph.docs.join(", ") : "aucune"}`,
  );
  lines.push(
    `- E2E : ${graph.e2e.length ? graph.e2e.map((e) => e.file).join(", ") : "aucun"}`,
  );
  lines.push("");
  if (graph.shared.files.length) {
    lines.push("## Code partagé (candidats)");
    lines.push("");
    for (const f of graph.shared.files) {
      const why = graph.shared.reasons[f] || "importé par plusieurs features";
      lines.push(`- \`${f}\` : ${why}`);
    }
    lines.push("");
  }
  const fileCycles = graph.fileCycles || graph.cycles || [];
  const featureCycles = graph.featureCycles || [];
  if (fileCycles.length || featureCycles.length) {
    lines.push("## Cycles");
    lines.push("");
    for (const cyc of featureCycles) {
      lines.push(`- Features : ${cyc.join(" -> ")} -> ${cyc[0]}`);
    }
    for (const cyc of fileCycles) {
      lines.push(`- Fichiers : ${cyc.map((x) => `\`${x}\``).join(" -> ")}`);
    }
    lines.push("");
  }
  if (graph.overlaps.length) {
    lines.push("## Zones qui se chevauchent (à traiter en séquentiel)");
    lines.push("");
    for (const o of graph.overlaps) lines.push(`- ${o}`);
    lines.push("");
  }
  for (const feat of graph.featureList) {
    lines.push(`## Feature : ${feat.name}`);
    lines.push("");
    lines.push(`- **But** : ${feat.goal || "(à compléter par le Cartographe, d'après /docs et les E2E)"}`);
    lines.push(
      `- **Parcours E2E** : ${
        feat.e2eTitles.length
          ? feat.e2eTitles.map((t) => `« ${t} »`).join(" ; ")
          : feat.e2e.length
            ? feat.e2e.join(", ")
            : "aucun E2E"
      }`,
    );
    lines.push(
      `- **Fichiers** : ${
        feat.files.length
          ? feat.files.map((f) => `\`${f}\``).join(", ")
          : "aucun"
      }`,
    );
    lines.push(
      `- **Routes** : ${
        feat.routes.length
          ? feat.routes.map((r) => `${r.path} (${r.type}, \`${r.file}\`)`).join(", ")
          : "aucune"
      }`,
    );
    lines.push(
      `- **Entités** : ${feat.entities.length ? feat.entities.join(", ") : "aucune identifiée automatiquement"}`,
    );
    lines.push(
      `- **Dépendances** : features ${
        feat.dependencies.features.length
          ? feat.dependencies.features.join(", ")
          : "aucune"
      } ; shared ${
        feat.dependencies.shared.length
          ? feat.dependencies.shared.map((f) => `\`${f}\``).join(", ")
          : "aucun"
      }`,
    );
    lines.push(
      `- **Niveau de confiance** : ${feat.confidence} (${feat.confidenceWhy})`,
    );
    lines.push(
      `- **Zones floues** : ${
        feat.gaps.length ? feat.gaps.join(" ; ") : "aucune détectée par le script"
      }`,
    );
    lines.push("");
  }
  lines.push("## Fichiers source ouverts");
  lines.push("");
  lines.push(
    "(Le Cartographe complète cette liste. Le script n'ouvre le code que pour l'analyse statique, pas pour une lecture métier.)",
  );
  lines.push("");
  return lines.join("\n");
}

function fromProjectRequire(root) {
  const probe = path.join(root, "package.json");
  try {
    return createRequire(exists(probe) ? probe : path.join(root, ".__carto_probe.js"));
  } catch {
    return null;
  }
}

async function tryOptional(root, names) {
  const req = fromProjectRequire(root);
  for (const name of names) {
    try {
      return { name, mod: await import(name) };
    } catch {
      /* continue */
    }
    if (req) {
      try {
        return { name, mod: req(name) };
      } catch {
        /* continue */
      }
    }
    const pkg = path.join(root, "node_modules", name, "package.json");
    if (exists(pkg)) {
      try {
        const manifest = JSON.parse(readText(pkg));
        const entry = manifest.exports?.["."]?.import || manifest.module || manifest.main;
        if (entry) {
          const mod = await import(pathToFileURL(path.join(root, "node_modules", name, entry)).href);
          return { name, mod };
        }
      } catch {
        /* continue */
      }
    }
  }
  return null;
}

function mergeCruiseEdges(cruiseModules, root, relOf) {
  const edges = [];
  for (const m of cruiseModules || []) {
    const fromAbs = path.isAbsolute(m.source) ? m.source : path.join(root, m.source);
    const from = relOf(fromAbs);
    for (const dep of m.dependencies || []) {
      if (dep.couldNotResolve || dep.coreModule) {
        if (dep.module) {
          edges.push({
            from,
            to: dep.module,
            kind: "external",
            specifier: dep.module,
          });
        }
        continue;
      }
      const toAbs = path.isAbsolute(dep.resolved || "")
        ? dep.resolved
        : path.join(root, dep.resolved || dep.module || "");
      if (!dep.resolved && !dep.module) continue;
      if (dep.resolved) {
        edges.push({
          from,
          to: relOf(toAbs),
          kind: "import",
          specifier: dep.module,
        });
      }
    }
  }
  return edges;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log("Usage : node carto.mjs [--root DIR] [--incremental]");
    process.exit(0);
  }
  const root = path.resolve(args.root || ".");
  if (!exists(root) || !fs.statSync(root).isDirectory()) {
    console.error(`Racine introuvable : ${root}`);
    process.exit(1);
  }

  const outDir = path.join(root, "carto");
  fs.mkdirSync(outDir, { recursive: true });

  const prevPath = path.join(outDir, "graph.json");
  let prev = null;
  if (exists(prevPath)) {
    try {
      prev = JSON.parse(readText(prevPath));
    } catch {
      prev = null;
    }
  }

  const allFiles = walkFiles(root);
  const relOf = (abs) => toPosix(path.relative(root, abs));
  const tsconfig = loadTsconfig(root);
  const warnings = [];
  if (tsconfig.parseError) {
    warnings.push(`tsconfig illisible : ${tsconfig.parseError}`);
  }

  const docs = findDocs(root, allFiles);
  const sourceAbs = allFiles.filter((f) =>
    isSourceLike(relOf(f), path.extname(f)),
  );
  const sourceRels = sourceAbs.map(relOf);

  let scanAbs = sourceAbs;
  let incremental = false;
  if (args.incremental) {
    if (!prev) {
      warnings.push(
        "Mode incrémental demandé mais carto/graph.json est absent ou illisible : carto complète.",
      );
    } else {
      const baseCommit = prev.baseCommit || prev.meta?.baseCommit || null;
      const changed = gitChangedFiles(root, baseCommit).map((p) => toPosix(p));
      const ratio =
        sourceRels.length > 0
          ? changed.filter((c) => sourceRels.includes(c)).length / sourceRels.length
          : 1;
      if (!baseCommit) {
        warnings.push(
          "Pas de commit de base dans la carto précédente : carto complète.",
        );
      } else if (ratio > 0.4 && changed.length > 8) {
        warnings.push(
          `Diff trop large (${Math.round(ratio * 100)} % des sources) : carto complète.`,
        );
      } else {
        incremental = true;
        const changedSet = new Set(
          changed
            .map((c) => path.resolve(root, c))
            .filter((abs) => exists(abs) && SOURCE_EXT.has(path.extname(abs))),
        );
        scanAbs = sourceAbs.filter((abs) => changedSet.has(abs));
        // Rescan aussi les fichiers qui importaient un fichier changé, déjà dans prev
      }
    }
  }

  const engine = { imports: "builtin", structure: "builtin" };
  const edges = [];

  const dc = await tryOptional(root, ["dependency-cruiser"]);
  const madge = !dc ? await tryOptional(root, ["madge"]) : null;
  const morph = await tryOptional(root, ["ts-morph"]);

  function analyzeFile(abs) {
    const rel = relOf(abs);
    let code = "";
    try {
      code = readText(abs);
    } catch {
      return { path: rel, exports: [], imports: [], apiCalls: [], titles: [] };
    }
    const specs = extractImportSpecs(code);
    const imports = [];
    for (const spec of specs) {
      const resolved = resolveImport(abs, spec, root, tsconfig);
      if (resolved.kind === "internal") {
        const to = relOf(resolved.file);
        imports.push({ specifier: spec, to, kind: "internal" });
        edges.push({ from: rel, to, kind: "import", specifier: spec });
      } else {
        imports.push({
          specifier: spec,
          to: resolved.specifier,
          kind: resolved.kind,
        });
        if (resolved.kind === "external") {
          edges.push({
            from: rel,
            to: resolved.specifier,
            kind: "external",
            specifier: spec,
          });
        }
      }
    }
    return {
      path: rel,
      exports: extractExports(code),
      imports,
      apiCalls: extractApiCalls(code, rel),
      titles: extractTestTitles(code),
    };
  }

  if (dc?.mod?.cruise) {
    try {
      const result = dc.mod.cruise([root], {
        doNotFollow: { path: "node_modules" },
        tsPreCompilationDeps: true,
        tsConfig: tsconfig.file
          ? { fileName: toPosix(path.relative(root, tsconfig.file)) || "tsconfig.json" }
          : undefined,
        exclude: { path: "node_modules|\\.next|dist|build|coverage|carto" },
      });
      const modules = result?.output?.modules || result?.modules || [];
      const cruised = mergeCruiseEdges(modules, root, relOf);
      if (cruised.length) {
        engine.imports = "dependency-cruiser";
        edges.length = 0;
        edges.push(...cruised);
      }
    } catch (err) {
      warnings.push(`dependency-cruiser présent mais inutilisable : ${err.message}`);
    }
  } else if (madge?.mod) {
    try {
      const fn = madge.mod.default || madge.mod;
      const res = await fn(root, {
        tsConfig: tsconfig.file || undefined,
        excludeRegExp: [/(^|\/)node_modules($|\/)|(^|\/)\.next($|\/)/],
      });
      const obj = typeof res.obj === "function" ? res.obj() : {};
      engine.imports = "madge";
      edges.length = 0;
      for (const [from, tos] of Object.entries(obj)) {
        const fromRel = relOf(path.resolve(root, from));
        for (const to of tos || []) {
          const toRel = relOf(path.resolve(root, to));
          edges.push({ from: fromRel, to: toRel, kind: "import", specifier: to });
        }
      }
    } catch (err) {
      warnings.push(`madge présent mais inutilisable : ${err.message}`);
    }
  }

  const analyzed = new Map();
  const toAnalyze = incremental && prev ? scanAbs : sourceAbs;
  for (const abs of toAnalyze) {
    const info = analyzeFile(abs);
    analyzed.set(info.path, info);
  }
  if (incremental && prev?.files) {
    for (const f of prev.files) {
      if (!analyzed.has(f.path) && sourceRels.includes(f.path)) {
        analyzed.set(f.path, f);
      }
    }
    // Rebuild edges if we used builtin analysis for changed files only
    if (engine.imports === "builtin") {
      edges.length = 0;
      for (const f of analyzed.values()) {
        for (const im of f.imports || []) {
          edges.push({
            from: f.path,
            to: im.to,
            kind: im.kind === "internal" ? "import" : im.kind,
            specifier: im.specifier,
          });
        }
      }
    }
  }

  if (morph?.mod?.Project) {
    try {
      const Project = morph.mod.Project;
      const project = new Project({
        tsConfigFilePath: tsconfig.file || undefined,
        skipAddingFilesFromTsConfig: !tsconfig.file,
      });
      if (!tsconfig.file) {
        project.addSourceFilesAtPaths(
          sourceAbs.map((f) => toPosix(f)),
        );
      }
      for (const sf of project.getSourceFiles()) {
        const rel = relOf(sf.getFilePath());
        if (!analyzed.has(rel) && !sourceRels.includes(rel)) continue;
        const names = [];
        for (const d of sf.getExportedDeclarations()) {
          names.push(d[0]);
        }
        const current = analyzed.get(rel) || {
          path: rel,
          exports: [],
          imports: [],
          apiCalls: [],
          titles: [],
        };
        if (names.length) current.exports = [...new Set(names)];
        analyzed.set(rel, current);
      }
      engine.structure = "ts-morph";
    } catch (err) {
      warnings.push(`ts-morph présent mais inutilisable : ${err.message}`);
    }
  }

  const prisma = parsePrismaSchemas(root, allFiles);
  const routes = detectRoutes(root, allFiles);
  const files = [...analyzed.values()].sort((a, b) =>
    a.path.localeCompare(b.path),
  );

  const e2e = [];
  const unitTests = [];
  for (const f of files) {
    if (isE2eFile(f.path)) {
      e2e.push({ file: f.path, titles: f.titles || [] });
    } else if (isUnitTest(f.path)) {
      unitTests.push({ file: f.path, titles: f.titles || [] });
    }
  }

  const hasDocsDir = exists(path.join(root, "docs")) || docs.some((d) => d.startsWith("docs/"));
  const hasDocs = docs.length > 0;
  const hasE2e = e2e.length > 0;
  // Repli si ni dossier /docs ni E2E. Un README racine seul ne remplace pas /docs.
  const noDocsFolder = !exists(path.join(root, "docs")) && !docs.some((d) => /(^|\/)docs\//.test(d));
  const fallbackMode = noDocsFolder && !hasE2e;
  if (fallbackMode) {
    warnings.push(
      "Repli activé : ni /docs ni tests E2E. Le découpage s'appuie sur les tests unitaires puis sur les routes. Confiance abaissée.",
    );
  }

  const assignment = assignFeatures(
    files.map((f) => f.path),
    routes,
  );

  const internalEdges = edges.filter((e) => e.kind === "import");
  const fileCycles = findCycles(internalEdges);
  const featureEdgeList = [];
  for (const e of internalEdges) {
    const fromF = assignment.get(e.from);
    const toF = assignment.get(e.to);
    if (fromF && toF && fromF !== toF) {
      featureEdgeList.push({ from: `feature:${fromF}`, to: `feature:${toF}` });
    }
  }
  const featureCycles = findCycles(featureEdgeList).map((cyc) =>
    cyc.map((x) => x.replace(/^feature:/, "")),
  );
  const cycles = [...fileCycles];

  // Import counts per file from distinct features
  const importersByFeature = new Map();
  for (const e of internalEdges) {
    const fromFeat = assignment.get(e.from) || featureFromPath(e.from + "/");
    const key = e.to;
    if (!importersByFeature.has(key)) importersByFeature.set(key, new Set());
    if (fromFeat) importersByFeature.get(key).add(fromFeat);
  }

  const sharedReasons = {};
  const sharedFiles = new Set();
  for (const f of files) {
    if (assignment.get(f.path) === "shared" || /(^|\/)shared\//.test(f.path)) {
      sharedFiles.add(f.path);
      sharedReasons[f.path] = "déjà classé dans shared/";
    }
  }
  for (const [file, feats] of importersByFeature.entries()) {
    const useful = [...feats].filter((x) => x && x !== "shared");
    if (useful.length < 2) continue;
    const inFeature = toPosix(file).match(/(^|\/)features\/([^/]+)\//);
    if (inFeature) {
      // Import croisé : ce n'est pas un candidat shared, c'est une frontière à casser.
      continue;
    }
    sharedFiles.add(file);
    sharedReasons[file] =
      sharedReasons[file] ||
      `importé par ${useful.length} features (${useful.sort().join(", ")})`;
  }

  const featureNames = new Set();
  for (const [file, name] of assignment.entries()) {
    if (name && name !== "shared") featureNames.add(name);
  }
  // Also from features/ folders even if somehow missed
  for (const f of files) {
    const m = f.path.match(/(^|\/)features\/([^/]+)\//);
    if (m) featureNames.add(m[2]);
  }

  const apiCalls = files.flatMap((f) => f.apiCalls || []);

  function entitiesFor(featureFiles, featureName) {
    const found = new Set();
    const blob = (featureFiles.join(" ") + " " + featureName).toLowerCase();
    for (const model of prisma.models) {
      const n = model.name.toLowerCase();
      if (
        featureFiles.some((f) => f.toLowerCase().includes(n)) ||
        blob.includes(n) ||
        featureName.toLowerCase().includes(n)
      ) {
        found.add(model.name);
      }
    }
    return [...found];
  }

  const features = {};
  for (const name of featureNames) {
    const featureFiles = files
      .map((f) => f.path)
      .filter((p) => assignment.get(p) === name)
      .sort();
    const featRoutes = routes.filter((r) => routeFeatureName(r.path) === name || featureFiles.includes(r.file));
    const featE2e = e2e.filter((e) => {
      const titles = (e.titles || []).join(" ").toLowerCase();
      return (
        e.file.toLowerCase().includes(name.toLowerCase()) ||
        titles.includes(name.toLowerCase())
      );
    });
    const depsFeat = new Set();
    const depsShared = new Set();
    for (const e of internalEdges) {
      if (!featureFiles.includes(e.from)) continue;
      const toFeat = assignment.get(e.to);
      if (toFeat && toFeat !== name && toFeat !== "shared") depsFeat.add(toFeat);
      if (
        toFeat === "shared" ||
        (sharedFiles.has(e.to) && !(toFeat && toFeat !== "shared")) ||
        /(^|\/)shared\//.test(e.to)
      ) {
        depsShared.add(e.to);
      }
    }
    const e2eTitles = featE2e.flatMap((e) => e.titles || []);
    const gaps = [];
    if (!featE2e.length) gaps.push("aucun test E2E associé");
    if (!featRoutes.length) gaps.push("aucune route clairement associée");
    const cyclesTouching = fileCycles.filter((c) => c.some((f) => featureFiles.includes(f)));
    if (cyclesTouching.length) {
      gaps.push(`${cyclesTouching.length} cycle(s) de fichiers impliquant cette feature`);
    }
    if (featureCycles.some((c) => c.includes(name))) {
      gaps.push("cycle de dépendances entre features");
    }
    const cross = [...depsFeat];
    if (cross.length) {
      gaps.push(
        `dépendances vers d'autres features à casser : ${cross.join(", ")}`,
      );
    }
    const feat = {
      name,
      files: featureFiles,
      routes: featRoutes,
      entities: entitiesFor(featureFiles, name),
      e2e: featE2e.map((e) => e.file),
      e2eTitles,
      dependencies: {
        features: [...depsFeat].sort(),
        shared: [...depsShared].sort(),
      },
      gaps,
    };
    feat.confidence = confidenceFor(feat, {
      hasDocs: hasDocsDir || hasDocs,
      fallback: fallbackMode,
    });
    feat.confidenceWhy = fallbackMode
      ? "repli sans /docs ni E2E"
      : feat.confidence === "haute"
        ? "docs, E2E et emplacement cohérents"
        : feat.confidence === "moyenne"
          ? "signaux partiels (dossier, routes ou E2E)"
          : "peu de signaux documentaires ou de tests";
    feat.goal = "";
    features[name] = feat;
  }

  const overlaps = [];
  const claimed = new Map();
  for (const [file, name] of assignment.entries()) {
    if (!name || name === "shared") continue;
    if (sharedFiles.has(file) && name !== "shared") {
      // imported by many : potentiel chevauchement
      const importers = [...(importersByFeature.get(file) || [])].filter(
        (x) => x !== "shared",
      );
      if (importers.length >= 2 && !/(^|\/)shared\//.test(file)) {
        overlaps.push(
          `\`${file}\` est importé par ${importers.sort().join(", ")} (candidat shared, à extraire avant le parallèle)`,
        );
      }
    }
    if (claimed.has(file) && claimed.get(file) !== name) {
      overlaps.push(
        `\`${file}\` assigné à la fois à ${claimed.get(file)} et ${name}`,
      );
    }
    claimed.set(file, name);
  }

  // Enrich edges with feature names for mermaid
  const labeledEdges = edges.map((e) => ({
    ...e,
    fromFeature: assignment.get(e.from) || null,
    toFeature: assignment.get(e.to) || null,
  }));

  const featureList = Object.values(features).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  function parisStamp(date = new Date()) {
    const parts = new Intl.DateTimeFormat("fr-FR", {
      timeZone: "Europe/Paris",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).formatToParts(date);
    const g = Object.fromEntries(parts.map((x) => [x.type, x.value]));
    return `${g.year}-${g.month}-${g.day} ${g.hour}:${g.minute}:${g.second} Europe/Paris`;
  }
  const generatedAt = new Date().toISOString();
  const generatedAtLocal = parisStamp();
  const graph = {
    generatedAt,
    generatedAtLocal,
    root,
    engine,
    incremental,
    baseCommit: currentCommit(root),
    warnings,
    files,
    edges: labeledEdges,
    cycles,
    fileCycles,
    featureCycles,
    routes,
    prisma,
    apiCalls,
    docs,
    e2e,
    unitTests,
    features,
    featureList,
    shared: { files: [...sharedFiles].sort(), reasons: sharedReasons },
    overlaps: [...new Set(overlaps)],
    fallbackMode,
  };

  const mmd = buildMermaid(
    features,
    labeledEdges,
    cycles,
    [...sharedFiles].sort(),
  );
  const md = renderFeaturesMd(graph);

  // graph.json : featureList est dérivé, on le garde pour confort
  fs.writeFileSync(path.join(outDir, "graph.json"), JSON.stringify(graph, null, 2) + "\n");
  fs.writeFileSync(path.join(outDir, "graph.mmd"), mmd);
  fs.writeFileSync(path.join(outDir, "features.md"), md);

  console.log(
    JSON.stringify(
      {
        ok: true,
        root,
        out: {
          graph: path.join(outDir, "graph.json"),
          mermaid: path.join(outDir, "graph.mmd"),
          features: path.join(outDir, "features.md"),
        },
        engine,
        incremental,
        features: featureList.map((f) => f.name),
        cycles: fileCycles.length,
        featureCycles: featureCycles.length,
        shared: graph.shared.files.length,
        fallbackMode,
        warnings,
      },
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err.stack || err.message || err);
  process.exit(1);
});
