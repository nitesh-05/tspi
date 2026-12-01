# SteelDesk – steel inventory control

React (Vite + React Router) frontend, Node/Express + SQLite backend, JWT login, role checks on the server.

```
client/   React app      (pages, components/ui, widgets, context, services/api.js)
server/   Express API    (routes/auth, users, data · SQLite via better-sqlite3)
```

## Run in development (two terminals)
```
npm run setup                          # installs both
cp server/.env.example server/.env     # then edit JWT_SECRET and ADMIN_PASSWORD
npm run dev:server                     # API on http://localhost:4000
npm run dev:client                     # app on http://localhost:5173 (proxies /api to the server)
```
The server reads plain environment variables. To load the `.env` file, start it with
`node --env-file=.env src/index.js` from `server/` (Node 20.6+), or set the variables in your shell or host.
The first start creates an Admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` (default `admin@steel.local` / `admin123`).
Sign in, upload your Excel file in **Admin**, then add users.

## Run in production (one server)
```
npm run build                          # builds client/dist
JWT_SECRET=<long random> ADMIN_PASSWORD=<strong> npm start
```
Express serves the built app and the API from the same port, so no CORS setup is needed.
Put it behind HTTPS (nginx, Caddy, or your host) and back up `server/data/steeldesk.db`.

## Pages and URLs
/dashboard · /alerts · /production · /materials · /stock · /procurement · /admin
Opening a URL your role does not include redirects to your first allowed page.

## Roles (enforced by the API, not just the UI)
| Role | Reads | Writes |
|---|---|---|
| Admin | everything | upload workbook, users, alert rules, stock |
| CEO, Purchase | materials, stock, alerts | nothing |
| Manager, HOD, Storekeeper | materials, stock, alerts | record stock, scrap, finished goods |
| Viewer | materials only | nothing |

## API
`POST /api/auth/login` · `GET /api/auth/me` · `GET|POST /api/users`, `PATCH|DELETE /api/users/:id` (admin) ·
`GET|PUT /api/sheets` · `GET|POST /api/moves` · `GET|PUT /api/settings`

## Before real use
- Set a long random `JWT_SECRET` and a strong `ADMIN_PASSWORD`; serve over HTTPS.
- Tokens last 12 hours and are kept in browser localStorage. Passwords are stored as bcrypt hashes.
- Login is rate-limited per IP. There is no password-reset email; an Admin resets passwords in the Admin page.
- Alerts appear inside the app only; there is no email or SMS yet.
