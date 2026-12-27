# Artistic fidelity and model evaluation

Use existing Validation Lab: ten 1–5 ratings, 0–100 normalization, separate preference choice. Do not redefine the existing score silently. Imported paired files and held-out reference permit a free review. In inspected code, `validation.js` provider requests mark `paid:true`; do not execute that route under no spending.

| Axis | Review question |
| --- | --- |
| Composition | Is crop, emphasis and negative space deliberate? |
| Color | Do relationships and contrast match the intent, not an accidental cast? |
| Lighting | Are shadow shapes and direction coherent? |
| Texture | Do brushwork/material/construction feel authentic? |
| Symbolism | Does the visual motif serve the intended meaning? |
| Emotional intent | Does the artist recognize the desired resonance? |
| Signature | Is the handling recognizably theirs without copying content? |
| Originality | Is the interpretation meaningfully distinct from references? |
| Brief | Does subject, anatomy, form and requested direction adhere? |
| Protected details | Are explicit semantic constraints respected; for edits, do locked pixels match exactly? |

## Protocol
1. Curate representative artist-authorized references: keep collection separation, remove duplicates, choose held-out examples and a novel subject. Never use held-out images in training or conditioning for that holdout test.
2. Compare baseline/candidate under matched prompt, seed, dimensions, sampler, settings and intended model/adapter changes. Pre-register variable and scoring; use multiple seeds when resources permit. No selective reporting.
3. Log technical evidence (actual runtime, process memory + system pressure if measured, geometry, protected pixel differences, error/provider call counts). Objective image statistics describe color or structure, not beauty or authorship.
4. Randomize pair labels where practical; artist completes ratings and preference independently of the automation. Identity may still be recognizable. Provisional developer observations are not artist approval.
5. Report individual axes, sample count, comparisons, variance or ranges, rejected results and limitations. Score delta is descriptive, not proof of better model across an untested population.

## Suggested acceptance gates (confirm for each feature)
- No changes to protected decoded pixels at unchanged geometry in any tested edit. Compare lossless PNG and inspect boundary seams; document resampling separately.
- Artist-approved semantic keep constraints; a protection rating under 4/5 blocks that pair's approval. Original generation cannot satisfy exact pixel locking.
- Candidate preferred on a majority of sufficient matched held-out cases, or review inconclusive; never claim improvement from one image or automated score alone. Track axis regressions, especially anatomy, color and material.
- Zero unauthorized provider calls; cost and consent evidence. If no permitted real local render, use fixtures for integration and label artistic quality pending.
- Preserve review history without raw images/prompts in source control. Private data in approved local-only storage; versioned anonymized aggregate if approved.

Use [templates](TEMPLATES.md) for trial logs, report and release check.
