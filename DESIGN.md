# Website design

This file defines the current design for Duka Alfa Audio. Update the relevant sections as revisions are agreed; keep one current specification instead of accumulating dated approval notes. Repository workflow belongs in [AGENTS.md](AGENTS.md), and environment status belongs in [README.md](README.md).

## Visual direction

Use a black background (`#080808`), white text, spacious layouts and large supplied photographs. Keep accents restrained. Content action links use white text with line-height 2, a 2px underline and no box outline. Across the site, hover underlines draw from left to right in 300ms, then retract toward the right in 350ms. Keyboard focus uses the same treatment. The contact form’s Send Message button has a transparent background and a white outline. Hover reverses its foreground and background colours. Preserve supplied logo geometry, aspect ratios and lettering, including the Memory(One) footer credit.

Use shared tokens in `src/styles/tokens.css` for colours, spacing, typography and motion. Use existing responsive sizes and spacing unless a revision changes them. Photo crops respect individual focal points; reserve image dimensions to avoid layout shifts.

## Typography

Use locally hosted fonts from `public/fonts/`. FK Grotesk Neue is the site’s default typeface. Keep text as HTML.

| Text role | Font | CSS weight |
| --- | --- | --- |
| H1 | FK Grotesk Neue Black | 900 |
| H2 | FK Grotesk Neue Bold | 700 |
| About Us timeline years | Local FK Screamer or Impact, with FK Grotesk Neue Black as fallback | 900 |
| H3 | FK Grotesk Neue Medium | 500 |
| About Us story titles | Same display face as the years, uppercase at its natural width | 900 |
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
| Featured projects | `ArrowLeft`, `ArrowRight` |
| Work map | `Globe2`, `Minus`, `Plus`, `ArrowRight`, `List`, `Map` |

Use consistent outline strokes and inherit text colour through `currentColor`, including hover states. The standard size is 20 CSS pixels; adjust only where the control needs it. Do not add an icon to every link or contact detail. Brand logos, wordmarks and the favicon remain identity assets. The explicitly requested footer WhatsApp, Facebook and Instagram marks use Simple Icons brand SVGs; Lucide remains the source for interface icons. Carousel dots remain state indicators.

Use named imports. Render icons statically in Astro presentation components; use the same library inside interactive React components. Hide decorative icons from assistive technology. Give icon-only buttons and links an accessible name on the control.

## Shared components

### Header and navigation

Use a two-stroke menu button on the left and a phone link to the landing contact section on the right. Place a white WhatsApp mark below the phone link, using the same icon and destination as the footer. On hover or keyboard focus, move the phone up and unfold WhatsApp down by the same distance, keeping their midpoint on the original phone centre. Keep both links available on touchscreens. Centre the compact Duka lockup between the controls and match the visible height of the mark to the full lettering and tagline. On the homepage use the Duka mark SVG for the particle handoff. Use density-specific renders from the master vector for the lettering and for the mark on interior pages. Keep all five bands distinct and strengthen the fine lettering for small displays. On arrivals without the particle intro, hold the full lockup for 900ms, then move the mark to the centre as the lettering slides under its right edge. Keep the artwork and clipping window at fixed dimensions throughout the fold and animate their positions with transforms. Finish the fold within two seconds. Hover or keyboard focus unfolds the logo. On button hover, retract each stroke to the right and redraw it from the left, starting with the top stroke. An open menu uses a close glyph.

On menu open, dissolve the navbar D in place. Over one second, move each grain directly from its place in the mark to its moving position on the live Chladni plate. Light the grains and cast their shadows from the start of the flight. Keep the DUKA ALFA AUDIO lettering and tagline centred in the header. Only closing assembles a larger D in the middle of the dropdown, then lifts it back to the navbar over 820ms. Reverse in place on a second toggle. If the homepage intro is still running, conceal its large mark while the menu is open and resume it on dismissal. Reduced motion swaps the mark and lettering immediately.

Drop the menu over the top 52% of the viewport, leaving the page visible beneath it. Use smaller labels in two columns and allow scrolling within the menu in short windows. About opens the history page. Services, Work, Equipment and Contact open sections of the landing page. Reveal labels in reading order and reverse the stagger on close. Keep the note on larger screens. Escape, the toggle and a click on the visible page close the menu. Following a menu link covers the destination briefly while the page moves into place.

Show the Chladni sand pattern behind the whole open menu, including the transparent header bar. Compose the desktop pattern to the right of the links and use a dedicated portrait crop for narrow screens. Prepare the first frame while the menu is closed. If the player is still starting on the first click, let the panel open while the mark waits briefly for the live grains. Keep mouse and pen lighting responsive throughout opening and closing. Use a matching still when the live plate is unavailable. Use solid black for reduced motion and when neither artwork presentation is available. Keep the links and header legible as menu content scrolls.

