# Experience and design system

## Creative interaction contract
- The artwork is the primary object, not numerical dashboards. Retain the Home / Studio / Today / Atlas / Folio destinations, existing direct links and creative continuity.
- Show one meaningful next action with a personalized, editable suggestion. Alternatives appear when requested. Use progressive disclosure, Quiet Workspace, contextual tools and a reversible preview → review → apply sequence.
- Give visual content room: editorial composition, intentional typography, negative space and tactile material details. Avoid crowded cards, irrelevant badges, boilerplate text, generic AI gradients and decorative numbering.
- Support artist exploration and dignity: no diagnosis from imagery, no punitive streak or forced behavior; private reflection, cost and consent decisions remain explicit.
- Components inherit existing type, spacing, color, motion and focus styles. Inspect actual CSS tokens before creating new ones; exact color values live in the current implementation, not this conceptual guide.

## References and originality
Research current interaction patterns for visual discovery, clustering, iterative studios, contextual insights and editorial structure. Keep owner-specific aesthetic reference lists in the private layer. Compare the functions, not reproduce the screens. Use Refero and A1 Gallery to discover additional current references. Figma is optional for reversible prototypes, complex interaction maps and component variants. Do not copy assets or proprietary layout indistinguishably.

## UX review matrix
At narrow mobile/desktop: art visible, no overflow or clipped protected controls, reachability and consistent hierarchy. Try keyboard navigation, focus restoration, screen-reader labels, selected state, touch controls, reduced motion and zoom. Test actual user flow, offline/loading/error/retry/cancel, account switch, empty Folio, deep links and long text. Include a keyboard and non-drag alternative for manipulating artistic controls; test focus not hidden beneath mobile navigation.

Use Playwright snapshots for visual regression only in stable environments; do manual review. Target WCAG 2.2 AA with both manual and automated checks; do not claim conformance from a scanner alone.
- https://playwright.dev/docs/accessibility-testing
- https://playwright.dev/docs/test-snapshots
- https://www.w3.org/WAI/standards-guidelines/wcag/
