# Updating the portfolio

Edit `content.json` in the site source and run `bash build.sh && npm test` with Node 22.13 or later. Source files live in `client` and `worker`. The build packages the browser assets in `dist/client` and the page templates and API in `dist/server`. The data model can be populated from a database later. This build has no admin panel or file upload endpoint.

Use stable, unique 24-character lowercase hexadecimal strings for each `_id`. Each project, experience or course has a lowercase, hyphenated `slug`. Keep the slug when editing an existing record to preserve shared links. Omit optional keys when their values are unknown. Omit nulls and empty optional arrays. The required skill array `sources` can be empty when the source is unknown.

## Works

The Works explorer lists every project, with a preview and build notes for each entry. Visits to /works#slug open the matching file. The build notes come from the description and the linked skills. An optional illustration in client/assets/projects/slug.svg appears in the file list. Set `showcase.current` to true for the work to put first. Use `showcase.title` for a short outcome and `showcase.body` for a visitor-friendly explanation. Without these, the page uses the project name and summary or description. Omit `showcase.demo` for a text-only example. The available interactive illustrations are `map`, `water`, `lights`, `bike` and `store`. Edit scenes.mjs for the illustrations, works.mjs for the layout and sample findings, works.css for presentation and client/works.js for interactions.

The map shows sample findings. The tank example runs the pump at 25% or below and stops at 90% or above. The bicycle controls illustrate model inputs without estimating actual demand. Visitors can choose Discuss this work to start an editable message with a project name. The existing contact form sends only on submission.

## Portrait animation

The frame offers a handshake on hover. After a handshake it reveals the transparent black-hoodie PNG at `/assets/shidan-hoodie.png` centered against the glass until the pointer leaves, or for a short interval on touch and keyboard. About uses the original /assets/shidan-speaking.webp as a decorative background sized to the About section. The biography spans 75% of that section on desktop and uses its full width on phones. The navigation waits for the avatar to render inside the hero and for enough room above the longest greeting. A single rotation value fades out the avatar before the photo fades in at 84% of the frame height. Adjust object-position, opacity and edge fades in interactions.css. The upward route change uses a shared clock for the glass edge and the hand. Adjust the timing in client/lift.js. The frame and dock rotate through thinking, listening, nodding and checking a phone. The first gesture is chosen from the first three. The controller in client/idle.js leaves interactions, page travel and theme reactions to the main animation controller. Reduced motion disables the rotation. The smaller portrait sheets in client/assets are fallback renders of the same animated model. Only the next idle pose is preloaded.

## Projects, work and courses

All three collections use the same detail view. Put records in `projects`, `experience` or `education`. Their URLs are `/portfolio/<collection>/<slug>`. Keep each `_id` and `slug` stable.

- For work, use `company` for the employer and `specialization` for the position. For education, use `institute` for the school, `standard` for the qualification and `specialization` for the subject. Both take a `field` ID for the domain.
- For a project, use `name` as the heading. Here `specialization` is a field ID. The optional `relation` is the ID of another project, job or course. Its name opens that record.
- `type` holds the working or study arrangement, such as Full-time or Part-time. `mode` appears beside `location`. The current entries use On-site and Remote. Omit unknown details.
- `startAt` and `endAt` accept YYYY-MM or YYYY. Use "present" for an ongoing end date. A course may include a `result`.
- `skills` contains skill IDs. Add the record's ID to each skill's `sources`. For records with skills, choose a domain from a linked skill's `fields`.
- `description` supports the formatting below. Each item in `medias` gets a separate row. The `links` array places buttons below all media in array order. Copy link stays at the top.

The latest job appears at the left of the railway. The train starts on the right. Hover to pause, then drag, swipe or scroll between the signboards and dates. Toward newer roles, the engine follows the scroll distance continuously. Toward older roles it holds its place. A replacement train starts only after the previous train has cleared the viewport and the track returns to the tunnel. Automatic travel resumes after four idle seconds, with a three-second hold at the most recent job. Space pauses or resumes the focused railway.

Projects and books follow their array order. Folders use the original field icons by default. Set `illustrated` to `true` on a project to show an illustration from `client/assets/projects/<slug>.svg`. A ratio of 240 by 132 fits the preview area. Without that file, the field mark appears instead. The selected field supplies the label and icon below each folder and book, the label and icon on the station sign, and the field in the detail view. If omitted, the most frequent field among the record’s skills supplies it. The first encountered field wins a tie. A course without linked skills uses the school icon. Books open in order, scrolling into view where needed. The first page shows the institution, result and years when known. On touchscreens, tap the cover once to preview a book and tap the same book again to see its full details. Drag across the shelf to browse with the selected cover open. A drag never activates a link. With a mouse, hover for a preview and click for details. Keyboard users can focus a book and press Enter or Space.

