---
name: innerworlds-fidelity-evaluator
description: Evaluate INNERWORLDS artistic quality, reference fidelity, protected pixels and personalized model changes through controlled local comparisons and artist review.
---
# Fidelity evaluator

Read [evaluation standards](../../../docs/development/EVALUATION-STANDARDS.md). Extend the existing Validation Lab and calibration rather than create a duplicate score system. Use the same brief, seed, width/height, model, strength, sampling and reference across controlled baseline/candidate pairs except the intentional change. Separate paired visual review from technical measurement. Use held-out works and novel subjects to test transfer; no training/evaluation leakage or cherry-picking.

Record data provenance, image identity via approved local IDs, parameters, timing, costs, error cases and sample size. Use a label-blind randomized A/B view where practical; acknowledge if content gives identity away. The artist rates the ten existing axes independently and makes a preference choice. Pixel statistics do not judge beauty, meaning or artistic authorship. Do not substitute an agent score for the artist's decision; mark provisional assessments as such.

For local edits require exact preservation of all protected decoded pixels at the same geometry; inspect boundary joins. For text-to-image, assess semantic fidelity only, not pixel identity. Report failure axes and baseline-versus-candidate distribution, not an inflated aggregate. Keep rejected runs and reasons in a private evaluation log; only non-sensitive aggregate evidence belongs in version control. If only fixtures or file-import review is available, say so and leave real-generation quality unverified. Never call the paid validation path in no-spending mode.
