# Wayfarer – Travel Planning & Booking Platform (MERN)

React frontend (Vite) + Express/Mongoose backend + MongoDB. JWT login, bcrypt-hashed passwords, three roles (traveller, provider, admin) enforced on the server.

```
wayfarer/
├─ src/        React app (pages, components, context, utils/api.js)
├─ server/     Express API
│  └─ src/     config, models, middleware, routes, utils, seed.js, server.js
└─ README.md
```

## Run it locally

You need Node 18+ and MongoDB (local install, or a free MongoDB Atlas cluster).

**1. Backend**
```
cd server
npm install
cp .env.example .env        # then edit: MONGODB_URI and JWT_SECRET
npm run dev                 # API on http://localhost:5000
```
On first start, an empty database is filled with the demo users, 6 destinations and 6 packages. `npm run seed` wipes everything and reloads that demo data.

**2. Frontend** (second terminal, project root)
```
npm install
npm run dev                 # http://localhost:5173
```
Vite forwards `/api` to port 5000, so there is nothing to configure locally.

## Demo accounts
| Role | Email | Password |
|---|---|---|
| Traveller | traveller@wayfarer.com | traveller123 |
| Provider | provider@wayfarer.com | provider123 |
| Admin | admin@wayfarer.com | admin123 |

## Who can do what (enforced in the API, not just hidden in the UI)
| | Public | Traveller | Provider | Admin |
|---|---|---|---|---|
| Browse destinations, active packages, reviews | ✔ | ✔ | ✔ | ✔ |
| Trips and itinerary, save destinations, book, cancel, review | | ✔ (own) | | |
| Create/edit/delete packages | | | own only | any |
| Confirm / reject / complete bookings | | | own packages | any |
| Manage destinations, block/delete users, remove reviews | | | | ✔ |

Rules the server checks on every request: valid JWT, account not blocked, role allowed, record belongs to the caller, input valid. Price, total, end date and provider are computed on the server. Seats are counted per package and start date, with a re-check after saving to catch two people taking the last seat at once.

## API summary (all under `/api`, JSON, `Authorization: Bearer <token>`)
| Area | Endpoints |
|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` · `GET /auth/me` · `PUT /auth/me` · `PUT /auth/password` |
| Bootstrap | `GET /bootstrap` (everything the current user may see; the React app loads this) |
| Destinations | `GET /destinations` · `GET /destinations/:id` · admin: `POST` · `PUT /:id` · `DELETE /:id` |
| Packages | `GET /packages?destination=&q=&maxPrice=&maxDays=` · `GET /packages/:id` · provider/admin: `POST` · `PUT /:id` · `DELETE /:id` |
| Trips (traveller) | `GET/POST /trips` · `GET/PUT/DELETE /trips/:id` · `POST /trips/:id/items` · `PUT/DELETE /trips/:id/items/:itemId` · `PATCH /trips/:id/items/:itemId/move {dir}` |
| Bookings | `GET /bookings` · `GET /bookings/:id` · `POST /bookings` (traveller) · `PATCH /bookings/:id/status {status}` · `POST /bookings/:id/retry-payment` |
| Reviews | `GET /reviews?packageId=` · `POST /reviews` (traveller) · `DELETE /reviews/:id` (admin or author) |
| Saved | `GET /saved` · `PUT /saved/:destinationId` · `DELETE /saved/:destinationId` |
| Users (admin) | `GET /users` · `PATCH /users/:id/block {blocked}` · `DELETE /users/:id` |
| Health | `GET /health` |

Errors always look like `{ "message": "...", "errors": { "field": "..." } }` with a proper status code (400 validation, 401 not logged in, 403 not allowed, 404 not found, 409 conflict).

## Collections
`users`, `destinations`, `packages` (→ provider, destination), `trips` (with embedded itinerary items), `bookings` (→ user, package, provider, optional trip), `reviews` (→ booking, one per booking), `saveds`.

## Tests
`cd server && npm test` runs unit tests for the validation and booking rules. They need no database.

## Deploying
- **Database:** MongoDB Atlas. Put its connection string in `MONGODB_URI`.
- **Backend (Render/Railway):** root `server`, start command `npm start`, env vars `MONGODB_URI`, `JWT_SECRET` (long and random), `CLIENT_ORIGIN` (your frontend URL), `NODE_ENV=production`.
- **Frontend (Vercel/Netlify):** build `npm run build`, env var `VITE_API_URL=https://<your-backend>/api`. Add a rewrite of all paths to `/index.html` so React Router deep links work.

## Notes
- Payment is a sandbox: the test-card choice is sent to the server, and no card data exists anywhere.
- Refund rule: a paid booking that is cancelled or rejected becomes `refunded`.
- Passwords use `bcryptjs` (the bcrypt algorithm in pure JavaScript, so it installs everywhere). The token lives in `localStorage`; for a stricter setup, move it to an httpOnly cookie.
