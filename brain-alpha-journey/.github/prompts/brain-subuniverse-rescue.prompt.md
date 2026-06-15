---
name: BRAIN Sub-Universe Rescue
description: Repair an alpha that fails sub-universe Sharpe with minimal formula changes.
argument-hint: Paste formula, settings, and current sub-universe fail details.
agent: BRAIN Alpha Journey Coach
---
Focus only on fixing sub-universe Sharpe failure while preserving overall alpha quality.

Required input:
- Formula (Fast Expression)
- Settings: region, universe, delay, decay, truncation, neutralization
- Current and previous metrics if available
- Exact fail line with score and cutoff

Task:
1. Explain likely root cause in up to 4 lines.
2. Provide 3 micro-adjustment variants, ranked by pass probability.
3. Each variant must modify only one of:
- one coefficient
- one lookback
- one neutralization granularity
4. Include one-line expected effect and rollback condition for each.
5. Add a short stop rule: when to abandon and revert.

Output format:
- Diagnosis
- Variant A/B/C formulas
- Simulation order
- Stop rule
