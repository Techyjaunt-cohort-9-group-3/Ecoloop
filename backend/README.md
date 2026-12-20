# EcoLoop Backend

The EcoLoop backend is a REST API for a circular-waste marketplace that connects:

- **Suppliers** that publish recyclable waste listings
- **Collectors** that accept and collect waste
- **Recyclers** that browse verified material batches
- **Administrators** that manage users and moderate platform activity

The API is built with Node.js, Express, MongoDB/Mongoose, JWT authentication, bcrypt password hashing, Multer, and Cloudinary image storage.

## Technology Stack

- Node.js with ES modules
- Express 5
- MongoDB and Mongoose
- JSON Web Tokens
- bcryptjs
- Multer
- Cloudinary
- dotenv
- CORS

## Requirements

- Node.js 18 or later
- npm
- MongoDB local instance or MongoDB Atlas connection string
- Cloudinary account, if image uploads will be used

## Installation

From the repository root:

```bash
cd backend
npm install
```

Create the local environment file:

```bash
cp .env.example .env
```

Windows PowerShell also supports:

```powershell
Copy-Item .env.example .env
```

Update `.env` with valid values before starting the server.

## Environment Variables

| Variable | Required | Description |
|---|---:|---|
| `PORT` | No | HTTP port. Defaults to `3000`. |
| `NODE_ENV` | No | Runtime mode. Use `development` or `production`. |
| `MONGO_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Secret used to sign and verify JWTs. |
| `JWT_EXPIRES_IN` | No | Standard JWT lifetime. Defaults to `1h`. |
| `JWT_REMEMBER_EXPIRES_IN` | No | Remember-me JWT lifetime. Defaults to `7d`. |
| `CLIENT_URL` | No | Deployed frontend origin(s) allowed by CORS, separated by commas; `*` matches one subdomain label (e.g. `https://*.vercel.app`). The first entry is also where Google sign-in and password-reset links send users. Defaults to `http://localhost:5173`. Local origins (`localhost` / `127.0.0.1`, any port) are always allowed. |
| `BACKEND_URL` | No | Public backend URL used to build the Google OAuth callback. Defaults to `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID` | For Google OAuth | Google OAuth web application client ID. |
| `GOOGLE_CLIENT_SECRET` | For redirect OAuth | Google OAuth web application client secret. Not needed for Google ID-token verification. |
| `GOOGLE_REDIRECT_URI` | No | Full Google OAuth callback URL. Defaults to `<BACKEND_URL>/api/v1/auth/oauth/google/callback`. |
| `SMTP_HOST` | For password reset | SMTP server hostname. |
| `SMTP_PORT` | No | SMTP port. Defaults to `587`; port `465` enables TLS. |
| `SMTP_USER` | For password reset | SMTP login username. |
| `SMTP_PASS` | For password reset | SMTP login password. |
| `EMAIL_FROM` | No | Sender address for password reset emails. Defaults to `SMTP_USER`. |
| `CLOUDINARY_CLOUD_NAME` | For uploads | Cloudinary cloud name. |
| `CLOUDINARY_API_KEY` | For uploads | Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | For uploads | Cloudinary API secret. |

Example `.env`:

```env
PORT=3000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/ecoloop
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=1h
JWT_REMEMBER_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
BACKEND_URL=http://localhost:3000
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/auth/oauth/google/callback
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
EMAIL_FROM=no-reply@example.com
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Running the Server

Start normally:

```bash
npm start
```

Start in development mode with nodemon:

```bash
npm run dev
```

The API is available at:

```text
http://localhost:3000
```

## Health and Public Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/` | API name and version information |
| `GET` | `/api/v1/health` | Server and MongoDB connection status |
| `GET` | `/api/v1/materials` | Material catalog and pickup minimum |

## API Groups

All feature routes use the `/api/v1` prefix.

