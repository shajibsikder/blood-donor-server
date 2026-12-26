# RoktoSetu Server

Backend API for **RoktoSetu**, a blood donation application where people can
find blood donors, create blood donation requests, confirm donation, and
support the platform with funding through SSLCommerz. Built with Express.js
and the native MongoDB driver in a modular pattern.

- **Live server URL:** `https://your-server-url.example.com` (replace after deployment)
- **Client repository:** RoktoSetu client (Next.js + BetterAuth)

> Authentication is handled by BetterAuth in the client, which owns the
> `user` collection in MongoDB. This server verifies a JWT signed by the
> client with the shared `JWT_SECRET` and reads role/status from the
> database on every request.

## Key Features

- Public pending blood donation requests with pagination
- Donor search by blood group, district and upazila
- Create, edit, delete and manage donation requests with status flow
  (`pending` → `inprogress` → `done` / `canceled`)
- Role-based access: donor, volunteer and admin
  (volunteers can view all requests and update status only)
- Admin user management: block/unblock users and change roles
- Funding with SSLCommerz sandbox payment, IPN validation and fund history
- Admin/volunteer dashboard statistics with daily/weekly/monthly chart data
- Contact messages stored in the database
- Clear JSON errors (`{ message }`) and graceful 503 responses if the
  database is temporarily unreachable

## Packages Used

- `express` — web framework
- `mongodb` — native MongoDB driver
- `jsonwebtoken` — JWT verification
- `cors` — cross-origin requests from the client
- `dotenv` — environment variables

## Setup

```bash
npm install
cp .env.example .env   # then fill in your values
npm run dev            # development, auto-restarts on change
# or
npm start              # production
```

The server runs on port **5000** by default (`http://localhost:5000`).
Check it with `GET /api/health`.

### Environment Variables

| Variable | Description |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string (same database as the client) |
| `MONGODB_DB_NAME` | Database name (default `roktosetu`) |
| `JWT_SECRET` | Shared secret used to verify client JWTs (must match the client) |
| `CLIENT_URL` | Client site URL, used for CORS and payment redirects |
| `SERVER_URL` | This server's public URL, used for payment callbacks |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store id |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_IS_LIVE` | `false` for sandbox, `true` for live payments |

### Seed Demo Data

```bash
npm run seed
```

Inserts demo donor users (example.com emails, for search/admin lists only —
they cannot log in), donation requests in every status, and paid funds.
Safe to run again: previous seed data is removed first.

### Make a User Admin

Register the user in the app first, then run:

```bash
npm run make-admin -- user@example.com
```

You can also make an admin by editing the database directly: open the
`user` collection in MongoDB Atlas / Compass, find the user document, and
set `role` to `"admin"` and `status` to `"active"`.

## API List

### Public

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/health` | Server health check |
| GET | `/api/donation-requests/pending?page=1&limit=9` | Pending requests, newest first |
| GET | `/api/donors/search?bloodGroup=A+&district=Dhaka&upazila=Savar` | Search active donors |
| POST | `/api/contact` | Send a contact message `{ name, email, message }` |
| POST | `/api/payment/success` / `fail` / `cancel` / `ipn` | SSLCommerz callbacks |

### Logged-in (Bearer JWT)

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/users/me` | Own profile |
| PATCH | `/api/users/me` | Update own profile |
| GET | `/api/donation-requests/my?status&page&limit` | Own requests |
| GET | `/api/donation-requests/recent` | Own 3 newest requests |
| POST | `/api/donation-requests` | Create a donation request |
| GET | `/api/donation-requests/:id` | Request details |
| PATCH | `/api/donation-requests/:id` | Edit request (owner/admin) |
| PATCH | `/api/donation-requests/:id/status` | Update status (owner/admin/volunteer) |
| DELETE | `/api/donation-requests/:id` | Delete request (owner/admin) |
| POST | `/api/donation-requests/:id/donate` | Confirm donation on a pending request |
| GET | `/api/funds` | Paid funds and total amount |
| POST | `/api/payment/init` | Start a funding payment `{ amount }`, returns `{ url }` |

### Admin / Volunteer

| Method | Route | Description |
| --- | --- | --- |
| GET | `/api/users?status&page&limit` | All users (admin) |
| PATCH | `/api/users/:id/status` | Block/unblock a user (admin) |
| PATCH | `/api/users/:id/role` | Change a user's role (admin) |
| GET | `/api/donation-requests?status&page&limit` | All requests (admin + volunteer) |
| GET | `/api/stats` | Totals and recent requests (admin + volunteer) |
| GET | `/api/stats/chart?range=daily\|weekly\|monthly` | Requests chart data (admin + volunteer) |

## SSLCommerz Sandbox

Funding payments use the SSLCommerz sandbox by default. Get a free sandbox
store id and password from
[developer.sslcommerz.com](https://developer.sslcommerz.com) and put them in
`.env` as `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD`. Keep
`SSLCOMMERZ_IS_LIVE=false` for sandbox testing. Payments are validated with
the SSLCommerz validation API on the success callback and IPN before a fund
is marked `paid`.

## Deployment

Deploy on **Vercel** (a `vercel.json` is included) or **Render**:

1. Push this folder to GitHub and import it in Vercel/Render.
2. Set all environment variables from the table above.
3. Set `CLIENT_URL` to the live client URL and `SERVER_URL` to the live
   server URL (payment callbacks depend on these).
4. In MongoDB Atlas, allow network access from the deployment platform.
5. Update the live server URL at the top of this README.
