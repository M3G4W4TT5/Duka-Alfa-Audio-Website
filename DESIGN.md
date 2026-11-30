# Website design

This file defines the current design for Duka Alfa Audio. Update the relevant sections as revisions are agreed; keep one current specification instead of accumulating dated approval notes. Repository workflow belongs in [AGENTS.md](AGENTS.md), and environment status belongs in [README.md](README.md).

## Visual direction

Use a black background, white text, spacious layouts and large supplied photographs. Keep accents restrained. Content action links use white text with line-height 2, a 2px underline and no box outline. Across the site, hover underlines draw from left to right in 300ms, then retract toward the right in 350ms. Keyboard focus uses the same treatment. The contact form’s Send Message button has a transparent background and a white outline. Hover reverses its foreground and background colours. Preserve supplied logo geometry, aspect ratios and lettering, including the Memory(One) footer credit.

Use shared tokens in `src/styles/tokens.css` for colours, spacing, typography and motion. Use existing responsive sizes and spacing unless a revision changes them. Photo crops respect individual focal points; reserve image dimensions to avoid layout shifts.

## Typography

Use locally hosted fonts from `public/fonts/`. FK Grotesk Neue is the site’s default typeface. Keep text as HTML.

| Text role | Font | CSS weight |
| --- | --- | --- |
| H1 | FK Grotesk Neue Black | 900 |
| H2 | FK Grotesk Neue Bold | 700 |
| About Us timeline years | FK Grotesk Bold | 700 |
| H3 | FK Grotesk Neue Medium | 500 |
| About Us story titles | FK Grotesk Neue Medium, condensed uppercase with open tracking | 500 |
| Body text and paragraphs | FK Grotesk Neue Regular | 400 |
| About Us story paragraphs | FK Grotesk Neue Light | 300 |
| Button text, including links styled as buttons | FK Grotesk Neue Light | 300 |
| `p.prose.muted` | FK Grotesk Neue Light | 300 |
| `p.eyebrow.muted` | FK Grotesk Neue Thin | 100 |
| Footer legal links, including Privacy Notice and Legal Information | FK Grotesk Neue Thin | 100 |

Ordinary links inherit the font and weight of their surrounding text. Do not apply Thin to links globally. The two paragraph selectors above are exceptions to the default paragraph weight.

## Icons