Keep the header visible through the homepage hero. At the top of the hero the header stays transparent as the menu opens. The black backing returns when the menu opens after scrolling away from the top or when the page scrolls past 60px. Beyond the hero, downward scrolling hides the entire header and upward scrolling reveals it. On supporting pages, use the same directional scroll behaviour. Visible keyboard focus keeps the header controls accessible.

### Footer

On the landing page, place the contact section and the footer credits together below a single divider. Centre the contact content in the space above the credits. Keep the footer in normal document flow after Equipment. Anchor the Contact links directly to the form section. Keep a still of the plate beneath the live canvas so warm-up and resizing cannot expose an empty gradient. Accommodate short viewports, keyboard navigation and reduced motion. The credit row contains the full Duka logo on the left, WhatsApp, Facebook and Instagram links in the centre and the Memory(One) credit on the right. Each social link is 50px with a 30px brand mark, an upward colour fill and a matching tooltip on hover or keyboard focus. Use WhatsApp green, Facebook blue and the supplied Instagram gradient. Centre the legal links beneath the row and stack the groups on narrow screens.

### Clickable cards

Use the whole service card as a button. Keep the full image width, the 24px text inset and the slight photo zoom. On hover or keyboard focus, sweep white from top to bottom behind the image and copy over 800ms. Reverse the sweep on exit. Keep the 420ms horizontal sweep for Equipment. Invert the text along the moving edge. Reserve the outline for keyboard focus.

Open and close the service dialog over 520ms. Move the photograph and white surface from their tile positions, then reveal the heading, summary and Discuss your project link. Place the photo on the left on wide screens and above the copy on phones. Include Bespoke Home Audio within Installations. Escape, the backdrop and the close button return focus to the same tile. Discuss your project closes the dialog and moves to Contact. Skip the transition for reduced motion.

## Page patterns

### Homepage

Order the landing page as particle intro and hero, About us, Featured projects, Services, Work, Equipment and the combined contact/footer. Order the service tiles as Sales & Distribution, Installations, Rental and Event Production. Use About us and READ MORE for the company introduction linking to the history. Omit the service subtitle. Apply masked titles, line fades and image reveals as content enters view. Within Equipment, animate only the section title on scroll. Footer text and controls stay static during the scroll reveal. Behind them, use the navigation menu's pointer-lit Chladni simulation and a dark overlay for legibility. Pause it when covered or offscreen and use a solid dark background for reduced motion.

When the About link enters view, let it fade in, draw its usual hover underline, hold it for one second and retract it. Keep the underline visible while the link has pointer hover or keyboard focus. Skip the automatic cue for reduced motion.

Show up to six featured projects in an untimed carousel. Fit three cards on desktop, two on tablets and one on phones. Keep the uppercase location at the top left and the headline low on the left. On hover or keyboard focus, wipe Read more and its arrow into the bottom right over 350ms. Reverse the wipe on exit. Ease the photo zoom in and out over 650ms, independently of the entrance reveal. On touch, show the cue on press.

Open a featured project's article over its card when the visitor clicks or taps anywhere on the image, including Read more. Keep drags, swipes and arrow controls for changing slides. Keep the selected slide and scroll position when the visitor closes the article by clicking outside it, using the X, pressing Escape or going Back, including after browsing photos or editions. Return focus to the card's Read more link. Opening a standalone case URL still starts the reader in Work.

### Hero

Open a direct homepage visit with grains flying in from all four edges. Light the grains and cast their shadows from the first frame. Let the pointer move the light throughout the arrival and hold. Assemble the D in about 0.75s as the headline and message appear. Follow the navbar SVG contours so all five waves have smooth, continuous edges. Keep the navbar logo hidden and leave the menu and contact controls available. Hold the assembled D for at least 550ms, then let those grains spread over the full viewport behind the text.

Show 10% more of the intro pattern along each axis. Fit the assembled D above the centred text, reducing its height on short screens. Start with the scalloped diamond at 2,315 Hz. Tune the frequency continuously from 1,120 Hz at the bottom to 3,510 Hz at the top. Make horizontal and vertical movement most responsive around the middle and slightly left of centre. Pause the settled plate when idle.

A downward scroll, upward swipe, keyboard advance, click or tap on the intro or its SCROLL cue starts the full transition. Ignore repeated input during the return. Draw each grain back to its own position in the D, even if the opening burst is still in progress. Once formed, move and shrink the mark to the measured navbar position over 640ms as the photo fades in. Dissolve the particles into the matching white SVG over 200ms. Keep the document at the top until the handoff is complete. Early input finishes the assembly and takes the intact mark straight to the navbar. Escape skips the sequence. Deep links, history returns and reduced motion bypass it.

