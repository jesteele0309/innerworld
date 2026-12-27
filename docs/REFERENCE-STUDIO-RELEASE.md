# Reference Studio release

Target: the Vercel project serving `innerworlds-web` in this repository, not the standalone Pages walkthrough or the Railway project. The branch keeps the existing Vercel root. Open Reference Studio from the Studio composer; direct route: `/atelier.html`. Its local Folio is separate from the main Studio workspace.

## Release checks

- Run `npm test` and `npm run check`. Run `node tests/atelier-browser.mjs` with Playwright Chromium installed, or set `CHROMIUM_PATH` to a working Chromium.
- No-spend mode is the default and made no inference calls. The app uses Vercel AI Gateway OIDC (no separate OpenAI key). Only a protected Vercel Preview can be enabled; after explicit spending approval and verified budget, use preview-only `INNERWORLD_ATELIER_LIVE=1` and a private high-entropy `INNERWORLD_ATELIER_TOKEN`. Do not set either for a no-spend preview. A pilot code is not a production account system, and per-instance rate limiting is not a hard budget cap.
- Open the preview on a phone-size viewport. Supply the seven user-authorized reference files privately, label a texture-only reference, verify that the model reads composition/palette/light/surface/mark-making, revise that reading, produce one original image, then make and compare an abstract crop. Check that a separate AI edit uses the selected parent; text instructions cannot guarantee pixel-locked edits. Save, reload, and confirm all versions and references survive. Inspect full image and thumbnail against the actual references. Do not use fixtures to claim provider quality.
- Check the deployment ID and commit against the preview. Do not promote until the real-provider and visual gates pass. Do not enable anonymous or metered production image generation without production auth and budget controls.
- Reframe uses the selected image; no provider call. Folio and reusable taste are stored in the browser, not synced. Private reflection is not included in provider requests. Midjourney is a manual copy/import path, not a renderer integration. Detailed Midjourney archives and provider-based outside-selection compositing are outside this first release.
