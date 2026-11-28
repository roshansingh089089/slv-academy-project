# Demo booking modal fix

The approved reference dialog was being placed at the top-left because Tailwind's reset made its computed margin `0`. A modal `<dialog>` uses `position: fixed` and `inset: 0`; it needs automatic margins to centre inside that inset. Before the fix, Playwright measured `x: 0`, `y: 0`, and `margin: 0` in both Chromium and WebKit at 1024px.

The scoped `dialog:modal` rule restores `margin: auto`, limits width to 520px with 16px minimum side margins, constrains height to the dynamic viewport including safe-area insets, and scrolls the dialog's contents when necessary. It removes only the dialog container outline; keyboard focus indicators on buttons and form controls remain visible. The existing backdrop blur, colors, and form behavior are unchanged.

While the modal is open, the page root and body have scrolling locked. Closing by Escape or the close button restores their previous overflow styles. Keyboard Tab and Shift+Tab cycle through controls inside the dialog. On close, focus returns explicitly to the button that opened it, including in WebKit.

## Browser verification

Playwright tested Chromium and WebKit at 320, 390, 768, 1024, and 1440px: **10/10 focused tests passed**. Tests assert horizontal and vertical centering, width and side margins, internal overflow, background scroll lock, focus trapping and restoration, Escape, close button, reopen, and form submission. At 320 and 390px, the viewport was reduced to 360px tall to approximate a mobile keyboard; the close and submit buttons remained reachable. The complete regression suite passed **29 tests**, with one intentional WebKit skip for Chromium-only network emulation. Typecheck and production build passed.

| Width | Chromium screenshot | WebKit screenshot |
| --- | --- | --- |
| 320px | [Open modal](artifacts/modal/chromium-320.png) | [Open modal](artifacts/modal/webkit-320.png) |
| 390px | [Open modal](artifacts/modal/chromium-390.png) | [Open modal](artifacts/modal/webkit-390.png) |
| 768px | [Open modal](artifacts/modal/chromium-768.png) | [Open modal](artifacts/modal/webkit-768.png) |
| 1024px | [Open modal](artifacts/modal/chromium-1024.png) | [Open modal](artifacts/modal/webkit-1024.png) |
| 1440px | [Open modal](artifacts/modal/chromium-1440.png) | [Open modal](artifacts/modal/webkit-1440.png) |

A reduced browser viewport approximates a mobile keyboard; headless browsers do not display a physical software keyboard. Confirm on a real iPhone and Android phone before release.
