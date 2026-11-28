# Responsive UI/UX verification report

Tested 28 November 2026 against the production Next.js build with Playwright Chromium and WebKit. The approved reference HTML was not changed. The existing layout, colors, content, artwork, and interactions remain intact.

## Viewport screenshots

| Width | Chromium | WebKit | Result |
| --- | --- | --- | --- |
| 320px | [Full page](artifacts/responsive/chromium-320.png) · [Modal](artifacts/responsive/chromium-320-modal.png) | [Full page](artifacts/responsive/webkit-320.png) · [Modal](artifacts/responsive/webkit-320-modal.png) | Pass |
| 375px | [Full page](artifacts/responsive/chromium-375.png) · [Modal](artifacts/responsive/chromium-375-modal.png) | [Full page](artifacts/responsive/webkit-375.png) · [Modal](artifacts/responsive/webkit-375-modal.png) | Pass |
| 390px | [Full page](artifacts/responsive/chromium-390.png) · [Modal](artifacts/responsive/chromium-390-modal.png) | [Full page](artifacts/responsive/webkit-390.png) · [Modal](artifacts/responsive/webkit-390-modal.png) | Pass |
| 430px | [Full page](artifacts/responsive/chromium-430.png) · [Modal](artifacts/responsive/chromium-430-modal.png) | [Full page](artifacts/responsive/webkit-430.png) · [Modal](artifacts/responsive/webkit-430-modal.png) | Pass |
| 768px | [Full page](artifacts/responsive/chromium-768.png) · [Modal](artifacts/responsive/chromium-768-modal.png) | [Full page](artifacts/responsive/webkit-768.png) · [Modal](artifacts/responsive/webkit-768-modal.png) | Pass |
| 1024px | [Full page](artifacts/responsive/chromium-1024.png) | [Full page](artifacts/responsive/webkit-1024.png) | Pass |
| 1440px | [Full page](artifacts/responsive/chromium-1440.png) | [Full page](artifacts/responsive/webkit-1440.png) | Pass |
| 1920px | [Full page](artifacts/responsive/chromium-1920.png) | [Full page](artifacts/responsive/webkit-1920.png) | Pass |

## Automated checks

`npm run test:responsive` runs the tests in `tests/responsive.spec.ts` and `tests/performance.spec.ts` against the production server. The viewport tests verify section presence, illustration loading, horizontal overflow, hero bounds, mobile navigation, visible button hit areas, class selection with keyboard arrows, booking defaults and preview completion, modal fit, FAQ disclosure, and contact destinations. The modal test reduces the mobile viewport to 420px tall and confirms that the phone field can be focused and remains visible. A separate interaction test clicks WhatsApp, checks its redirect, closes the dialog with Escape, and opens an FAQ with Enter.

Final result after the modal fix: **29 passed, 1 intentionally skipped**. The skipped case is WebKit's Chromium-specific CDP network emulation; all 16 viewport tests passed in both engines. `npm run typecheck` and `npm run build` also pass.

At 390px in Chromium, CDP emulation at 1.6 Mbps download, 750 Kbps upload, and 150ms latency measured **543ms DOMContentLoaded**, **1,153ms load**, and **150,668 bytes** of resource transfer across eight resource requests. See [raw metrics](artifacts/responsive/performance-390-chromium.json). This is a local synthetic measurement, not a field result.

## Issues resolved

- Enlarged the hamburger control from a 22px hit area to at least 44×44px.
- Removed the crowded top demo button on narrow phones; the fixed bottom demo action remains available.
- Switched the 768px tablet header to the hamburger layout to prevent cramped navigation and brand clipping.
- Increased class tabs, programme enquiry controls, FAQ summaries, dialog close control, and form inputs to touch-friendly dimensions.
- Added `viewport-fit=cover` and safe-area padding for the fixed contact bar and mobile dialog.
- Constrained modal height to the dynamic viewport and used 16px mobile form input text to avoid browser zoom.
- Disabled the Next.js development indicator so local screenshots do not obscure the design.

## Remaining limits

Headless browser tests cannot show an actual iPhone software keyboard or verify physical notch insets. The 420px viewport test approximates keyboard height; confirm on an iPhone and an Android device before public release. The external phone handler is verified by its `tel:` destination rather than placing a call. The demo form remains intentionally preview-only with no backend integration.

## Modal fix follow-up

See [MODAL_FIX_REPORT.md](MODAL_FIX_REPORT.md) for the centering root cause, focused tests, and ten additional modal screenshots.