Grade the intro, menu and footer particles from purple at the top through magenta to Duka red at the bottom. Retain the moving lights and shadows beneath the gradient. If WebGL is unavailable, crossfade between the captured D and a full-screen still of the same pattern.

Tune the menu plate directly from the mouse or pen height across the entire viewport, including the visible page below the dropdown. Map the top to 2,680 Hz and the bottom to 1,535 Hz. Use the opening click as the first sample. Hold the frequency when the pointer is still or travels horizontally, while letting the light follow both axes. Pause once the mark returns to the navbar. Leave touch gestures available for navigation and scrolling.

For the footer, show 25% more of the Chladni plate along each axis than the saved menu crop. Shift the pattern left by 2% of the wider frame and keep its vertical position. Apply this framing to the desktop and mobile views.

The footer automatically sweeps through seven Chladni patterns from 1,535 to 2,680 Hz and back. Allow 1.1s per interval, or 13.2s for the round trip. Keep the lights responsive to the pointer. Pause the sweep while the footer is hidden or inactive and resume at its last frequency.

Give the intro and full-screen reel separate headlines and messages. Centre each pair on both axes without a text shadow. Set the copy with line heights of 0.969 and 1.275. Reveal the opening still as the particle mark docks. Once the handoff finishes, play the active film muted and inline, then crossfade into the next slide when the film ends. Photos advance every three seconds by default, with optional per-slide timing. Use the poster if playback is blocked or data saving is enabled. Keep the hero still for reduced motion.

Provide previous and next arrows, keyboard navigation and horizontal swiping on the reel. Keep the manual controls available with reduced motion. Pause automatic playback when the hero leaves the viewport, the tab is hidden or a control receives keyboard focus. The SCROLL cue fades out on the first downward page movement.

### Work

Place the Europe toggle, zoom buttons and Next project inside the lower-right corner of the map with a 12px inset. Use icons alone on compact screens. Hide the controls when the phone index covers the map.

Pair a compact project index with the interactive map. Keep the Work title aligned with the other sections. Let the page scroll straight past the map. Scrolling the page never selects projects. The index scrolls independently and passes scrolling back to the page at its limits. Choosing a pin, index row or Next project moves the selection without changing the page position. Zoom with the minus and plus buttons, a modified wheel gesture or a pinch. Clear the selected project whenever either zoom button is pressed. Next project advances through expanded groups and wraps to the first visible project. On phones the Work heading toggles the index.

Keep the Balkan overview framed on Kosovo and the Adriatic coast. Show Berlin and Switzerland in a separate Europe inset. Offer it through the globe button on compact maps and show it by default where it fits clear of the pins. Close the inset when exploring the regional map. These locations have no associated articles yet. Leaving Work starts a one-second grace period, then clears the selection and eases the map back over 850ms. Before the first pin opens, follow each project with a short regional pan. Keep the camera still for nearby pins. With keyboard navigation, holding a row for 500ms starts its detail zoom. Dragging pans the map and closes the details. Group recurring editions in one row with their documented year range and link to each edition in its article.

Expand the reader from the map frame to the combined width of the work list and map. Keep the red close X in the panel’s top-right corner. On wider screens, fill the entire left half with the photograph. Overlay the title, editions and tags at the top and the thumbnails at the bottom. Keep the description, available services and equipment on the right. On narrow screens, stack the details below a full-width photograph. Click or tap the left half of the main photo to go back and the right half to advance. The left and right arrow keys also browse throughout the reader.

Story detail pages omit the Project Stories eyebrow. Use a shared case-article template for context, confirmed contribution, gallery, relevant facts and enquiry. Omit unsupported or absent content rather than filling it with invented details.

### Equipment

Order expandable groups as Audio → Rigging → Stage → Lights → LED Screens. Start every group collapsed. Use a one-second in-out quintic height transition in both directions. Move and resize the description with the panel, returning it to the heading on close. When the list is still, hover or keyboard focus sweeps white across a closed heading from left to right, revealing black text as it passes. Pause heading highlights throughout resizing and automatic scrolling. Keep the focus outline and accept clicks throughout, following the latest selection after the collapse. Apply the disclosure and highlight immediately for reduced motion.

In an illustrated category, move the summary below the heading on the left and place a fine white equipment drawing on the right. Fit the transparent artwork inside a 3 × 2 frame at every screen size. Follow it with the Brands heading and a compact grid of supplier logos. Use an array and subwoofers for Audio, a suspended array and hoist for Rigging, an open stage with a curved truss roof for Stage, two moving heads for Lights and matching front and rear views of one cabinet for LED Screens. Treat these drawings as decorative examples. When a category has no drawing, keep the summary in the heading and open directly onto its logos.

