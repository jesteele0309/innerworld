# Privacy, consent and safety boundaries

The artist controls their data, experimentation and creative reuse. This document is an engineering guardrail, not a privacy policy published to customers.

| Data category | Default boundary |
| --- | --- |
| Journal, private reflections, feelings, birth/chart data | Local/private; not sent by default; not inferred as diagnosis, not copied into telemetry |
| Private artworks, references, masks and personal Artistic DNA | Local or explicitly enabled encrypted sync; share only a selected resource and approved metadata |
| Prompts/creative descriptors | Potentially sensitive; may include deliberately attached directions; show exact action and destination when an external send is permitted |
| Account credentials, temporary loopback key, tokens and secrets | Never commit, log, embed in URL, use in fixture or cross boundary unless required by approved auth flow |
| Reviews, model versions and feedback | Minimal typed data; private by default; permissioned, reversible influence; only approved anonymized aggregates for QA |
| Public/hosted analysis, generation, training | Off in no-spend testing; explicit separate consent for data and cost, no silent fallback |

Existing architecture includes optional encrypted Studio sync, private Blob storage, and loopback pairing gated to approved origin (consult real code). Do not broaden these while adding features. Separate cloud/preview test records and local Studio origins; account recovery and device revocation claims must reflect actual behavior. Unverified email alone isn't proof of identity.

## Tests to adapt to the feature
- Auth absent, stale, switched and revoked; cross-user resource guesses rejected server-side; no role trusting client input; no unexpected data when sharing/revoking.
- Cross-tab AI pause, resume without replay, stale queued response, cancellation, duplicate action, rate/credit reservation and failure. Local tools continue with AI paused.
- Privacy filter at actual API boundaries, not only UI; explicit attachment of visual guidance; no unexpected prompt, image or private reflection in logs; no unauthorized provider call.
- Sync encryption round trip, conflict handling, resume and recovery, account sign-out, corrupt data, deletion with clear scope and no orphaned public link.
- For 16 collaboration: scope invitation to target object, expiration, least privilege, accepted/revoked state, invitation replay protection and independent Journal/DNA visibility tests.
- For beta: privacy-preserving aggregate events, consent and opt-out, retention/deletion, no raw journal, birth info, artwork or prompts. No live analytics service installation without approval.

No production migrations, public indexing, user data cleanup, live payments, changes to security settings or external data transfer without explicit applicable approval.
