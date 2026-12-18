# Innerworlds — hosted build

A static page plus one server function, ready for Vercel.

- `index.html` — the whole app. Built from `/iw/build.py`; do not edit by hand.
- `api/insight.js` — writes an AI reflection from journal entries. Stores and logs nothing.
- `vercel.json` — security headers. Only the Met's servers are allowed for images and data.

## Deploy

1. In this folder run `npx vercel@latest` and follow the prompts (framework: Other).
2. Run `npx vercel@latest --prod` to publish.

AI reflections use Vercel AI Gateway with the project's own deployment token, so no key is needed.
Model: `anthropic/claude-haiku-5.5`. Set a spend budget for AI Gateway in the Vercel dashboard;
the function's own limit (10 requests per visitor per hour) is best effort only.

## Membership preview

Open `#membership` or choose Membership above the Studio composer. Free receives 12 credits at midnight UTC. Studio is a **sandbox-only** tier with 60. Account usage follows the linked artist key. Guests use a browser ID, so clearing browser storage or choosing another browser starts a separate guest allowance. Classic uses guest credits. Re-enable automatic suggestions if desired. Each new batch costs 1 credit and cached suggestions are free.

The private Blob store used by Atlas sync must support conditional writes. A daily ledger for each environment reserves each request before gateway use. Each completed image costs 2 credits and text and vision requests cost 1. The older four-image API reserves 8. Errors release artist credits, and abandoned holds expire after three minutes. A completed server request can still count after the client disconnects. No automatic retries. The last 12 entries for the current day appear in the panel. Historical ledger files persist in private storage until removed. They contain no image, text, raw account token or personal profile.

`IW_DAILY_CREDIT_CAP` defaults to 240 attempted credits across all artists in the environment. Set it to 0 to stop new hosted AI calls. An invalid value, storage outage or repeated conflicts block new provider calls. Failed provider attempts count against the shared ceiling. Credit limits are usage units. Configure independent gateway spend controls before any public rollout. Personal fal training and generation are separate, explicitly confirmed, artist-funded requests.

### Test subscriptions

Only configure these on an isolated non-production preview with a test Blob store. Use a Stripe test secret in `STRIPE_TEST_SECRET_KEY`, a recurring test price ID in `STRIPE_TEST_PRICE`, and the fixed HTTPS origin without a trailing slash in `STRIPE_TEST_ORIGIN`. Enable the test customer portal and cancellation. Link an artist account in that preview, open Membership, try test checkout, then refresh to review status. A matching active Stripe subscription on the server determines access. The portal handles changes and cancellation. Test customer IDs are linked to the account in private storage. No client-supplied plan, price, redirect or customer ID grants access. Production always disables billing.

Before selling memberships, establish prices, support and cancellation terms, account recovery, retention and deletion procedures, payment reconciliation, a scalable transaction store, and a separately reviewed live integration. The daily Blob records are intended for a small beta.
