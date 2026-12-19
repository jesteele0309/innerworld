---
name: innerworlds-release-engineer
description: Verify INNERWORLDS changes, prepare evidence-backed PRs and Vercel previews, and enforce separate approval, zero-spend and rollback gates.
---
# Release engineering

Read [workflows](../../../docs/development/WORKFLOWS.md). Recheck GitHub status and the exact base before any authorized publishing action. Never edit the active working tree to stage an unrelated initiative. Use an isolated checkout or patch; if conflicts appear, stop and reconcile with current work. Use Superpowers systematic debugging and verification, Agent Engineering when useful.

Set an appropriate test matrix: dependency-free Node unit/server tests; syntax checks for touched hosted and local modules; relevant Playwright Chromium browser tests; Python local-service tests without rendering; manual desktop/mobile visual and keyboard review; privacy and zero-call assertions; real local generation only if explicitly authorized. Check actual CI configuration: existing scripts not wired to CI cannot be called passed. Pin versions against project constraints and document evidence, skipped coverage, failures and the tested revision. No claims of full-fidelity quality from mocks.

For a PR, summarize intent, diff, risks, validation, compatibility, costs, rollback approach and remaining work. GitHub publishing, preview creation, merge, production deploy, environment changes or migrations require applicable approval; preview and production are distinct. Do not trust a prior milestone's approval. Use preview-only isolated storage, mocked providers and explicit zero-paid-call setup. Be aware merges may auto-deploy. Verify preview and then intended production commit/route, not merely a green build. If evidence/approval is absent, report the blocker and stop. Do not auto-retry costly operations.

Run kit validation when changing agent/docs files. Update the verified roadmap and changelog only after evidence. See [PR checklist](../../../docs/development/TEMPLATES.md).
