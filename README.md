
# RoktoSetu Server

Backend API for **RoktoSetu**, a blood donation platform that helps people find blood donors, manage donation requests, confirm donations, and support the platform through SSLCommerz funding.

Built with Express.js and the native MongoDB driver using a modular architecture.

- **Live Server:** https://blood-donor-server-pearl.vercel.app
- **Client Repository:** https://github.com/shajibsikder/blood-donor-client

> Authentication is handled by BetterAuth in the client, which owns the `user` collection in MongoDB. This server verifies JWTs signed by the client using the shared `JWT_SECRET` and reads user roles and status from the database on each authenticated request.

## Key Features

- Public pending donation requests with pagination
- Donor search by blood group, district, and upazila
- Create, edit, delete, and manage donation requests
- Donation request status flow: `pending` → `inprogress` → `done` or `canceled`
- Role-based access for donors, volunteers, and admins
- Volunteer access to view all requests and update their status only
- Admin user management, including blocking, unblocking, and role changes
- SSLCommerz sandbox funding with IPN and payment validation
- Fund history and total funding information
- Admin and volunteer dashboard statistics
- Daily, weekly, and monthly donation request chart data
- Contact message storage
- Consistent JSON error responses and graceful `503` responses when the database is unavailable

## Tech Stack

- **Node.js** — JavaScript runtime
- **Express.js** — REST API framework
- **MongoDB** — Database
- **JWT** — Token verification
- **SSLCommerz** — Payment integration

## Packages Used

| Package | Purpose |
| --- | --- |
| `express` | Web framework and API routing |
| `mongodb` | Native MongoDB driver |
| `jsonwebtoken` | JWT verification |
| `cors` | Cross-origin request handling |
| `dotenv` | Environment variable management |

## Getting Started

### Requirements

- Node.js 18 or later
- MongoDB database
- npm

### Installation

```bash
git clone https://github.com/shajibsikder/blood-donor-server.git
cd blood-donor-server
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```bash
cp .env.example .env
```

Configure the following variables:

| Variable | Description |
| --- | --- |
| `PORT` | Server port. Defaults to `5000`. |
| `MONGODB_URI` | MongoDB connection string |
| `MONGODB_DB_NAME` | MongoDB database name. Defaults to `roktosetu`. |
| `JWT_SECRET` | Shared secret used to verify client JWTs |
| `CLIENT_URL` | Client application URL, used for CORS and payment redirects |
| `SERVER_URL` | Public server URL, used for payment callbacks |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_IS_LIVE` | Set to `false` for sandbox or `true` for live payments |

The `.env.example` file contains the variable names and default values:

```env
PORT=5000
MONGODB_URI=
MONGODB_DB_NAME=roktosetu
JWT_SECRET=
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
SSLCOMMERZ_STORE_ID=
SSLCOMMERZ_STORE_PASSWORD=
SSLCOMMERZ_IS_LIVE=false
```

### Run the Server

```bash
npm run dev
```

The development server uses Node.js watch mode and runs at:

```text
http://localhost:5000
```

For production:

```bash
npm start
```

Check the server health:

```http
GET /api/health
```

## API Reference

Authenticated endpoints require a JWT in the request header:

```http
Authorization: Bearer <token>
```

### General

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/` | Public | Server status |
| GET | `/api/health` | Public | API health check |

### Donors

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/donors/search?bloodGroup=A+&district=Dhaka&upazila=Savar` | Public | Search active donors by blood group and location |

### Donation Requests

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/donation-requests/pending?page=1&limit=9` | Public | Get paginated pending requests |
| GET | `/api/donation-requests/my?status&page&limit` | Authenticated | Get the current user's requests |
| GET | `/api/donation-requests/recent` | Authenticated | Get the current user's three newest requests |
| POST | `/api/donation-requests` | Authenticated | Create a donation request |
| GET | `/api/donation-requests` | Admin, Volunteer | Get all donation requests |
| GET | `/api/donation-requests/:id` | Authenticated | Get donation request details |
| PATCH | `/api/donation-requests/:id` | Authenticated | Update a donation request |
| PATCH | `/api/donation-requests/:id/status` | Authenticated | Update donation request status |
| DELETE | `/api/donation-requests/:id` | Authenticated | Delete a donation request |
| POST | `/api/donation-requests/:id/donate` | Authenticated | Confirm a donation on a pending request |

### Users

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/users/me` | Authenticated | Get the current user's profile |
| PATCH | `/api/users/me` | Authenticated | Update the current user's profile |
| GET | `/api/users?status&page&limit` | Admin | Get paginated users |
| PATCH | `/api/users/:id/status` | Admin | Block or unblock a user |
| PATCH | `/api/users/:id/role` | Admin | Change a user's role |

### Funding and Payments

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/funds` | Authenticated | Get paid funds and total amount |
| POST | `/api/payment/init` | Authenticated | Initialize a funding payment |
| POST | `/api/payment/success` | SSLCommerz Callback | Handle successful payment callback |
| POST | `/api/payment/fail` | SSLCommerz Callback | Handle failed payment callback |
| POST | `/api/payment/cancel` | SSLCommerz Callback | Handle canceled payment callback |
| POST | `/api/payment/ipn` | SSLCommerz Callback | Handle Instant Payment Notification |

### Dashboard Statistics

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| GET | `/api/stats` | Admin, Volunteer | Get dashboard statistics and recent requests |
| GET | `/api/stats/chart?range=daily` | Admin, Volunteer | Get chart data by daily, weekly, or monthly range |

Supported chart ranges: `daily`, `weekly`, and `monthly`.

### Contact

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| POST | `/api/contact` | Public | Submit a contact message using `{ name, email, message }` |

## Additional Commands

### Seed Demo Data

```bash
npm run seed
```

Inserts demo donor users, donation requests across different statuses, and paid fund records. Demo users use `example.com` email addresses and are intended for search and admin-list testing; they cannot log in.

The seed script removes previous seed data before inserting new records, so it can be run again.

### Make a User Admin

Register the user through the client application first, then run:

```bash
npm run make-admin -- user@example.com
```

Alternatively, update the user's document in the MongoDB `user` collection and set:

```json
{
  "role": "admin",
  "status": "active"
}
```

## SSLCommerz Sandbox

Funding payments use the SSLCommerz sandbox by default.

1. Get sandbox credentials from [SSLCommerz Developer Portal](https://developer.sslcommerz.com).
2. Add the store ID and password to `.env`.
3. Keep `SSLCOMMERZ_IS_LIVE=false` for sandbox testing.
4. Set the correct `CLIENT_URL` and `SERVER_URL` values.

Payments are validated through the SSLCommerz validation API on the success callback and IPN before a fund is marked as `paid`.

Do not use sandbox credentials for live transactions.

## Deployment

The project includes a `vercel.json` configuration for Vercel deployment. It can also be deployed to Render.

1. Push the server code to GitHub.
2. Import the repository into Vercel or Render.
3. Configure all required environment variables from the table above.
4. Set `CLIENT_URL` to the deployed client URL.
5. Set `SERVER_URL` to the deployed server URL.
6. Allow the deployment platform to access your MongoDB Atlas database through its network access settings.
7. Deploy the application.
8. Verify the deployment using `/api/health`.

Make sure the client uses the deployed server URL for API requests and that the shared `JWT_SECRET` matches between the client and server.

## Related Repository

[RoktoSetu Client](https://github.com/shajibsikder/blood-donor-client) — Next.js frontend with BetterAuth integration.
