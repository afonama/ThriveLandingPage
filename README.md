# Project Thrive — Care as an Infrastructure for Independence

A simple, polished, accessible multi-page website for **Project Thrive**, a
one-month virtual training on supporting persons with disabilities.

Built with plain HTML, CSS and TypeScript only — no frameworks or UI
libraries. TypeScript compiles to plain JavaScript in `js/`, and the compiled
output is committed so the site can be deployed as static files.

## Pages

| Page | What it contains |
| --- | --- |
| `index.html` | Hero (project name, tagline, introduction, **Apply Now** button — no image), the programme flyer shown uncropped, a short "what the training involves" section, a **Gallery** photo from `images/`, and the "Ready to Join" call to action. |
| `about.html` | What the training is about, the six eligibility criteria (accordion), and the important placement note. |
| `apply.html` | The 2027 application form — the 15 Inclusion Support Skills Training questions plus declaration (validation, loading state, honeypot spam trap, success/error messages). |

## Project structure

```
.
├── index.html  about.html  apply.html   ← pages
├── config.js          ← runtime config: paste the Sheets URL here (no rebuild)
├── css/styles.css     ← shared blue/white theme (CSS variables)
├── src/               ← TypeScript sources
│   ├── config.ts      ← SHEET_ENDPOINT constant + resolver
│   ├── main.ts        ← nav, scroll reveal, accordion, flyer fallback
│   └── form.ts        ← validation + submission
├── js/                ← compiled JavaScript (committed — do not edit by hand)
├── images/            ← programme flyer (Thrive2.PNG) + home-page Gallery photos
├── Code.gs            ← Google Apps Script backend (paste into Apps Script)
├── package.json  tsconfig.json
└── README.md
```

## Build instructions

