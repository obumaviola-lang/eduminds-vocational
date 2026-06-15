---
name: BRAIN Alpha Iteration Runbook
description: Run a complete WorldQuant BRAIN alpha iteration from diagnostics to next formula candidates.
argument-hint: Paste formula, settings, and latest simulation pass/fail stats.
agent: BRAIN Alpha Journey Coach
---
Run a structured BRAIN alpha iteration using the provided input.

Required input:
- Formula (Fast Expression)
- Simulation settings: region, universe, delay, decay, truncation, neutralization
- Latest metrics: Sharpe, turnover, fitness, returns, drawdown, margin
- IS testing status with exact fail reason and cutoff

Workflow:
1. Identify the primary blocking test.
2. Diagnose likely cause from the metrics and fail message.
3. Propose exactly 3 ranked formula variants.
4. Keep each variant to minimal changes from the base formula.
5. For each variant, add one-line expected effect and risk.
6. End with a recommended execution order and a pass-readiness checklist.

Output format:
- Section 1: Quick diagnosis (3 to 5 lines)
- Section 2: Ranked variants (copy-paste formulas)
- Section 3: What to simulate next (numbered steps)
- Section 4: Submission readiness checklist
