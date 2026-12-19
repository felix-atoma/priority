# Priority Plus

Priority Plus recruitment and services website. The frontend is React, TypeScript, Vite and Tailwind CSS. The API is GraphQL Yoga.

## Run locally

From the project root:

```sh
npm install
npm run dev
```

Open the Vite address printed in the terminal (normally `http://localhost:5173`). Vite proxies `/graphql` to the API on port 4000. The API includes a GraphiQL page at `http://localhost:4000/graphql` during development.

To create and run a production build locally:

```sh
npm run build
npm start
```

The production server serves `client/dist` and the GraphQL endpoint from one origin on port 4000.

## Deploy to Render

The root `render.yaml` configures one free Node web service for both the frontend and GraphQL API. It builds with `npm ci --include=dev && npm run build`, starts with `npm start`, and exposes `/health` for Render health checks. Render generates `ADMIN_API_KEY`; copy its value from the service environment settings into the admin sign-in screen.

Enquiries are stored in Supabase when `SUPABASE_URL` and `SUPABASE_SECRET_KEY` are configured. Other files (including uploaded CVs, vacancies and site settings) still use `DATA_DIR`; on Render Free, that storage is temporary and can be erased on restart or redeploy. The free web service can spin down after 15 minutes without traffic, so its next request may take about a minute to respond. Keep the generated admin key and Supabase secret key private. The frontend uses the same-origin `/graphql` endpoint, so it does not need a separate API URL.

The admin dashboard's Security tab can rotate `ADMIN_API_KEY` on Render. To enable it, create a scoped Render API key with permission to set service environment variables and run deployments, then add it to the Render service as `RENDER_API_KEY`. Render provides `RENDER_SERVICE_ID` automatically. The Render API credential stays on the server and is never sent to the browser. Rotating the admin key saves the new value and starts a deploy; sign in with the new value after that deploy is live. See [Render API key permissions](https://render.com/docs/api-keys).

The dashboard's Images tab changes the company logo, homepage hero, and interior page banner with publicly accessible HTTPS image URLs or JPG, PNG and WebP uploads (up to 5 MB) from an admin's device. Uploads use the `site-images` public bucket in Supabase Storage, created automatically on the first upload; the configured Supabase key must have permission to manage Storage buckets and objects. The saved image URLs go into Render's `SITE_IMAGES_JSON` environment variable, which starts a deployment, so the active site changes after the deployment finishes. This requires `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `RENDER_API_KEY` to be configured.

## Use Render as the API for a Vercel frontend

The Render service also exposes GraphQL at `https://priority-plus.onrender.com/graphql`. If the frontend is deployed separately on Vercel, set `VITE_GRAPHQL_URL` in the Vercel project settings to that full URL for Production, Preview and Development as needed, then redeploy the frontend. Set it on the Vercel project whose root directory is `client`. The checked-in `client/.env.example` keeps `/graphql` for local development, where Vite proxies requests to the local API.

After deployment, `https://priority-plus.onrender.com/health` should return `{"status":"ok"}`. Keep `ADMIN_API_KEY` configured on Render and enter its value only in the admin sign-in form; do not expose it through a `VITE_` variable. The Render free service can sleep when idle, so the first API request after a quiet period may take about a minute.

## Vacancy data and enquiries

The first six vacancy records in `server/data/jobs.json` are clearly marked as examples. Replace them with current, approved roles before publishing. Vacancy search supports keyword, location and category filters.

Enquiries submitted through the contact form are validated and stored in the Supabase `public.enquiries` table when Supabase is configured. To set it up:

1. Create a Supabase project and run `server/supabase-schema.sql` in its SQL Editor.
2. In the Render service environment, set `SUPABASE_URL` to the project URL and `SUPABASE_SECRET_KEY` to the project's secret API key (starts with `sb_secret_`). These are server-only secrets; never add them to a `VITE_` variable or the frontend.
3. Redeploy. On startup, the server imports any enquiries still present in its local JSON file. If either Supabase setting is absent, the app uses local JSON storage instead, which is temporary on Render Free.

Uploaded CV files remain on the server filesystem and can still be lost on Render Free restarts. Store CVs in Supabase Storage as a separate setup if those files also need to persist.

## Before publishing

- Replace the sample vacancy records with real openings.
- Add the Priority Plus business phone number and email address in the header and footer.
- Confirm the company description, service offering, office location and legal links.
- Configure Supabase using the steps above and configure enquiry notifications for the production host.
- Set `ADMIN_API_KEY` to a long random secret before using `/admin`. In PowerShell, set `$env:ADMIN_API_KEY = 'your-long-random-secret'` in the same terminal before `npm run dev`; on the production host, configure it as a server environment variable. Enter that same value on the admin sign-in page. Keep it server-side; never put it in a `VITE_` variable. Set `NODE_ENV=production` and `PORT` for the API host.
