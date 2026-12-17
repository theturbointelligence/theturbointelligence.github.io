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
| `content/videos/` | `videos.json`, the channel's public videos (written by `npm run fetch-videos`), and `meta.yaml`, each video's category, featured flag and pages (WSD9) |
| `content/episodes/<slug>/` | A video's page, written by `npm run import-episode` from its upload package: metadata, transcript, its numbers as claims, and `youtube-links.txt` to paste on YouTube (WSD22-WSD24) |
| `firebase/` | `functions/request.js`, the demo request's fields that the page checks; and the alternative Firebase back end: the Firestore rules, the function that mails a notice, and `functions/request.js`, the form's fields that the page, the function and the rules share (WSD10) |
| `.github/workflows/deploy.yml` | Checks, builds and publishes the site to Pages; daily, it refreshes the video library (WSD13) |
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
- **An article or case study:** a `.mdx` in `content/articles/` with `title`, `description`, `date`, `summary`,
  `kind` (`article` or `case-study`), `video` (an imported episode's slug), `products`, `solutions` and `layers`. Its
  numbers are claims, usually the episode's own (`<Claim id="<slug>-pr" />`); `<Video episode="<slug>" />` puts the
  video in the text. It links its video, products and solutions, and they list it. Case studies name no customer.
- **Never** put an email address, an internal address or port, or a key in the repo. The build checks for them.

## Videos

The site shows only what the channel has **public**; nothing loads from YouTube until a visitor presses play.

1. **The list.** `npm run fetch-videos` reads the channel's public feed and writes `content/videos/videos.json` and
   each thumbnail under `public/videos/`. If the feed can't be read it keeps the committed list and says so. Add a
   video to `content/videos/meta.yaml` to give it a category (`explained`, `technology`, `industry`,
   `atx-in-action`), feature it on Home (`featured: true`) or list it on a page (`pages: [/products/atx]`).
2. **A video's own page.** After making a video public in YouTube Studio:

   ```powershell
   npm run import-episode -- "D:\ATX_Turbo_Intelligence\videos\___uploaded___\<slug>" --products atx --solutions turbomachinery-design
   ```

   It refuses while `uploaded.json` says the video is private or unlisted. It writes `content/episodes/<slug>/` and
   `public/episodes/<slug>/`; `--layers` (default `simulation,design`), `--facts` (when the episode's `facts.json`
   isn't in the video plugin) and `--slug` change what it assumes. Paste `youtube-links.txt` into the video's
   description and pinned comment. The Short is named on the page only once it is public too.
3. Run `npm run fetch-videos` again, build, look, and commit.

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

Pushing `main` publishes the site, so it is the owner's act (WSD15). Until the switch below, Pages serves `main`'s
root as it is: the root `index.html`, `privacy.html`, `terms.html` and `style.css` are still the live site and stay
untouched, so the uploader's pages that Google reviews never break.

`.github/workflows/deploy.yml` checks, fetches the videos, builds and tests, and publishes `out/` on every push to
`main`, once a day (to refresh the video library) and by hand. To launch, in this order:

1. **The demo request.** The form posts to a Formspree form that mails each request to the company's address: create
   it at formspree.io with that address, and put its id (the last part of `https://formspree.io/f/<id>`) in
   `lib/site.ts`'s `formspree`. The address stays in Formspree, never in this repository. Without an id the form says
   it isn't connected. (The Firebase route in `firebase/` is kept for a build with a Firebase project instead: create
   Cloud Firestore, register a web app, enforce App Check with reCAPTCHA Enterprise, install the "Trigger Email from
   Firestore" extension, then `firebase deploy --only firestore:rules,functions` from `firebase/`, which asks for
   `NOTIFY_TO`; set `FIREBASE_CONFIG` and `APPCHECK_KEY` below.)
2. **Analytics**: the GA4 property's web stream for the site's address; its measurement id is `ga4` in `lib/site.ts`
   (a `GA4_ID` variable overrides it).
3. **The repository's variables** (Settings > Secrets and variables > Actions > Variables): `FIREBASE_CONFIG` (the web
   app's configuration as JSON), `APPCHECK_KEY`, and `GA4_ID` only to override `lib/site.ts`. The privacy policy's website section names only what is
   set.
4. **Pages' source**: Settings > Pages > Build and deployment > Source: "GitHub Actions".
5. **Push `main`.** The workflow's run publishes within a few minutes; `/privacy.html` and `/terms.html` keep their
   addresses.
6. **Google's OAuth Branding page**: set the application home page to `https://theturbointelligence.github.io/uploader`.

The Firestore rules' tests run on the emulator (needs Java 21 or later):
`cd firebase && npx firebase-tools emulators:exec --only firestore "cd .. && npx vitest run firebase/tests"`.
