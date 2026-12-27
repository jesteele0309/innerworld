---
name: innerworlds-privacy-security
description: Review and test INNERWORLDS changes involving account identity, encrypted sync, AI permissions, provider spending, private artist data and collaborative sharing.
---
# Privacy and security

Read [privacy boundaries](../../../docs/development/PRIVACY.md), and trace actual call sites and data shape. Threat-model a specific change: who can access which data, how authorization is verified server-side, where payloads persist, and what happens when identity, consent, connectivity or deletion changes. Do not assume an unverified email is an identity proof.

Maintain local-only journals, birth data and private reflections by default. A consciously attached visual direction or prompt can contain sensitive material; disclose destination and fields before sending. Do not include personal content, reference pixels, keys or logs in repo/PRs, research prompts or external evaluation services. Sync must preserve encryption/isolation and never restore a different artist's data silently. Consent to sharing one artwork is not consent to expose an account, Artistic DNA, private notes, other versions or training.

Test cross-tab pause/resume, account switches, stale/canceled jobs, no silent retry/replay, duplicate requests, unauthenticated access, unauthorized artist access, shared-resource revocation, deletion, corrupt/oversized inputs and storage failures as applicable. Fail closed if auth or accounting is uncertain. Verify cost guards before mock/preview calls; no live billing or paid requests without explicit separate approval. Use test-only storage/fixtures and never perform a production migration or change secrets without permission.

No external uploads, security probing of live systems, destructive cleanup, policy changes or migrations unless explicitly approved for that task. State concrete risks, evidence, impact, remedy, and whether it blocks release.
