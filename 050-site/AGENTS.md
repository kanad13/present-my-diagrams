# Website Scope Guard (`050-site/`)

## Rules

- Follow the [content plan](../010-docs/050-website-content.md) for what goes on which page.
- Keep website assets and copy out of `dist/index.html`. Only `npm run build:site` reads this directory.
- Inventory and rank the content in the plan before a redesign. Name every feature, picture, or page that a change removes, and why.
- Keep the GitHub repository and the open-source license visible on the home page.
- Show pictures that stay readable at their displayed size. Crop to a few boxes instead of shrinking the whole window.
- Recapture the pictures in `020-assets/` after the viewer or an example changes. No check detects stale ones.
- Read the search engine sources in the content plan again before changing how pages are found.
- **Articulation:** Write for non-programmers in plain present-tense sentences per root [AGENTS.md](../AGENTS.md).
- In Markdown guides under `010-guides/`, use full `https://presentmydiagrams.com/...` URLs for internal site routes. The site build converts them to root-relative paths in rendered HTML so `npm run check:structure` passes without false broken-link errors.
- Keep marketing pages usable with JavaScript disabled; use only the self-hosted progressive-enhancement script under `script-src 'self'`.
- Create every link with `link()` in the build script, so it opens in a new tab without a referrer.
- Link to each destination once per page.
- Write the privacy and legal notices about the website, in formal legal wording without technical detail. The [license](../LICENSE) covers the software.
- Name no responsible person in the notices and give no personal profile. A GitHub issue is the only contact.
- Keep lists of visitor rights and complaint routes out of the notices, unless the owner asks for them.
- Match every claim on the site to the current viewer, schema, and scripts.
- No check compares the guides with the viewer. When a control or key changes, update [the features page](010-guides/070-features.md) and [the how-to page](010-guides/110-how-to.md) in the same change.
