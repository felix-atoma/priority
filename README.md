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

## Vacancy data and enquiries

The first six vacancy records in `server/data/jobs.json` are clearly marked as examples. Replace them with current, approved roles before publishing. Vacancy search supports keyword, location and category filters.

Enquiries submitted through the contact form are validated and appended to `server/data/enquiries.json`. This file is excluded from version control. Back it up and restrict access to the server filesystem. For a multi-instance or serverless deployment, replace this local JSON storage with a managed database and connect an email provider for notifications.

## Before publishing

- Replace the sample vacancy records with real openings.
- Add the Priority Plus business phone number and email address in the header and footer.
- Confirm the company description, service offering, office location and legal links.
- Choose a persistent database and configure enquiry notifications for the production host.
- Set `ADMIN_API_KEY` to a long random secret before using `/admin`. In PowerShell, set `$env:ADMIN_API_KEY = 'your-long-random-secret'` in the same terminal before `npm run dev`; on the production host, configure it as a server environment variable. Enter that same value on the admin sign-in page. Keep it server-side; never put it in a `VITE_` variable. Set `NODE_ENV=production` and `PORT` for the API host.
