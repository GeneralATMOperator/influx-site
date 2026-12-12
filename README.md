> ## STATUS: LIVE signup backend (Dec 12, 2026)
> `FORM_ENDPOINT` in `script.js` now points at a Google Apps Script web app that appends each signup
> to the Google Sheet **"Influx Lighters – Email Signups"** (tab `Signups`; columns Timestamp, Email, Source, User Agent).
> The form sends JSON as `text/plain` with `mode: "no-cors"` (Apps Script does not answer CORS preflight), so the
> browser cannot read the reply and treats a completed send as success. The script validates the email, ignores a
> filled honeypot, and returns `{"ok":true}`. The localStorage demo only runs if `FORM_ENDPOINT` is set back to `""`.
> The site is served by GitHub Pages from the `influx-site` repo (`main`, root) at https://influxlighters.com.
> The Apps Script source is kept next to the project (outside the site) as `~/influx-site/apps-script-Code.gs`.

# Influx Lighters — coming soon page

A single static "coming soon" landing page for **Influx Lighters** (influxlighters.com),
a new US brand of high-end collector lighters by General ATMs LLC, New York.

No framework, no build step, no external network resources (no CDN, no web fonts).
Plain HTML, CSS and vanilla JavaScript.

## Files

| File | Purpose |
| --- | --- |
| `index.html` | The page. Semantic HTML, meta/OG/Twitter tags, canonical, favicon links. |
| `styles.css` | Styling. Near-black palette, warm off-white type, ember accent, system font stack, reduced-motion support. |
| `script.js` | Signup form: validation, honeypot, submit states, demo mode / endpoint mode. |
| `logo.svg` | INFLUX wordmark + flame mark, transparent background (600×160). |
| `logo-on-black.svg` | Same artwork centered on `#0b0b0c`, 1200×630. Source for `og-image.png`. |
| `favicon.svg` | Square icon, 64×64 viewBox. Near-black rounded square with the amber flame. |
| `icon-512.svg` | Same icon at 512×512 viewBox. Source for `icon-512.png`. |
| `robots.txt` | Allows all crawlers. |
| `README.md` | This file. |

### PNG assets (not in this folder yet)

`index.html` references three PNGs that must be exported from the SVGs before deploying:

| PNG | Export from | Size |
| --- | --- | --- |
| `og-image.png` | `logo-on-black.svg` | 1200×630 |
| `icon-512.png` | `icon-512.svg` | 512×512 |
| `logo.png` | `logo.svg` | 600×160 (or 2× at 1200×320) |

Any SVG-to-PNG tool works (Inkscape, `rsvg-convert`, Figma, a browser screenshot at exact size).
Example with rsvg-convert:

```sh
rsvg-convert -w 1200 -h 630 logo-on-black.svg -o og-image.png
rsvg-convert -w 512  -h 512 icon-512.svg      -o icon-512.png
rsvg-convert -w 1200 -h 320 logo.svg          -o logo.png
```

## Preview locally

From inside the `site/` folder:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000/>. (Opening `index.html` directly from disk also works,
but `localStorage` behaves more consistently over `http://`.)

## The signup form

### Demo mode (default)

At the top of `script.js`:

```js
const FORM_ENDPOINT = "";
```

While `FORM_ENDPOINT` is empty the form runs in **DEMO MODE**. Submissions are stored
in the visitor's browser only, in `localStorage` under the key `influx_signups`, as an
array of `{ email, source, ts }` objects. Duplicate emails are not stored twice.
Nothing is sent anywhere. To inspect, open DevTools → Console:

```js
JSON.parse(localStorage.getItem("influx_signups"))
```

### Pointing it at a backend

Set `FORM_ENDPOINT` to a URL and the form will `POST` JSON to it:

```js
const FORM_ENDPOINT = "https://example.com/your-endpoint";
```

Payload shape (`Content-Type: application/json`):

```json
{
  "email": "collector@example.com",
  "source": "influxlighters.com",
  "ts": "2026-12-12T18:30:00.000Z"
}
```

- `email` is trimmed and lower-cased client-side and has passed a basic regex check.
- `source` is a fixed string so you can tell where the signup came from.
- `ts` is an ISO 8601 UTC timestamp from the visitor's clock.

Any 2xx response is treated as success. Non-2xx, network errors, or a 12 s timeout show
an inline error and re-enable the form. The endpoint must allow CORS from your domain
(`Access-Control-Allow-Origin`) if it is on a different origin.

The form also includes a hidden honeypot field (`website`). If a bot fills it, the page
shows the thank-you state but nothing is stored or sent. Do your own de-duplication
server-side; the client only prevents double submits while a request is in flight.

Options:

- **Formspree** — create a form, set `FORM_ENDPOINT` to `https://formspree.io/f/<your-id>`.
  Formspree accepts JSON POSTs with an `Accept: application/json` header (already sent).
- **Google Apps Script** — write a `doPost(e)` that parses `e.postData.contents` and
  appends `[email, source, ts]` to a Sheet, deploy as a Web App ("Anyone" access), and
  use the `/exec` URL. Return `ContentService.createTextOutput("ok")`.
- **Supabase** — create a `signups` table and either use an Edge Function as the endpoint,
  or call the REST endpoint directly with a public `anon` key. For the direct REST route
  you would add an `apikey` header in `postRemote()` in `script.js` and lock the table down
  with Row Level Security (insert only).
- **Mailchimp** — Mailchimp's API does not accept browser-side POSTs. Use a small
  serverless function (Cloudflare Worker, Vercel, Netlify Function) that receives this
  payload and calls the Mailchimp Lists API with your server-side key.

## Accessibility

- Visible `<label>` for the email input; error and status messages in an `aria-live` region.
- Clear amber focus rings on the input and button.
- Thank-you panel receives focus on success so it is announced.
- `prefers-reduced-motion` disables the ambient ember animation and transitions.

## Deployment

This is a static site: deploy the contents of `site/` (plus the exported PNGs) to any
static host — Cloudflare Pages, Netlify, Vercel, GitHub Pages, S3 + CloudFront, or
plain nginx. No server-side code is required unless you choose a custom form backend.

Before going live:

1. Export `og-image.png`, `icon-512.png` and `logo.png` (see above).
2. Set `FORM_ENDPOINT` in `script.js` (or leave empty for demo mode).
3. Point `influxlighters.com` DNS at the host and enable HTTPS.

**Deployment has not been done yet.** This folder is the source only.