| Route group | Description |
|---|---|
| `/api/v1/auth` | Registration, login, Google OAuth, password reset, logout, current user, role selection, and profile updates |
| `/api/v1/listings` | Waste listing creation, listing search, supplier listings, updates, and deletion |
| `/api/v1/collections` | Collection acceptance and collection lifecycle transitions |
| `/api/v1/dashboard` | Supplier, collector, and recycler dashboard summaries |
| `/api/v1/rewards` | Reward catalog, balance, transaction history, and redemption |
| `/api/v1/recycler` | Verified recyclable batches and recycler interests |
| `/api/v1/admin` | Platform metrics, user management, moderation, and reports |

### Authentication

Protected endpoints require a bearer token:

```http
Authorization: Bearer <jwt>
```

JWTs are issued by registration, login, and Google OAuth. The token payload contains the user ID.

Google OAuth supports both server-side redirect and client SDK ID-token flows:

- `GET /api/v1/auth/oauth/google` redirects to Google.
- `GET /api/v1/auth/oauth/google/callback` completes the redirect flow.
- `POST /api/v1/auth/oauth/google` verifies a Google `idToken` or `credential` from a client SDK.

Password reset endpoints:

- `POST /api/v1/auth/forgot-password` with `{ "email": "user@example.com" }` sends a one-time reset link when the account exists.
- `POST /api/v1/auth/reset-password` with `{ "token": "<reset-token>", "password": "<new-password>" }` resets the password.

Reset links expire after 15 minutes. Forgot-password responses are intentionally generic to avoid disclosing whether an account exists.

### Public Roles

Users may register or select:

- `supplier`
- `collector`
- `recycler`

The `admin` role is reserved and is not allowed during public registration or role selection.

## Core Data Lifecycle

1. A supplier creates an `Active` waste listing.
2. A collector accepts the listing.
3. The listing becomes `Pending` and a collection request becomes `Accepted`.
4. The collector marks it `In Progress`, then records it as `Collected`.
5. The supplier or an administrator verifies the final weight.
6. The collection becomes `Verified`, the listing becomes `Completed`, and the supplier receives reward points.
7. Recyclers can view verified batches and submit recycling interests.

## Listing and Collection Statuses

### Waste listing statuses

- `Active`
- `Pending`
- `Completed`
- `Cancelled`

### Collection statuses

- `Available`
- `Accepted`
- `In Progress`
- `Collected`
- `Verified`
- `Cancelled`

## Material and Reward Rules

The backend currently supports:

- `pet`: PET Plastic Bottles
- `cans`: Aluminium Cans
- `light-alu`: Light Aluminium
- `cardboard`: Cartons/Cardboard

Listings over or equal to `20 kg` use `pickup`; smaller listings use `dropoff`.

Reward points and estimated prices are calculated from the material and verified quantity using the rules in `src/constants/materials.js`.

## Project Structure

```text
backend/
├── app.js                    # Process entry point
├── .env.example              # Environment variable template
├── package.json              # Scripts and dependencies
└── src/
    ├── createApp.js          # Express app composition and route mounting
    ├── config/
    │   ├── db.js             # MongoDB connection
    │   └── cloudinary.js     # Cloudinary configuration and image operations
    ├── constants/
    │   └── materials.js      # Roles, statuses, materials, rewards, and calculations
    ├── middleware/
    │   ├── auth.js           # JWT authentication and role authorization
    │   ├── errorHandler.js   # 404 and centralized error handling
    │   └── upload.js         # Multer image upload configuration
    ├── models/
    │   ├── User.js
    │   ├── WasteListing.js
    │   ├── CollectionRequest.js
    │   ├── RecyclerInterest.js
    │   └── RewardTransaction.js
    ├── controllers/
    │   ├── authController.js
    │   ├── listingController.js
    │   ├── collectionController.js
    │   ├── dashboardController.js
    │   ├── recyclerController.js
    │   ├── rewardController.js
    │   └── adminController.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── listingRoutes.js
    │   ├── collectionRoutes.js
    │   ├── dashboardRoutes.js
    │   ├── rewardRoutes.js
    │   ├── recyclerRoutes.js
    │   └── adminRoutes.js
    └── utils/
        ├── AppError.js       # Operational HTTP error class
        └── jwt.js            # JWT and public-user helpers
```