Use [Lucide React](https://lucide.dev/guide/react) (`lucide-react`) for interface icons. Add icons sparingly when they clarify an action:

| Purpose | Component |
| --- | --- |
| Selected links | `ArrowUpRight` |
| Email addresses where an icon is useful | `Mail` |
| Header contact link and phone numbers where an icon is useful | `Phone` |
| Previous/next and equipment disclosures | `ChevronLeft`, `ChevronRight` |
| Menu toggle | Two animated horizontal strokes |
| Homepage scroll cue | `ChevronDown` |

Use consistent outline strokes and inherit text colour through `currentColor`, including hover states. The standard size is 20 CSS pixels; adjust only where the control needs it. Do not add an icon to every link or contact detail. Brand logos, wordmarks and the favicon remain identity assets. The explicitly requested footer WhatsApp, Facebook and Instagram marks use Simple Icons brand SVGs; Lucide remains the source for interface icons. Carousel dots remain state indicators.

Use named imports. Render icons statically in Astro presentation components; use the same library inside interactive React components. Hide decorative icons from assistive technology. Give icon-only buttons and links an accessible name on the control.

## Shared components

### Header and navigation

Use a two-stroke menu button on the left and a phone link to the landing contact section on the right. Place a white WhatsApp mark below the phone link, using the same icon and destination as the footer. On hover or keyboard focus, move the phone up and unfold WhatsApp down by the same distance, keeping their midpoint on the original phone centre. Keep both links available on touchscreens. Centre the compact Duka lockup between the controls and match the visible height of the mark to the full lettering and tagline. At navbar size, use density-specific renders from the master vector. Keep all five bands distinct and strengthen the fine lettering for small displays. Hold the full lockup for 900ms on arrival, then move the mark to the centre as the lettering slides under its right edge. Keep the artwork and clipping window at fixed dimensions throughout the fold and animate their positions with transforms. Finish the fold within two seconds. Hover or keyboard focus unfolds the logo. Opening the menu holds it open until the menu closes. On button hover, retract each stroke to the right and redraw it from the left, starting with the top stroke. An open menu uses a close glyph.

Use a flat list in the overlay. About opens the history page. Services, Work, Equipment, Partners and Contact open sections of the landing page. Reveal each label down through its mask in reading order. Start the note 300ms into the last link’s entrance, as the list becomes readable, using the history title's upward reveal for the eyebrow and the history paragraph's line fade for the body. Close the menu by wiping the links up through their masks in reverse order, then fading out the overlay. When following a menu link, close onto a blurred backdrop, position the destination under cover and quickly clear the blur. Direct landing-page visits briefly show the Duka mark over the blurred hero while the first photograph, fonts and navigation artwork prepare. Pulse its five bands outwards, then move the mark onto the navbar before the lettering folds. Reveal the hero copy and scroll cue once the mark docks and the blur has cleared. Deep links open directly.

Show the Chladni sand pattern behind the whole open menu, including the transparent header bar. Compose the desktop pattern to the right of the links and use a dedicated portrait crop for narrow screens. Prepare the first frame while the menu is closed and pause the simulation after preparation. Reveal the menu with the live pattern or a matching still. When the live pattern is ready, draw the same crop behind the still before fading it out. Use solid black for reduced motion and when neither artwork presentation is available. Keep the links and header legible as menu content scrolls. Mouse and pen movement can light the live pattern.

Keep the header visible through the homepage hero. At the top of the hero the header stays transparent as the menu opens. The black backing returns when the menu opens after scrolling away from the top or when the page scrolls past 60px. Beyond the hero, downward scrolling hides the entire header and upward scrolling reveals it. On supporting pages, use the same directional scroll behaviour. Visible keyboard focus keeps the header controls accessible.

### Footer

On the landing page, place the contact section and the footer credits together below a single divider. Centre the contact content in the space above the credits. Keep the footer anchored beneath the opaque landing content so scrolling uncovers it. Accommodate short viewports, keyboard navigation and reduced motion. The credit row contains the full Duka logo on the left, WhatsApp, Facebook and Instagram links in the centre and the Memory(One) credit on the right. Each social link is 50px with a 30px brand mark, an upward colour fill and a matching tooltip on hover or keyboard focus. Use WhatsApp green, Facebook blue and the supplied Instagram gradient. Centre the legal links beneath the row and stack the groups on narrow screens.

### Clickable cards

Service cards are whole-card links to their detail pages. Retain the subtle image zoom and keyboard outline. Offset the white 2.5px edge 5px outside the card, with a 0.6-second diagonal gradient reveal on hover or visible keyboard focus.

## Page patterns

### Homepage

Order the landing page as hero, About us, four primary service cards, Work, equipment, partners and the combined contact/footer. Use About us and READ MORE for the company introduction linking to the history. Omit the service subtitle. Installations links onward to Bespoke Home Audio. Apply history-style masked titles, line fades and image reveals as content enters view. Use the site's background colour or transparency behind photos and logos before and during their reveal. Within Equipment, animate only the section title on scroll. Footer text and controls stay static during the scroll reveal. Behind them, use the navigation menu's pointer-lit Chladni simulation and a dark overlay for legibility. Pause it when covered or offscreen and use a solid dark background for reduced motion.

### Hero

Use a full-screen image carousel with a stationary central heading and message. Advance every three seconds by default, with optional per-slide timing. Omit previous/next controls, playback controls and the image counter. Preserve keyboard-focus and document-visibility pauses and honour reduced motion. Use a centred SCROLL cue with an animated Lucide down icon; it fades out after the first downward scroll and stays hidden until a new page load. Use only selected hero photographs; video behaviour requires a separate agreed specification.

### Work

Pair the experiment’s project index with its interactive map on the shared site background. Align both edges with the other sections and use the site's shared section-heading typography and spacing for the Work title. Keep the desktop index compact. Show the Work title without a project count. Centre the pinned section vertically while page scrolling advances through the visible projects, then release it at the end of the list. Leaving the pinned section starts a one-second grace period, then clears the selection and eases the map back to its overview over 850 ms. Scrolling back cancels the wait or stops the return at the current camera position. Before the first pin opens, scrolling follows each project with a short regional pan. A pin already near the centre takes the highlight while the camera stays still. Holding a row for 500ms starts its detail zoom. While pin details are open, wheel input over the map holds the current view. Dragging pans the map and closes the details. Scrolling over the index continues browsing. Group recurring event editions in one row with their documented year range and link to each edition in its article. The opening view places Prishtina above and right of centre and includes the Adriatic coastal projects. Selecting a project reveals its location and opens its photo article through Read more. On phones the Work heading toggles the project index.

Expand the Workmap reader from the map frame to the combined width of the work list and map. Keep the red close X in the panel’s top-right corner. On wider screens, place the title, tags and black photo gallery in the left column. Align the medium-weight, body-sized description with the top of the gallery in the right column. Follow it with a short Services paragraph and a scannable Equipment list under small monospace headings. Keep both specific to the selected edition. On narrow screens, stack these details below the thumbnails. Click or tap the left half of the main photo to go back and the right half to advance. The left and right arrow keys also browse throughout the reader.

Story detail pages omit the Project Stories eyebrow. Use a shared case-article template for context, confirmed contribution, gallery, relevant facts and enquiry. Omit unsupported or absent content rather than filling it with invented details.

### Equipment and partners

Use the same vertical gap from Equipment to Our Partners as from Work to Equipment. Centre the Partners heading and logos vertically at the point where the footer begins to reveal. On viewports shorter than the content, keep the full section in the normal scroll flow.

Highlight TT+ Audio. Order expandable equipment groups as Sound → Rigging → Stage → Lights → LED Screens. Start every group collapsed. Use a one-second in-out quintic height transition in both directions, revealing or clipping the cards at the moving panel edge. On hover or keyboard focus, sweep white across the heading from left to right in either state, revealing black text as it passes. Reverse the sweep when hover or focus ends. Apply the disclosure and highlight immediately for reduced motion. Use the same compact cards in every group, with a prepared equipment thumbnail or a muted image placeholder and a short label. Summarize the equipment types in each group and show quantities where they are confirmed and useful.

When switching categories, finish closing the previous group before opening the selected group. Scroll the new group's summary to the top inset as it opens. Align it immediately for reduced motion. Center the TT+ Audio logo and supporting line beneath the equipment list. Partner tiles use the equipment white sweep, with black lettering behind its edge and the WORK PRO symbol in blue. Selecting a tile expands its surface and logo into a centered partnership dialog. The close button, backdrop and Escape return it to the same tile. Reduced motion opens and closes it immediately.

### Supporting pages

Keep individual service and story pages, the company history, Privacy Notice and Legal Information. Previously published section and partner URLs redirect to the relevant landing section. Service detail pages start with the service title.

On desktop, align the contact heading with the top of the Name and Email input borders. On mobile, stack the introduction and form. Convey the enquiry form's unavailable state with disabled controls.

The 404 page uses the FK site typography, the eyebrow “OOPS! WRONG TURN”, a link home and large nested 404 numerals moving outwards behind the text. Keep the navbar and 404 scene alone on this page. Scrolling drives the zoom in either direction while the message stays in view. Use a static, single viewport for reduced motion.

The About Us page opens directly on the 2008–2026 company history. Lay it out as a continuous horizontal sequence on landscape screens from 64rem wide. Use a vertical reading order on narrow and portrait screens. On desktop, set each year above its story and alternate text columns with inset and full-bleed photographs. Reduce the year size on shorter landscape screens. On mobile, introduce the story before the year. Set the years and titles in white and the lightweight body copy in soft grey on black. Use existing event photography for the review.

The About header uses the shared phone icon linking to Contact. Overlay a minimal Return to home link on the final photograph of the current timeline. Place the original sign-off beneath the founder’s note and begin its 1.44-second handwriting reveal 120ms before the final line finishes fading. Omit the footer and inline contact links on this page.

Stagger the year digits and headline lines upwards through masks. Fade in the body copy line by line. Reveal inset photographs from the lower edge or corner and let the image travel slightly inside its frame on the reading axis. Keep the timeline in a single expanded view. Reduced motion shows the complete text and images immediately.

Use the shared layout on supporting pages. Keep enquiry actions clear. Forms expose their actual availability and validation state.

## Responsive behaviour and accessibility

Use one responsive layout across narrow, intermediate and wide screens. Check reflow at 320 CSS pixels and enlarged text. Keep readable line lengths and sufficient contrast. Optional sections disappear with their headings and spacing when content is absent.

Support keyboard navigation, visible focus, labelled controls, logical heading order and touch interaction. Navigation restores focus and prevents interaction with obscured content while open.

Use ordinary scrolling and short fades. Honour reduced motion. Keep the landing loader tied to asset readiness, with a bounded fallback. Avoid autoplay sound, heavy parallax, pinned zoom sequences and motion-dependent access to content.
