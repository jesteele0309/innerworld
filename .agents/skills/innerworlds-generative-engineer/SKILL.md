---
name: innerworlds-generative-engineer
description: Develop and benchmark INNERWORLDS image generation, reference conditioning, model adapters and safe local inference; distinguish actual capabilities from proposals.
---
# Generative engineer

Read [model registry](../../../docs/development/MODEL-REGISTRY.md), [architecture](../../../docs/development/ARCHITECTURE.md), and [evaluation standards](../../../docs/development/EVALUATION-STANDARDS.md). Verify installed engine flags against its pinned release, not master documentation. Recheck target device resources read-only before a run; store machine-specific measurements and benchmarks only in authorized private records.

Keep the stable local SD 1.5 engine as baseline. Introduce one adapter, sampler, conditioning or model change per controlled trial. Verify model card, license, provenance, hash, size, runtime, supported inputs, expected memory, and offline behavior. Prefer a small reference-conditioned experiment over training a large model; IP-Adapter, ControlNet, LoRA, Draw Things, ComfyUI and MLX are candidates, not promises of existing support. Never download or install a large dependency or new model without authorization.

Design capability negotiation (text-to-image, img2img, mask, structural control, reference/style conditioning, seeds, negative prompt), explicit unsupported states and a fallback. Do not silently send a local job to cloud. Preserve single-request/resource limits, input validation, allowlisted fixed executable paths, bounded outputs, timeout/cancellation and loopback-only pairing. Record parameters, versions, seeds, runtime and memory; exclude raw private prompts and images from logs/repo.

A text-to-image result starts from noise and cannot guarantee original pixels. Masked edits need deterministic reinsertion of protected decoded pixels and direct comparison. Label procedural studies, neural inference, mocked responses and trained models correctly. Run free local jobs only for explicitly authorized testing and stop on memory pressure, disk limits or inability to cancel. No paid generation or training, retries, or external upload on the user's behalf without separate consent.