## Mongoose Models

### `User`

Stores authentication credentials, public role, profile details, points, recycled kilograms, notifications preference, and account activity state.

### `WasteListing`

Stores supplier-provided waste details, listing code, estimated value and points, image metadata, location, preferred date, status, assignments, and moderation fields.

### `CollectionRequest`

Stores the relationship among a listing, supplier, collector, and verifier, as well as collection status and recorded/verified weight.

### `RecyclerInterest`

Stores a recycler's interest in a verified material batch.

### `RewardTransaction`

Stores earned, bonus, or redeemed point transactions and their optional listing/request/reward references.

## Image Uploads

Listing creation and update accept a multipart image field named `image`.

Limits:

- Maximum file size: 5 MB
- Accepted type: image MIME types
- Cloudinary folder: `ecoloop/listings`

The backend stores the resulting Cloudinary URL and public ID in the waste listing.

## Error Handling

Errors are returned as JSON:

```json
{
  "success": false,
  "message": "Error description"
}
```

The centralized error handler formats:

- Mongoose validation errors
- Mongoose cast errors
- Duplicate-key errors
- Multer upload errors
- JWT errors
- Custom `AppError` responses
- Unknown server errors

In development mode, 500-level errors may also include an error stack.

## CORS

The API echoes the request's `Origin` back (with `Vary: Origin`) when it is allowed:

- **Local development:** `http://localhost:<any port>` and `http://127.0.0.1:<any port>` are always allowed, so `vite`, `vite preview` and a second dev server all work against the hosted API.
- **Deployed frontends:** list each origin in `CLIENT_URL`, separated by commas. Trailing slashes and letter case don't matter. `*` matches a single subdomain label, which is handy for preview deployments:

```env
CLIENT_URL=https://ecoloop.example.com,https://*.vercel.app
```

Requests from any other origin get no CORS headers (the browser blocks them), and the server logs `CORS: blocked requests from <origin>` once per origin. Requests without an `Origin` header (curl, Postman, server-to-server) are not affected.

Credentialed CORS requests are enabled, and browsers may cache a preflight for 24 hours.

The EcoLoop frontend doesn't rely on CORS: it calls `/api/v1` on its own origin, and `vite` / `vite preview` (`frontend/vite.config.js`) and Vercel (`frontend/vercel.json`) proxy that path to the API. The rules above matter for any other client that calls the API from a browser.

## Database Setup

For a local MongoDB installation, a typical URI is:

```env
MONGO_URI=mongodb://127.0.0.1:27017/ecoloop
```

For MongoDB Atlas, use the connection string supplied by your cluster and ensure network access and database credentials are configured.

## Development Notes

- Passwords are hashed before a `User` document is saved.
- JWT-protected routes load and revalidate the current user on each request.
- Deactivated users cannot authenticate or access protected routes.
- Listing acceptance attempts to lock an available listing before creating a collection record.
- Collection verification prevents reopening already verified work.
- Reward redemption verifies the balance atomically before creating a redeemed transaction.
- Cloudinary credentials are only required when uploading or deleting images.

## Troubleshooting

### `MONGO_URI is not set`

Copy `.env.example` to `.env` and set `MONGO_URI`.

### `JWT_SECRET is not configured`

Set a strong `JWT_SECRET` in `.env`.

### Cloudinary upload failure

Confirm all three Cloudinary variables are set and valid.

### Frontend connection/CORS failure

Look for `CORS: blocked requests from <origin>` in the server log, add that origin to `CLIENT_URL` (comma-separated), and restart or redeploy the backend.

### Port already in use

Change `PORT` in `.env` or stop the process using port `3000`.

## License

MIT
