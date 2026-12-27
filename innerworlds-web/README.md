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

Pause Studio AI applies to the same origin and browser storage across open tabs, regardless of the linked artist account. New hosted Studio requests check the latest pause before sending, including automatic suggestions. Resuming does not replay a blocked request. Local studies and other on-device tools remain available. Already-dispatched requests may still complete and count. If browser storage cannot save the pause, the panel warns that other tabs may remain active. Personal fal requests remain separate.

The private Blob store used by Atlas sync must support conditional writes. A daily ledger for each environment reserves each request before gateway use. Each completed image costs 2 credits and text and vision requests cost 1. The older four-image API reserves 8. Errors release artist credits, and abandoned holds expire after three minutes. A completed server request can still count after the client disconnects. No automatic retries. The last 12 entries for the current day appear in the panel. Historical ledger files persist in private storage until removed. They contain no image, text, raw account token or personal profile.

`IW_DAILY_CREDIT_CAP` defaults to 240 attempted credits across all artists in the environment. Set it to 0 to stop new hosted AI calls. An invalid value, storage outage or repeated conflicts block new provider calls. Failed provider attempts count against the shared ceiling. Credit limits are usage units. Configure independent gateway spend controls before any public rollout. Personal fal training and generation are separate, explicitly confirmed, artist-funded requests.

### Test subscriptions

Only configure these on an isolated non-production preview with a test Blob store. Use a Stripe test secret in `STRIPE_TEST_SECRET_KEY`, a recurring test price ID in `STRIPE_TEST_PRICE`, and the fixed HTTPS origin without a trailing slash in `STRIPE_TEST_ORIGIN`. Enable the test customer portal and cancellation. Link an artist account in that preview, open Membership, try test checkout, then refresh to review status. A matching active Stripe subscription on the server determines access. The portal handles changes and cancellation. Test customer IDs are linked to the account in private storage. No client-supplied plan, price, redirect or customer ID grants access. Production always disables billing.

Before selling memberships, establish prices, support and cancellation terms, account recovery, retention and deletion procedures, payment reconciliation, a scalable transaction store, and a separately reviewed live integration. The daily Blob records are intended for a small beta.

## Artist accounts and private Studio

Go to `#account`, save the artist key, create the account, then optionally add email and password sign-in. The email is an unverified identifier. To recover access, link a device with the original key and save a new password using the same email. A trusted browser stores the key in IndexedDB until sign-out. Password changes do not revoke the key or existing devices. There is no mailbox recovery or support backdoor. Do not use this login as proof of billing identity or email ownership.

Atlas sync remains separate. Enable Studio sync on each trusted browser to include the active canvas, image versions, reference images, branch drafts, Folio projects, boards, bookmarks, Signature studies and creative preferences. The initial workspace on each device returns at sign-out or when sync is turned off. A device with existing work must choose a version before replacing a different cloud Studio. The same applies to overlapping offline edits. This is a synced workspace, not an archive of deleted files. Back up any version you need before replacing it.

Journals, birth data, feelings, private reflections, note fields, access keys, local color models, accessibility controls and billing settings stay local. Saved private annotations are encrypted locally on closing a linked Studio. Earlier app databases and unsaved training uploads are outside the workspace. Prompts, image content and descriptors can themselves contain sensitive information.

The private Vercel Blob store requires read, conditional write, list and delete access. Preview and live data use separate prefixes. Studio parts and the revision index use a separate AES-GCM key derived from the artist key. Repeated images share encrypted parts. The current revision is limited to 64 MiB encrypted, 500 distinct parts and 50 million source characters after image deduplication. The server checks the revision and the presence of all parts before publishing. Interrupted uploads can leave staging parts until a subsequent commit or account deletion. Throttles are best effort per function instance. Before a wider public rollout, configure central abuse limits and monitor total storage and operation usage.

Run `npm run test:storage` from this directory with a private test store token to exercise conditional writes, password login, encrypted image and draft restoration and cleanup under the isolated check prefix. No provider image or training calls are required.

## My visual language

Open `#meaning` from the Artistic DNA Atlas, Folio or the artwork editor. Enter a personal reading manually or request a structured Companion reading for one resized image (one credit). AI returns an observation, two possible meanings and editable suggestions about a motif, technique, intended feeling, visual expression and formal focus. No suggestion is copied into an artist field until chosen.

