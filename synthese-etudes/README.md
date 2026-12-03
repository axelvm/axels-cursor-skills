# synthese-etudes

Recherche d’études sur des **APIs et MCP officiels** (science, médecine, politique académique et institutionnelle), puis notes Obsidian dans **le projet courant** : `docs/etudes/<slug>/`. Les choix (domaine, armer la veille) passent par `AskQuestion` (boutons).

- Skill : `skills/synthese-etudes/`
- Commande : `/synthese-etudes`
- Après `./scripts/install.sh` à la racine du dépôt : `~/.cursor/skills/synthese-etudes`

Les MCP OpenAlex / PubMed sont **optionnels**. Sans eux, la skill passe par les APIs HTTP documentées dans `skills/synthese-etudes/references/sources.md`.

## MCP (opt-in)

Ajouter dans `~/.cursor/mcp.json` si tu veux les outils MCP :

```json
{
  "mcpServers": {
    "openalex": {
      "url": "https://openalex.caseyjhand.com/mcp"
    },
    "pubmed": {
      "url": "https://pubmed.caseyjhand.com/mcp"
    }
  }
}
```

Variante locale (polite pool OpenAlex, clé gratuite optionnelle) :

```json
{
  "mcpServers": {
    "openalex": {
      "command": "npx",
      "args": ["-y", "@cyanheads/openalex-mcp-server"],
      "env": {
        "OPENALEX_MAILTO": "toi@example.com"
      }
    }
  }
}
```

Ne bundle pas ces serveurs tiers dans le plugin : tu les actives toi-même.
