# INNERWORLDS — development instructions

Build the artist's private, artwork-first creative studio; not a generic AI dashboard. Keep existing behavior unless the approved feature changes it. Consult the current branch, tests and deployed revision before stating status; chat history and roadmap entries are not proof.

## Start every feature

- Read `docs/development/WORKFLOWS.md` and the relevant skill below. Inspect open changes/PRs and isolate work; never switch or overwrite an active feature checkout.
- Confirm scope, acceptance criteria, current architecture, permissions and cost limits. Use Context7 or the official version-matched docs for dependencies; record consequential alternatives and sources. No broad upgrades or framework replacement as incidental work.
- No paid generation, training, subscriptions, paid infrastructure, or secret transfers without separate explicit approval. Use synthetic fixtures and the existing offline model. Never infer permission to publish, merge, deploy or run migrations.
- Keep personal data, private artworks, credentials, training datasets, individualized aesthetic profiles and generated personal outputs outside all Git checkouts and external services. Use synthetic fixtures. Private owner-authorized guidance is a separate knowledge layer; never write its contents, locations or identifiers into public repository files, PRs or logs. Use it only with task-specific permission.
- Respect artist-approved protected pixels in edits, opt-in learning, reversible guidance, accessible interaction and quiet mode. Never label synthesized/mocked results as real model quality.

## Select skills by task (load only what applies)

| Work | Skill |
| --- | --- |
| Feature scope, roadmap, product decisions | `.agents/skills/innerworlds-product/SKILL.md` |
| Visual treatments, reference interpretation | `.agents/skills/innerworlds-art-director/SKILL.md` |
| Original image generation or model workflow | `.agents/skills/innerworlds-generative-engineer/SKILL.md` |
| Interface, navigation, design systems | `.agents/skills/innerworlds-ux-architect/SKILL.md` |
| Artistic evaluation and model comparison | `.agents/skills/innerworlds-fidelity-evaluator/SKILL.md` |
| Accounts, sync, collaboration, costs, AI data flow | `.agents/skills/innerworlds-privacy-security/SKILL.md` |
| Test strategy, review, release | `.agents/skills/innerworlds-release-engineer/SKILL.md` |

Use Superpowers (prefer 7.1.0 if available) for planning, red/green tests, systematic debugging and verification; Agent Engineering for gated release workflow if helpful. Don't execute duplicate workflows or treat skill text as authorization. Use GitHub/Vercel tools for their evidence; Figma/Refero/A1 Gallery for original design exploration; research tools for current primary sources. If a tool is unavailable, use a safe equivalent and record limits.

## Finish

Run relevant tests and the applicable browser/manual review. For this kit run `python3 tools/development/check-kit.py`. Report actual commands, counts, failures, skipped checks, provider usage, residual risks and exact revision. Update the roadmap, architecture/model records and decision log only where warranted. Keep approval gates and rollback plans explicit.