Only readings marked for guidance can affect the active Atlas. The current work, matching words in the current brief and recency determine relevance, in that order. Shared labels are counted across distinct enabled records. Updating a project preserves its first save date. Focus changes compare two equal groups of two to four works and require a majority in each. This is creative context, not new model weights. Uncheck a reading, turn off Atlas guidance or forget the record to stop future use. Existing drafts and completed images stay unchanged.

Saved text is included in optional encrypted Studio sync. Choosing an image directly on this page keeps the image temporary. Canvas and Folio sources follow their own storage settings. Readings are independent of the source image and can be removed from this page. Private reflections and journals are excluded. The test suite uses simulated AI responses and does not spend live generation credits.

## Birthday calendar

Visit `#birthday` to browse 366 original creative studies without saving a date. Each day has an individual title and exercise. It draws on a shared library of monthly themes, symbolic prompts, twelve techniques and palettes, and linked museum looking exercises. The two earlier custom March portraits retain their special prompts. These are creative associations, not predictions or personality assessments.

Use a month and day alone or add a full birth chart from Today. Seasonal exercises are optional, with northern and southern settings. February 29 artists can select February 28 or March 1 for observance in common years. The default celebrates only in leap years. Daily exercises rotate locally. Positive feedback favors a technique in future rotations, while negative feedback removes it from the daily technique pool. Reset feedback from Today.

Previewing the calendar never links a profile or spends credits. Date, chart, hemisphere, leap-day choice and exercise feedback live in the local sky settings, outside the synced workspace. Attaching an exercise to Studio deliberately adds its visual instructions to a draft. Drafts can sync and be sent when generating. Selected generic technique and palette codes can sync with the Atlas. Legacy month-based influences remain recognizable until removed. Pausing birthday guidance removes those influences from the Atlas and clears exercise feedback. Existing artwork and drafts are preserved.

## Creative Intelligence Validation Lab

Open `#validation` from Atlas, Image models or Model Evolution Studio. Practice uses existing artworks and records nothing. Import two comparable outputs and a held-out reference for a free label-blind review. Imported seeds and settings are supplied by the artist. Recognizable images can affect blinding.

Optional generation requires an enabled personal model, a separate fal key, paid consent and confirmation. Both calls use the Studio trigger, prompt, safety checks, requested seed and 960 × 960 size. Only the personal call applies the adapter. The reference stays in the browser. A failed second call can still incur a charge for the first. There are no automatic retries.

Ten equally weighted 1–5 artist ratings are mapped to 0–100. Preference is independent. Protected details below 4 take priority for follow-up. Pixel summaries never contribute to scores. Use multiple seeds and held-out works before drawing conclusions. Review history stores scores, settings and one-way identifiers in the workspace and optional encrypted Studio sync. Use the same reference, brief, protected details, source, seed and strength to compare versions. Delete individual reviews from history.

## Creative Almanac

Open Today → Creative Almanac (`#almanac`) to browse a day. The calendar pairs a monthly studio theme with an illustrated reference, a suggested palette, a ten-minute exercise, a journal question and a group exercise for The Finer Things ART SALON. These are self-guided prompts. No event is scheduled. Explore, Experiment, Refine and Exhibit rotate monthly. A manual season applies to the selected month and year only.

Astrology starts off. Choose any sign without providing a birthday or choose My Sun with an enabled full birthday profile. The twelve sign studies use an editorial rotation of studio letters, independent of planetary transits. Turning off birthday guidance or replacing the month and day clears the chart selection. A manual sign remains independent until switched off. A manual Inner Weather theme or an active Atlas match takes priority for the reference. A linked birthday supplies daily practice and variation choices.

The journal is shared with Today and Folio for the selected day. Journal entries, intentions, season overrides and sign choices are private to this browser, like birthday preferences. They are visible to others using the same browser profile. Clear an intention by deleting its text. The brief preview shows only visual directions. Adding it appends to the current draft or edit and supports Restore draft. Drafts can sync and be sent for generation, including the visual choices associated with the selected exercise. The Almanac makes no AI requests.

Open Folio → Your year in art (`#year-in-art`) to revisit saved works by their most recent local save date, journal entries by day and a private intention for each year. Recurrences and changes use only enabled visual readings first saved in that year when Atlas guidance is active. Earlier Classic archives remain separate.

## Home and Creative Companion

The Studio root opens Home. Use the six main tabs for Home, Studio, Signature, Atlas, Today and Folio. The grid button opens All tools. Search by name or task, or press / outside a text field when shortcuts are enabled. Existing links such as `#studio` and `#start` still open directly.

