# Editing Duka

Open [Duka in the Sanity portal](https://www.sanity.io/@opprqcjph/studio/l08qf3amqfavl7lbh1ttfzz7) with a Duka project account. The same [hosted Studio](https://duka-alfa-audio.sanity.studio/) works directly.

## Update the homepage

- **Home & introduction** contains separate headline and subtitle fields for the particle intro and the following slideshow, slide timing and the short About section. Drag slides in **Hero reel** to change their order. Use the crop and hotspot controls to keep the subject visible on different screens.
- **Featured projects** selects up to six different Work projects for the carousel. Publish the project first, then add a card and drag it into position. Leaving the card photo, title and location blank uses the first project photo, project name and city. You can override any of them independently.
- **Services** stores each tile, popup photo, extra text blocks and contact destination. Enable the product fit for transparent cutouts.
- **Equipment** contains reorderable categories. Choose a brand set for each one. **Audio brands** manages the shared audio logos and links. Add entries in **Custom logos** to replace a category’s entire set. Leave the list empty to use its defaults.
  - Under **Categories**, open a category and set **Outline illustration**. A blank choice or **Match category name** uses the built-in drawing for Audio, Rigging, Stage, Lights or LED Screens. Choose a specific drawing to keep it when renaming the category. **No illustration** keeps the summary in the heading.
  - For other artwork, select **Custom image from library or upload** and use **Custom illustration**. In the **Duka image library**, search for `illustrations svg` to see the equipment outlines. For uploads, use white lines on a transparent 3 × 2 canvas. Other proportions fit inside the frame without cropping. Changing the drawing leaves the logos unchanged.
  - Upload a transparent logo that reads clearly on black. For the closest match to the [existing artwork](equipment-logos.md), centre it on an 800 × 512 transparent canvas with the mark up to 592 pixels wide and 300 pixels tall.
  - Hover and keyboard focus show a black version on white. To keep brand colours in that state, add the optional **Logo for a white background** with the same canvas and alignment.
- **Navigation & site settings** manages the menu, phone button, search description, title and optional brand artwork. Leave artwork empty to keep the original assets. The animated intro uses the original Duka stencil. Choose a matching transparent D for header overrides.
- **Contact, socials & footer** manages the public email, phone number, form labels, footer art, credit and social URLs. Set the WhatsApp destination separately. It also updates the header. Visitors can fill in the fields during review but sending is disabled. Keep private delivery addresses and credentials outside the CMS.
- **Privacy, legal & 404** and **Story archive** edit the supporting pages. The archive preserves the original standalone story links under `/stories/`.

## Add a film to the hero reel

1. In **Home & introduction → Hero carousel → Hero reel**, add a still of the first frame and describe the scene. The still appears during the intro handoff and stays visible for visitors who prefer reduced motion.
2. Open that slide and upload a short, web-optimised H.264 MP4 under **Video**. The film plays silently once per rotation and advances on its last frame. The timing field controls how long a still is shown if playback is unavailable.
3. Optionally upload a matching 4:5 MP4 under **Portrait version** for narrow screens. Replace both files together or clear the portrait version when changing films.
4. Drag the slide to the top to open with it, then publish. Clear both video fields to turn the slide back into a photo.

## Select a photo

In any photo field, open the image options and choose **Duka image library**. Search by event, client, equipment brand or file name, or choose a category and album. **Website & uploads** includes existing site images and subsequent Studio uploads. Choose the image and enter a description for its specific use. The Drive library is a one-time import. Future additions can be uploaded directly to Sanity. Images in this public dataset can be retrieved by URL even before a page uses them. Keep private media out.

## Add a Work project

1. Under **Work projects**, create a project. Fill in the project name, generate the page address, choose the list category, city and position. Lower numbers appear earlier. For recurring events, use the same series name and category, then enter the year.
2. Open **Map pin**. Jump to the region, zoom and click the venue. Drag the red pin to refine it or enter the coordinates manually. Shortcuts move the camera. Use the approximate option when needed.
3. **Intelligence view** controls what appears around the selected pin. Use short copy, tags and the full gallery, selected images or no photos. One selected image gives one frame. Two or more give rotating frames. The full article stays accessible.
4. Fill out **Full story** and **Photos**. Drag gallery images into order. The first opens the article. Set optional credit and equipment information as appropriate.
5. Publish and check the rebuilt preview. Keep published addresses stable. Remove a featured reference before retiring a project.

## Extend the timeline

Open **About timeline** and add a chapter. Enter the starting year, headline, text and photo. Use **Display date** for a decade or range. Use **Automatic** to vary the image frame and position as chapters are added. Choose a specific treatment to override it. The final automatic chapter fills the screen. Drag a chapter to change reading order. Use the optional extra column for notes or a list of highlights, with one entry per line. Only one note can have the founder’s signature. Desktop uses horizontal scrolling when the columns fit. Small screens and long copy use a vertical sequence.

## Tune the particles

**Chladni particles** has a pointer-driven menu and automatic footer. Increasing the visible area zooms out. The centre controls are percentages of the frame. The range sets the number of resonances above the starting frequency. The footer interval controls how quickly it travels to the next one. Use Reset to restore each value. Publish and check the review site to see the motion.

## Build and hosting

The Studio and website use project `udcr08ja`, dataset `production`. The site reads one published snapshot per build. Local overrides are in the example environment files. No API token is needed to read the public site. Drafts never appear in the build. Content changes are picked up on the next build, so wait for the Pages deployment to finish.

Publishing a website document in Sanity triggers two Cloudflare Pages builds. The `main` branch serves the [public preview](https://duka-alfa-audio.pages.dev/). The `review/sanity-studio` branch serves the protected review site. Both read the same published content. Saving a draft or uploading a file alone does not trigger a build.

Keep deployment URLs in provider settings. If a change is delayed, check the latest Sanity webhook attempt and the matching deployment in Pages. Retry the branch deployment in Pages if needed. Before connecting a new public domain, review where published edits and draft previews should appear.

Use `npm run studio:dev` for local Studio work and `npm run studio:build` to build it. Run `npx sanity schemas validate` and `npx sanity documents validate` inside `studio/` with the Duka project account. Deploy changes from there with `npx sanity deploy --schema-required`. The CLI config points to the registered Duka app. Use a project-scoped deploy credential in an authorised environment only.

`node scripts/sanity/seed.mjs` performs a dry run of the original site import. With the explicit `--publish` flag and an editor credential in the process environment it creates missing initial documents. It skips existing IDs and drafts. Do not use the importer for routine updates. It could recreate intentionally retired entries. The extra Drive collection is managed separately in Sanity.

Run `node --test scripts/sanity/content.test.mjs` for projection checks. Run `npm run check` and `npm run build` before reviewing site changes.