Open manufacturer websites and other external web links in new tabs. Keep in-page navigation and article controls in the current tab.

Use the same 800 × 512 frame for all transparent supplier logos at roughly three quarters of the old Partners size. Centre the visible artwork within it, preserving proportions. Fit each mark within 592 × 300 and limit its bounding area to that of WORK PRO (592 × 155) so taller wordmarks stay in balance with the originals.

Each logo link has the original 420ms white sweep from left to right on hover or keyboard focus. Reveal the dark logo in place as the edge travels, and reverse it on exit. Use the supplied alternate artwork when available so WORK PRO retains its blue symbol in both states. Keep the change instant for reduced motion.

Hide the header as soon as a category is selected. Finish closing the previous group before opening the selected group. Scroll the new group's summary to the top inset as it opens. Align it immediately for reduced motion. Keep the header hidden during automatic movement in either direction. A manual upward scroll reveals it again.

### Supporting pages

Keep individual story pages, the company history, Privacy Notice and Legal Information. Previously published section, service and partner URLs redirect to the relevant landing section.

Use the same compact layout for Legal Information and the Privacy Notice. Show the updated date, registered name, trading name, email and phone above both notices. Keep the text in Sanity, with the registered address and both business identifiers in the first section of each notice. Legal Information links to the Privacy Notice, which links directly to Kosovo’s Information and Privacy Agency complaint portal.

On desktop, align the contact heading with the top of the Name and Email input borders. On mobile, stack the introduction and form. Show the public email, phone and WhatsApp links with their icons. Keep the fields focusable and editable during review. Disable Send Message and explain how to contact Duka while delivery is unavailable.

The 404 page uses the FK site typography, the eyebrow “OOPS! WRONG TURN”, a link home and large nested 404 numerals moving outwards behind the text. Keep the navbar and 404 scene alone on this page. Scrolling drives the zoom in either direction while the message stays in view. Use a static, single viewport for reduced motion.

The About Us page opens on The Legacy. Use the founder’s four first-person chapters covering the 1980s, 2008–2011, 2010–2015 and 2012, followed by Selected Event Highlights. Lay it out as a continuous horizontal sequence on landscape screens from 64rem wide. Use a vertical reading order on narrow and portrait screens. On desktop, set each year above its story and alternate text columns with inset and full-bleed photographs. Reduce the year size on shorter landscape screens. On mobile, introduce the story before the year. Set the years and titles in white and the lightweight body copy in soft grey on black. Use existing event photography for the review.

The About header uses the shared phone icon linking to Contact. Overlay a minimal Return to home link on the final photograph of the current timeline. Place the original sign-off beneath the highlights and begin its 1.44-second handwriting reveal 120ms before the final line finishes fading. Omit the footer and inline contact links on this page.

Stagger the year digits and headline lines upwards through masks. Fade in the body copy line by line. Use 1s transitions with a 62.5ms stagger for text. Pan photographs within their frames and move years and copy at different speeds along the reading axis. Keep the timeline in a single expanded view. Reduced motion shows the complete text and images immediately.

Use the shared layout on supporting pages. Keep enquiry actions clear. Forms expose their actual availability and validation state.

## Editing in Sanity

Use a single Work project for its map point, article, full gallery and optional homepage banner. The Intelligence view can use a separate selection of images, switch off tags and text independently, or reuse the article gallery. Keep the regional overview when an international pin is added. Only request the extra basemap when a project is outside the regional coverage.

Let editors drag timeline chapters into reading order. Preserve deliberate image choices and offer automatic portrait, inset, full and landscape layouts with alternating text heights. On small screens use the same vertical reading order for every variant. The last photograph owns the return link. Centre short rows of partner tiles on the grid, with two tiles beneath the two inner columns. On phones centre a single remaining tile.

The menu and footer share a player. Their framing, grain size, glow, speed and pattern range are independent. Retain the pointer drive in the menu and the automatic return sweep in the footer.

## Responsive behaviour and accessibility

Use one responsive layout across narrow, intermediate and wide screens. Check reflow at 320 CSS pixels and enlarged text. Keep readable line lengths and sufficient contrast. Optional sections disappear with their headings and spacing when content is absent.

Support keyboard navigation, visible focus, labelled controls, logical heading order and touch interaction. Navigation restores focus and prevents interaction with obscured content while open.

Use ordinary scrolling and short fades. Honour reduced motion. Use the captured particle mark for the handoff when the live plate is unavailable. Release the page if the intro fails to initialise. Avoid autoplay sound, heavy parallax and motion-dependent access to content.