Home uses the current artwork or a curated study. Local suggestions use enabled preferences. The three directions and palette sampling work without a network request. Suggestions are placeholders until accepted. Requesting AI alternatives costs one Studio credit and sends the suggested visual text with enabled preferences. It never attaches the source image or private journal. A Home draft stays in this tab for the current canvas version until reload or transfer. Use in Studio appends to the current brief or edit, where Restore draft can undo it.

The Companion offers an optional conversation that follows the current project across screens in this tab. It retains the last eight exchanges, unfinished question and mode in memory only. Changing project, version or account clears continuity. A reopened conversation requires fresh selection to send a prior exchange or image. Use Clear conversation to forget it. Studio sync excludes Home notes and Companion conversations.

## Art Director

Open `#director` from Studio or All tools. An empty workspace shows the built-in Ivory Horse example. To use your own material, add references in Studio, or open an image as an artwork for editing. Switch between the current canvas, attached references and its preceding version. Select one source per quality. Review and edit the chosen directions, the creative brief, and the details to keep before returning to Studio. Restore draft undoes the handoff.

Local readings use 64 × 64 samples. They measure luminance, tonal changes, distribution across a grid and dominant colors. They cannot identify a material or infer personal meaning. A separate AI critique costs one analysis credit. It sends one resized image, optionally a second comparison image, the question and protected text. Possible interpretations are suggestions. Nothing is automatically added to the brief or learned as a permanent preference.

To protect part of a canvas, mark up to six rectangles by dragging or using percentages. Choose to edit outside the rectangles or only inside them. Try a local color adjustment for free, or review in Studio before a normal paid edit. The app restores protected pixels from the current decoded canvas, blending only on the editable side. Edits use a lossless PNG at the canvas dimensions. The full image still goes to the model on AI edits. If output proportions change, the result is scaled to cover and centered before restoration. Inspect joins and alignment using Compare. Text instructions alone cannot guarantee preservation. Reframing changes coordinates and starts a new crop without locks.

## Artist calibration

Open `#calibration` through Your standard in Studio, Art Director, Validation Lab or All tools. Choose two works or import up to two temporary files. The five-value composition study uses a center crop in the Studio format and optional preset color mapping. It cannot predict a generated subject, judge authorship, or simulate written instructions. Swatches and value differences describe the original samples.

Save a named recipe or apply a specific revision to this project. Blend the two starter directions with relative weights, override individual qualities, or bring a local reading into an editable field. These proportions are text guidance. Setting both inputs or the strength to zero silences the mix. Pause an applied recipe to remove it from future requests. Earlier work and prompts retain the choices used to make them.

Use Start a fresh review for a new vote. Amending a review counts the latest version of that vote once. A rejection alone carries no penalty. Only explicit marks contribute to the quality counts. Matching Validation Lab scores help identify what to check next, with protection below 4/5 first. Scores are subjective and comparisons may span different model settings. Custom studies never pool unrelated Lab scores.

Temporary comparison files remain in page memory. Only the typed recipe fields, choices, identifiers and revision metadata join normal Studio storage and linked sync. Pause or forget from Your standard. AI suggestions can use the active direction when preferences permit. Opening the comparison does not request AI, alter payment settings or train a model.

## Living Canvas

Enter the opt-in board at #canvas from Studio, Folio or All tools. Direct previews local color, side lighting, grain, contrast and framing on an example, reference or active artwork. The written brief goes to Studio for review. Local adjustments use a downsampled preview and a full-size PNG on commit. Text alone cannot generate the preview. Compare uses a centered crop for differently shaped versions. Marked pixels require the original frame. Select an older version to create a sibling. The protected area belongs to the selected version.

Mix lets each quality follow a reference reading, a saved recipe, a starter blend, or custom words. Apply a mix explicitly. Only the palette is simulated in the mixer. Review stores a weighted self-assessment, with separate approval checks. A saved cue can apply to this version, its project, or future work. The more specific cue wins. Personalization can be paused. Updating the Folio copy is a separate save.

Ateliers group private projects. Search titles, media, dates, and stored palette codes. Save combinations of filters, including recipe and approval. Selected contact sheets are local artwork-only JPEG derivatives with sequence numbers. They include anything visible in the pixels. No invitations or publication, paid draft integration or automatic training is enabled. Studio retains its existing generation flows and cost labels.
