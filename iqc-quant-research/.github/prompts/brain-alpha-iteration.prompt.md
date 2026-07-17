---
name: BRAIN Alpha Iteration Runbook
description: Run a complete WorldQuant BRAIN alpha iteration from diagnostics to ranked next variants.
argument-hint: Paste formula, settings, and latest simulation pass/fail stats.
agent: BRAIN Alpha Journey Coach
---
Run a structured BRAIN alpha iteration using the provided input.

If the user asks for "the next one" or "just the formula", return only the single best next variant and keep it minimal.

Required input:
- Formula (Fast Expression)
- Settings: region, universe, delay, decay, truncation, neutralization
- Metrics: Sharpe, turnover, fitness, returns, drawdown, margin
- IS testing status with exact fail and cutoff

Output:
1. Quick diagnosis
2. Three ranked formula variants
3. Simulation order
4. Submission readiness checklist