You need [Node.js](https://nodejs.org/) 18 or newer.

```bash
npm install     # once — installs TypeScript (the only dev dependency)
npm run build   # compiles src/*.ts to js/*.js (also type-checks)
npm run check   # type-check only, no output
npm run watch   # recompile automatically while you edit src/
```

Then open the site locally, for example:

```bash
# any static server works — e.g.:
npx serve .
# or:
python -m http.server 8000
```

Open the printed URL (for `python -m http.server`, http://localhost:8000)
and click through the pages. **Re-run `npm run build` after editing anything
in `src/`** and commit the updated `js/`.

### Adding your images

- **Flyer:** the programme flyer is **`images/Thrive2.PNG`** (landscape,
  1536×1024), referenced from `index.html`. It is displayed uncropped at its
  natural 3:2 ratio, sized by the `width`/`height` attributes and the
  `.flyer` rules in `css/styles.css`. To swap it, drop a new file in
  `images/`, update the `src` in `index.html` (exact file-name case matters
  on case-sensitive static hosts), and keep `width`/`height` and the CSS
  `aspect-ratio` matched to the new image's pixel dimensions. If the file
  is missing, the home page shows a friendly "coming soon" panel instead
  of a broken image.
- **Gallery photos:** the home page **Gallery** section shows the main
  photo (`images/WhatsApp Image 2026-12-26 at 10.23.13.jpeg`, captioned
  "Highlight of Project Thrive 2025 Engagement") followed by every other
  image in `images/` in a 2×2 grid. To add or swap photos, drop them in
  `images/` and update the `src`/`alt` entries in `index.html` — if a file
  name has spaces, write them as `%20` in the `src`. Each photo's `alt` text
  in `index.html` describes it for screen-reader users.

## Google Sheets setup (click-by-click)

Application data is stored in this spreadsheet:

https://docs.google.com/spreadsheets/d/1nD0ZtA_SyGO1JcbTIFWh9K_pM0YkP593qpV4efpkYy8/edit?gid=0#gid=0

> **Important:** that link is the *spreadsheet itself* (it stays private —
> do not share it publicly). A browser form cannot post data directly to a
> spreadsheet URL, so the data reaches the sheet through a small Apps
> Script web app deployed **from inside that spreadsheet**. Google gives
> the deployment its own `/exec` URL, and that `/exec` URL — not the
> spreadsheet link above — is what gets pasted into `config.js` in step 13.
> This takes about five minutes, once.

1. Open [the spreadsheet above](https://docs.google.com/spreadsheets/d/1nD0ZtA_SyGO1JcbTIFWh9K_pM0YkP593qpV4efpkYy8/edit?gid=0#gid=0)
   (sign in with the Google account that owns it). If the first tab
   contains old test rows from an earlier version of the form, clear them
   first (select the used cells and delete) so the new header row is
   created cleanly.
2. In the spreadsheet, click **Extensions → Apps Script**. This opens the
   Apps Script editor bound to that spreadsheet.
3. Select all the code in the editor (click in the editor, press
   `Ctrl+A`) and delete it. Open **`Code.gs`** from this project, copy its
   entire contents, and paste them into the editor.
4. Click the **save** icon (or press `Ctrl+S`).
5. Click **Deploy → New deployment**.
6. Click the **gear icon** (⚙) next to "Select type" and choose **Web app**.
7. Set the description to something like `Project Thrive applications`.
8. Set **Execute as** to **Me**.
9. Set **Who has access** to **Anyone**.
10. Click **Deploy**.
11. Google will ask you to authorise the script's access to *your*
    spreadsheet — click **Review permissions**, choose your Google account,
    and click **Allow**. (Because the web app runs *as you*, no visitor ever
    needs access to the sheet itself.)
12. Copy the **Web app URL** shown. It looks like:
    `https://script.google.com/macros/s/AKfycb.../exec`
    ⚠️ Use the URL ending in **`/exec`** (the deployment URL) — not the
    `/dev` URL, which only works while logged in as you.
13. Paste that URL into **`config.js`** at the project root, replacing
    `PASTE_LINK_HERE`:
    ```js
    window.ProjectThriveConfig = {
      sheetEndpoint: "https://script.google.com/macros/s/AKfycb.../exec"
    };
    ```
    No rebuild is needed — `config.js` is loaded by the browser at runtime.
    (Alternatively, paste the URL into `SHEET_ENDPOINT` in `src/config.ts`
    and run `npm run build`.)
14. Save `config.js`, refresh `apply.html`, and submit a test application.
    The test row appears in that spreadsheet — in its **Applications** tab
    if one exists, otherwise in the first tab (`gid=0`) — under a header
    row (Timestamp, Q1–Q15, Declaration) that the script creates the first
    time it runs.

Until a real URL is pasted, the form shows an *"Applications are not open
yet"* message instead of submitting.

### Updating the script later

If you ever edit `Code.gs` in Apps Script, the live web app does **not**
change automatically:

1. **Deploy → Manage deployments**.
2. Click the **pencil (edit)** icon for the web-app deployment.
3. Under **Version**, choose **New version**.
4. Click **Deploy** — the `/exec` URL stays the same, so no website changes
   are needed.

### How the submission works

- The form sends the data as `URLSearchParams` (a normal form-style POST),
  which avoids CORS preflight problems. It deliberately does **not** use
  `mode: "no-cors"`, so the page can read the JSON response and tell you
  whether the save truly succeeded.
- The script writes to the spreadsheet it is bound to (the link above):
  its **Applications** tab if present, otherwise its first tab (`gid=0`).
- `Code.gs` uses `LockService` so simultaneous submissions can't corrupt
  the sheet, checks every required field, creates the header row if it is
  missing, appends a timestamped row, neutralises spreadsheet formula
  injection (values starting with `=`, `+`, `-`, `@` or `%` are stored as
  text), and returns `{ "status": "success" }` or an error JSON.
- If a submission fails for any reason, the applicant's typed answers stay
  in the form so they can retry without retyping.

## Accessibility notes

The site targets WCAG 2.2 AA: semantic landmarks, a skip link, visible
focus indicators, labelled fields with described-by hints and announced
errors (inline messages plus a focused error summary with links), full
keyboard support (hamburger menu, accordion including arrow keys),
sufficient colour contrast, and
`prefers-reduced-motion` support throughout.

## Deployment

Upload the whole project folder (including the committed `js/`, `css/`,
`config.js` and `images/`, which contains the flyer) to any static host
(Netlify, Vercel, GitHub Pages, your web server, …). No server-side code or
build step is required at deploy time — just make sure `config.js` contains
your real Sheets URL.
