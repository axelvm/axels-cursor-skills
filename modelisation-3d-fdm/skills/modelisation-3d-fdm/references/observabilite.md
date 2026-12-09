# Observabilité, coûts et délégation

Charge cette référence à chaque transition de phase.

## Principe

Sépare strictement :

- coût d'exécution : LLM, sous-agents et appels MCP ;
- coût de fabrication estimé : matière, machine et énergie.

Une absence de métrique vaut `null`, jamais `0`. Ajoute la méthode
d'estimation, la devise et la source.

## Événement de phase

Chaque phase ou appel significatif ajoute un événement :

```json
{
  "event_id": "uuid",
  "phase_id": "SPEC",
  "parent_event_id": null,
  "actor": "orchestrator|subagent|mcp|script",
  "operation": "build_specification",
  "input_hashes": [],
  "output_hashes": [],
  "tool": {"name": null, "version": null},
  "started_at": "ISO-8601",
  "duration_ms": null,
  "llm": {
    "model": null,
    "input_tokens": null,
    "output_tokens": null,
    "cache_read_tokens": null,
    "cost": null
  },
  "mcp": {
    "server": null,
    "tool": null,
    "calls": null,
    "cost": null
  },
  "status": "completed|blocked|failed|aborted",
  "error_code": null
}
```

Enregistre les mesures exposées par les outils. Ne tente pas de déduire les
tokens d'un texte affiché. Si la plateforme ne fournit pas un coût, conserve
les volumes disponibles et `cost: null`.

## Cache et répétitions

Une sortie est réutilisable si :

- les empreintes des entrées sont identiques ;
- le moteur, l'outil et leurs versions sont identiques ;
- aucune gate ou donnée amont n'a été invalidée ;
- le contrôle précédent a réussi.

Note `cache_hit: true` et l'événement source. Ne rappelle pas un MCP pour
confirmer une sortie inchangée.

## Décision de délégation

Avant chaque sous-agent, renseigne :

```yaml
delegation:
  objective: null
  required_evidence: []
  expected_output: null
  why_not_deterministic: null
  can_run_in_parallel: false
  invalidated_by: []
```

N'appelle pas de sous-agent si `why_not_deterministic` reste vide. Donne-lui
une tâche bornée et un contrat de sortie; ne lui délègue pas l'ensemble du
workflow.

## Parallélisation

Possible seulement si :

- les entrées sont figées par la même gate ;
- aucun travail ne modifie la source canonique en parallèle ;
- les sorties ont des chemins distincts ;
- l'échec d'une tâche ne rend pas le travail de l'autre inutile.

Typiquement, après `GATE_MODEL`, BOM, rendus techniques et préparation du PDF
ont des sorties disjointes. Deux sous-agents à la fois ; un troisième
seulement dans ce cas. Exports géométriques et contrôle de ces exports restent
séquentiels.

## Budget et arrêt

Avant chaque phase, compare estimation et réalisé :

```yaml
budget:
  phase: MODEL
  estimated_llm_calls: 1
  estimated_mcp_calls: 6
  max_retries_same_error: 2
  actual_llm_calls: 0
  actual_mcp_calls: 0
  variance_reason: null
```

Avant de dépasser une limite chiffrée donnée par l'utilisateur, appelle
`AskQuestion` (Continuer malgré le dépassement / Arrêter). Sans limite,
signale les écarts importants mais n'invente pas de plafond monétaire.

## Totaux

Le résumé final expose séparément :

```json
{
  "execution": {
    "llm_cost": null,
    "mcp_cost": null,
    "currency": "EUR"
  },
  "manufacturing_estimate": {
    "mass_g": null,
    "print_time_min": null,
    "material_cost": null,
    "machine_cost": null,
    "energy_cost": null,
    "currency": "EUR",
    "estimation_method": null
  }
}
```
