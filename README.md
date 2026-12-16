# theturbointelligence.github.io

The website of The Turbo Intelligence and ATX, its AI-native turbo design digital platform, built in collaboration
with TurboTides. Served by GitHub Pages at <https://theturbointelligence.github.io/>. The company's channel is
[The Turbo Intelligence on YouTube](https://www.youtube.com/@TheTurboIntelligence).

The site is a Next.js static export: Markdown and YAML content, built to plain HTML, with no server of its own. The
decisions cited in the code (WSD1, WSD4, ...) are those of the site's design and plan, ATX's
`docs/designs/presentations/atx-website-plan.md` (ticket T-3100).

## Where things are

| Path | What it holds |
|---|---|
| `content/pages/*.mdx` | The text of each page: front matter for the hero and sections, Markdown below |
| `content/products/`, `content/solutions/` | One file per product (ATX, OptiPro, FFS) and per solution |
| `content/platform/layers.yaml` | The platform's four layers: simulation, design, intelligence, agentic |
| `content/claims.yaml` | Every figure the site states, with its source (WSD4) |
| `content/media.yaml` | Every picture or model the site shows, with its source and whether it is cleared (WSD7) |
| `content/legal/` | The uploader's privacy policy, terms and description (its own page, `/uploader`), kept for Google's review (WSD17) |
| `brand/` | The company's logo and the channel's video watermark, as the owner gave them ([brand/README.md](brand/README.md)) |
| `app/` | The routes, one folder per page; `components/` holds the parts they share, `lib/` the loaders and checks |
| `public/` | Files served as they are: `brand/` (the logo's web copies) and `media/` (cleared pictures and models) |
| `tests/unit/`, `tests/e2e/` | Vitest for the loaders and checks; Playwright over the built site |

## Editing

- **Text:** change the `.mdx` or `.yaml` under `content/`. The front matter's fields are checked when the site builds.
- **A figure:** a number in the prose must be a claim. Add it to `content/claims.yaml` with its source, then write
  `<Claim id="..." />` where it goes. A claim whose source is still being built or planned can appear only inside
  `<Vision>`.
- **A picture:** put it under `public/media/`, add it to `content/media.yaml` with `cleared: true` once the owner has
  cleared it, and show it with `<Figure id="..." />`.
- **Never** put an email address, an internal address or port, or a key in the repo. The build checks for them.

## Building and checking

Node 22 (`.nvmrc`).

```powershell
npm ci
npm run dev           # http://localhost:3000, reloads as you edit
npm run build         # checks claims and media, exports to out/, then checks out/ and the repo for anything private
npm run lint
npm run typecheck
npm test              # unit tests
npx playwright test   # end to end over out/, with the installed Chrome
```

The build fails on a figure outside a claim, an unknown claim, an uncleared or unlisted picture, or anything private
in the repo or the export, and prints the file and line.

## Publishing

Pushing `main` publishes the site, so it is the owner's act (WSD15). Until the GitHub Actions deploy replaces it
(WSP5), Pages serves `main`'s root as it is: the root `index.html`, `privacy.html`, `terms.html` and `style.css` are
still the live site and stay untouched, so the uploader's pages that Google reviews never break. WSP5 switches Pages
to the workflow, which builds `out/` and serves it at the same addresses.
