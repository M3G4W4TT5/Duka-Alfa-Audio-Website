# Duka Alfa Audio Website

Independent public website repository generated from [astro-sanity-cloudflare-starter](https://github.com/M3G4W4TT5/astro-sanity-cloudflare-starter), revision `ea2952e9b2ca214f1dbef64986bb6fbd5573f377`.

Duka Alfa Audio is a static Astro site with React islands, a hosted [Sanity Studio](https://duka-alfa-audio.sanity.studio/) and Cloudflare Pages previews. See [the editing guide](docs/sanity.md) for projects, maps, images, timeline controls and publishing.

## Local development

Use Node 24. Run `npm ci`, `npm run check`, `npm run build`, then `npm run dev` for local review. The separate `studio/` workspace and root `functions/` are retained. Both npm packages are private.

Builds read published content from the public Duka dataset. Set `PUBLIC_SANITY_PROJECT_ID` and `PUBLIC_SANITY_DATASET` to override the defaults. Restart the dev server to refresh its snapshot. A failed CMS request stops the build. For an explicit local fixture run, set `DUKA_OFFLINE=1` in the shell. Keep `PUBLIC_CONTACT_FORM_READY=0`, `CONTACT_FORM_ENABLED=0` and noindex during review.

The [public preview](https://duka-alfa-audio.pages.dev/) builds from `main` and the published Sanity documents. Edit the particle intro and slideshow separately in **Home & introduction**. The slideshow uses placeholder copy until the client replaces it.

### Homepage particles

Open `/` without a fragment to replay the intro. Move the pointer as the first grains arrive from the edges. Lighting and shadows should follow the pointer while the D assembles and holds still. When the plate starts to vibrate, move horizontally and vertically near the centre and a little to its left to tune the frequency, then scroll down once. The D should re-form and line up with the navbar SVG before normal scrolling resumes. Reduced motion skips the intro. Check the separate reel text and try the arrows, swipe or keyboard to advance slides.

`src/data/intro-plate.ts` applies the intro crop and 1,120–3,510 Hz range to the validated navigation preset. The simulator editor caps saved presets at 3,000 Hz. The intro drives the plate directly using the same 37 modes retained up to 12,000 Hz. After changing the simulator, check the top, middle and bottom of the viewport against the intro stage's `data-hz` and inspect the resulting patterns.

`intro-mark.ts` samples the navbar SVG curves and fill, or the replacement mark from Sanity. `intro-arrival.ts` positions the D above the headline independently of the plate crop. `intro-grains.glsl` moves the grains and their shadows from the screen edges to the D, out to the live plate, then back on the first downward scroll. The intro, navigation and footer share a vertical gradient applied after lighting. If the plate cannot start, `assemble-mark.ts` animates the arrival in 2D and the hero crossfades between the mark and a captured pattern.

### Navigation artwork

The menu and footer share a lighting preset. The footer uses `footerView` in `SweepingPlate.tsx` to show 25% more plate on both axes and shift the pattern left by 2% of the wider frame. Each surface pauses independently while hidden. The editor and locked previews retain the controls of their chosen preset.

The navigation player uses `src/data/navigation.chladni.json` and the pinned `@duka/chladni` release in `vendor/`. Run `npm run dev -- --host 127.0.0.1 --port 4340` and open `/?chladni=test`. Open the menu and choose **Edit look**. Once the artwork appears, open **Controls**. Select Desktop or Mobile under **View** and enable **Edit crop** to adjust the framing in the overview. Keep **Use this crop on the website** enabled for each profile you want the player to use.

The menu prepares the plate while closed and uses the opening click to set its frequency. `SweepingPlate.tsx` maps vertical mouse and pen movement across the whole viewport to the simulator's direct frequency mode. Test the menu by moving below the panel, then horizontally. The frequency should keep changing down to the bottom of the window and hold steady at a fixed height. The footer alone runs an automatic sweep, with 1.1 seconds between patterns.

The Vite plugin in `astro.config.mjs` exposes the pinned renderer's grain meshes to the intro and menu through `grain-motion.ts` before shader compilation. `menu-grains.ts` assigns each grain a point in the 92px navbar mark. `menu-grains.glsl` moves the grain and its shadow together, following the changing plate throughout opening and closing. After simulator updates, check that moving the pointer changes the lighting during the spread and that toggling mid-flight reverses the motion in place. `menu-particles.ts` keeps a canvas fallback for unavailable WebGL and custom editor presets. Reduced motion skips the flight and uses a solid background.

After replacing the checked-in preset or updating the simulator, run `npm run capture:chladni-stills` for the menu and `npm run capture:chladni-stills -- --footer` for the footer against the pinned local dev server. Repeat the footer command after changing `footerView`. Pass a different local URL after `--` if needed. Chrome captures the settled player at each reference size that uses its device crop. Window framing, disabled crops and reference sizes that select a different crop use the live-player path. Commit the generated WebP files and corresponding `src/data/*-stills.json` manifests. The release check verifies their hashes. The adjacent-source dev mode uses live playback while developing renderer changes.

Choose **Lock & preview** to play the captured look in the menu. Drafts are saved in the current browser when closing the menu or leaving the page. Reload the test URL to reopen the same lock on that origin. Visitors opening the ordinary URL get the checked-in look. Under **Preset**, choose **Export locked preset** to download `navigation.chladni.json`. Replace `src/data/navigation.chladni.json` with that export and commit it to share the look in the next build. **Restore website look** clears the draft and the lock in this browser.

`npm run build:chladni-preview` creates a local test-capable build for `npm run preview`. Cloudflare Pages uses its usual `npm run build` command and includes the editor only when its built-in `CF_PAGES_BRANCH` is `staging`. Both test-capable builds require `?chladni=test`. A standard local build and other Pages branches contain only the player.

`npm run dev:chladni -- --host 127.0.0.1 --port 4340` uses the adjacent simulator workspace and watches its source exports. Install dependencies in both checkouts before using this mode. Set `CHLADNI_SOURCE_PATH` to use another copy of the simulator workspace. The normal dev command and all builds resolve the pinned tarball. A site checkout needs only `npm ci` to install it from the repository.

To ship simulator changes, run `npm version patch --no-git-tag-version` and `npm pack --ignore-scripts` in the simulator workspace, choosing a different version increment when appropriate. Copy the resulting tarball to the site's `vendor/` directory and run `npm install ./vendor/duka-chladni-VERSION.tgz` from the site checkout with the actual filename. Remove the superseded tarball. Test the intended look with the pinned release, then commit the tarball replacement, both npm manifests and the matching preset in one site commit. To roll back that pair locally, run `git revert <release-commit>` and `npm ci`.

Run `npm run check:chladni` after installing or changing the release. It checks the tarball against the npm lockfile and inspects the emitted player and editor assets for local, main, regular preview and staging builds. Run it again after a rollback.

## Stage boundaries

Steps 1 and 1.1 established GitHub, a Git-integrated Cloudflare Pages review deployment and dependency fixes. Step 2 adds the accepted design in [the design specification](DESIGN.md). Service details open in landing page dialogs, with Bespoke Home Audio inside Installations. Former service URLs redirect to `/#services`. See [the Step 2 handoff](docs/step-2-handoff.md) for implementation, verification and remaining content decisions. The Studio and published content integration are maintained in this repository. Mail, custom domains, DNS and the future Music Store remain separate.

Private handoff packages, unselected source assets, screenshots, evidence and operational addresses stay outside this public repository. Only individually selected assets authorised for this review are included; see [asset notes](docs/step-2-assets.md). Starter guidance in `docs/` is reference material, not a record of completed client setup.

## Code organisation

`src/pages` composes shared layouts and components. `src/data` contains typed fixtures, `src/lib/content.ts` is their loading boundary, and `src/lib/images.ts` produces responsive image data. CSS tokens live in `src/styles/tokens.css`; component CSS is kept alongside its component. React handles navigation, animated plates, the timed hero, featured carousel and interactive map. Equipment panels use native disclosure controls.