## Descriptions, titles and attachments

Use a newline for each paragraph. Start a line with `- ` for a bullet. Indent the next line with two spaces followed by `* ` for a subpoint. Use `[text](url)` in titles or descriptions for an underlined link. Folder, book and station titles use plain text. Links are active inside the detail view. Content is escaped, including HTML. Use HTTP, HTTPS or local paths for links.

The following example shows the optional keys on a record. Replace sample paths with real files before publishing.

```json
{
  "description": "Opening paragraph\n- Tested the controller\n  * Verified the cutoff\n- Documented the results\nSee the [project list](/portfolio#projects)",
  "medias": [
    {
      "images": [
        {"src":"/assets/front.webp","alt":"Controller front"},
        {"src":"/assets/back.webp","alt":"Controller back"}
      ],
      "title":"Prototype",
      "description":"Two views of the same board",
      "date":"2024-06"
    },
    {"title":"[Read the report](/assets/report.pdf)"}
  ],
  "links": [
    {"title":"Live","link":"https://example.org/"},
    {"title":"GitHub","link":"https://github.com/example/project"}
  ]
}
```

Place files under `client/assets/`. Use paths starting with `/assets/` or full HTTPS image URLs. Images can also be plain URL strings. Multiple images in one row have their own Previous and Next controls. A single image has no controls. Use `src` within a media row for a single file. Empty rows are skipped.

## Skills and windows

Each field has an `_id`, a `name` and an optional `logo` key from `build.mjs`. Each skill owns `_id`, `name`, `fields` and `sources`. The last two are arrays of IDs. Only exact field membership determines which tabs display a skill. Sources may include a course, project, job or certificate. The checker validates links in both directions. When source names repeat, the latest record supplies the visible link. A skill can have an empty `sources` array.

Each window previews up to eight skills and rotates while visible. Hover, keyboard focus or reduced motion pauses rotation. Open a skill to see its sources. Select More skills to expand a category.

- Drag along a row to reorder. Drop over the middle or tab strip of another window to merge. Drop near its left, right, bottom or upper edge to split it. On phones, swipe horizontally to browse, hold briefly to reorder, or pull vertically to detach. Narrow panes stack in reading order and return to their saved positions when space permits.
- Use the arrow menu to split the active tab or reset the layout. With a tab focused, Alt + Left or Right reorders it, Alt + Down detaches it, Alt + Up merges it into another window and Alt + Shift + any arrow splits in that direction.
- Red merges the window or resets the last window. Yellow minimizes and green expands. The layout and manually selected tabs stay in the visitor's browser under `shidan.skillWindows.v1`. Clearing local site data restores one window.

The `interests` array contains the short strings shared by the home page and the portfolio.


## Certifications & Achievements

Each record in `certifications` has a unique `_id`, an event or credential `name`, an `organization`, a free-text `type`, a `skills` array and an ordered `images` array. Include `date` when known, in YYYY or YYYY-MM format. A multi-year record may include `endAt`. Optional fields include `description`, the `source` ID of a course, role or project. Add the certificate ID to each related skill’s `sources` array. Keep images and skills as empty arrays if necessary.

Each image can be a URL or an object with `src` and `alt`. Store local files under client/assets. For example, two pages could be listed like this.

```json
[
  {"src":"/assets/credential-1.webp","alt":"Award details"},
  {"src":"/assets/credential-2.webp","alt":"Assessment results"}
]
```

The first entry rests on top. Highlighting temporarily raises one print. Six entries make three rows on phones or two on desktop. Additional rows are automatic. The viewer fits portrait and landscape scans inside the same area without cropping or stretching. With no scans, the viewer shows a designed summary of the entry. When original pages are available, the viewer shows them in order. The arrow buttons appear for multiple valid images only. The old English exam education URL redirects to the certificate collection.

## Profile records

The publications, community and languages arrays hold the remaining public records. Use `logo` with the file stem of a transparent SVG in `client/assets/brand` for a community story. The included SIGNOS and NCC marks are vector redraws from the supplied references. Put the always-visible introduction in `summary` and use `description` for the expanded detail. On narrow screens both cards can stay open. On wide screens the most recently opened panel expands and the other collapses. The contact area has the LinkedIn link from profiles.mjs and a link to /socials. The /socials page uses every profile in that file. Each row provides an icon key, platform, destination without scheme, display name and optional public username. The home page Get in touch button opens the message form. The footer omits sections from the active page. The Home group includes one Socials link below About. Search is the first item in the docked avatar menu. The / and Ctrl/Cmd + K shortcuts also work from the hero. The build regenerates the search index in client/assets/site-search.json from catalog.mjs and the public portfolio data.

## Contact inbox

See [README.md](README.md#contact) for Vercel setup. The local preview uses a temporary SQLite database. Email delivery and reply testing are pending.
