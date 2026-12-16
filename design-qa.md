# Yespiz welcome screen

final result: passed

## Visual reference and captures

- Source image `%TEMP%/codex-clipboard-d05c98a1-7e15-4e5f-8d2f-336d4ccf3f43.png`, 852 × 1846 px. Compared at 390 × 845 CSS px with the same aspect ratio and no device frame.
- Implementation at [the welcome route](http://localhost:7031/auth/), English, dark theme, after entrance. The in-app browser captured 390 × 845 px at 1×. The paired browser captures appear in this session as `greenSourceFrame` and `greenResultFrame`. The browser returned the images in memory without a filesystem path.
- Full view comparison placed both captures together. The crust ends at y≈277, the heading centers at y≈480, and the 344 × 56 buttons start at y≈661 and y≈729. The logo uses the original Yespiz asset. Minor differences in font metrics and the moving wisps remain.
- Focused comparison of the 390 × 165 region starting at y=168 showed changing vapor along both sides of the stationary crust. Also checked the welcome layout at 320 × 568 and 352 × 901. The top crop changes with height to keep the circular crust proportional.

## Checks

The first pass exposed a smaller primary label due to the global 15px button rule. The welcome-only style now matches the two action labels, verified at 17.55px in the 390px view. Sign in opened the email and password options. Continue as guest reached Home in a separate tab. No console errors or warnings appeared in the welcome check. Type checking, targeted lint and the production build passed. No outstanding P0–P2 differences.

---

# Invite Friends visual QA

final result: passed

## Capture conditions

The supplied reference was `%TEMP%/codex-clipboard-3afe6687-df44-445d-9603-6084d67701a1.png` (785 × 2004 physical pixels, original device scale unknown). For comparison it was scaled proportionally to 352 × 899 and aligned to the top of the viewport.

The implementation was captured on `/profile/invite/` in English with dark mode active, the sheet closed and the page at its initial scroll position. The primary browser capture used 352 × 901 CSS pixels at 1×. Local evidence is in `%TEMP%/yespiz-graphic-preview-pJRF7F/`.

| Evidence | Check |
| --- | --- |
| invite.png and compare.png | Full implementation and side-by-side reference comparison |
| focus.png | Enlarged comparison of rows 194–745 covering the QR, copy control and both actions |
| small.png and wide.png | 320 × 640 and 480 × 901 layouts |
| phone.png and light.png | Phone sheet and light theme |

## Fixes and recheck

| Priority | Earlier capture under %TEMP% | Observation and resolution |
| --- | --- | --- |
| P0 | yespiz-graphic-preview-jNSPNA/invite.png and yespiz-graphic-preview-JuYjko/invite.png | The QR canvas forced a 720px display size and displaced the actions. Grid constraints alone were insufficient. Removing the renderer's inline display dimensions allowed responsive sizing while preserving the sharp internal bitmap. |
| P2 | yespiz-graphic-preview-5D2Zhf/invite.png and small.png | The secondary label was lime and the short viewport needed 667px. Applied the surface foreground token, adjusted badge size and tightened gaps for heights up to 680px. |

## Final inspection

- [x] Header, breadcrumb, centered heading and supporting text follow the reference hierarchy. Poppins renders the heading at 40.8px at the primary width.
- [x] The warm white QR panel measures about 239px square at y=248, within 2px of the scaled reference. Lime artwork remains outside the modules. The illustrated details vary slightly and the badge uses the app's outlined pizza glyph.
- [x] The invitation code and actions align centrally. The primary button starts at y=615 with 16px side margins. Both controls use the app's 56px height and 15px, weight 800 labels, slightly smaller than the reference lettering.
- [x] The QR decoded to `YESPIZ-DEMO` at all three widths using screenshot decoding. The code is a demo value. No registration backend or physical camera was tested.
- [x] Checked copying, a simulated Web Share call, the phone sheet and the SMS draft URI. No invitation was sent.
- [x] Verified the final invitation page in the in-app browser. No outstanding P0, P1 or P2 visual issues on this page.

## Related checks

The card and notification details opened in the shared sheet. Card testing used dummy data. The password screen capture at `%TEMP%/yespiz-graphic-preview-lVFupo/key.png` shows the 3D key and both hints. Computed values for each hint were 12px and #747474. The requested gray has low contrast on the dark surface.

## Special offers and menu search · 2026-12-14

### Visual comparison

Compared the supplied `C:/Users/PCMOD0~1/AppData/Local/Temp/codex-clipboard-a5a92716-8d1b-49b5-ab2b-044551ef8e27.png` with [Special offers](http://localhost:7031/profile/offers/) at the top of the list in English and dark mode, with entry motion finished. The 866 × 1818 source at 2× was normalized to 433 × 909. The test viewport was 448 × 909 CSS pixels including a 15 px scrollbar. The implementation capture used the remaining 433 × 909 at 1×. The paired browser captures were held in memory as `offSourceFrame`, `offFirstFrame` and `offFinalFrame`.

The full comparison shows the profile heading, breadcrumb, outlined voucher, three colored banners, their text and the price arrows in the reference order. The new WebP photos differ in topping placement, cheese pull and crust texture. The live catalog also includes Double Pepperoni below those three cards.

| Focus | Initial finding | Final check |
| --- | --- | --- |
| Header and voucher | P2 · The heading was narrow and the voucher started near y=86 instead of 83. | Increased the heading and breadcrumb sizes, adjusted the gap and verified the voucher starts at y=83.2. The link reads “Save up to €10 Checkout voucher”. |
| Card crops and type | P2 · The American ingredients nearly touched the crust. The Classic title had little clearance. | Adjusted crops and tracking. Both labels sit on clear backgrounds at 433 and 352 px. Card tops measured 187.1, 428.1 and 656.6 against roughly 187.5, 429 and 658 in the reference. |
| Filter sheet | P1 · Changing tabs could dismiss the sheet when its height shrank during a tap. | Both panels now occupy two rows. Tested switching, applying and dismissing from the menu and search at 352 × 800 and 429 × 901. |

### Interaction checks

- The voucher and American pizza each opened the corresponding detail page. The voucher showed its QR code and copy action.
- Searching for W showed four suggested pizzas. Applying Dessert and Distance kept the query, displayed both removable chips and narrowed suggestions to three pizzas. Reset followed by Close left the applied filters intact. View all pizzas returned to the menu.
- No open P0, P1 or P2 findings in the checked states.

final result: passed
