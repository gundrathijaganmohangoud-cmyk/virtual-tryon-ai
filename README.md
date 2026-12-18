# Virtual Try-On AI (FitAI)

A MERN shopping app for browsing clothes, managing a personal cart, placing cash-on-delivery orders and previewing garments with optional virtual try-on tools.

## Demo and features

- Frontend: https://virtual-tryon-ai-self.vercel.app
- API: https://virtual-tryon-ai-server.onrender.com
- Browse/search/sort products and view details.
- Register/login with bcrypt password hashing and JWT authentication.
- Manage per-user carts with size, color and quantity selection.
- Place cash-on-delivery orders and view personal order history.
- Admin product management and admin-only order status APIs.
- Cloudinary uploads, Hugging Face IDM-VTON through Gradio, and MediaPipe quick preview.

Card payments are disabled; no payment processor is integrated. AI availability and processing time depend on external provider access and quota. A preview does not guarantee fit.

## Stack and architecture

React 19, Vite, React Router and Axios call a Node.js/Express 5 API. Mongoose persists User, Product, Cart and Order models in MongoDB. The backend calls Cloudinary and Hugging Face.

```text
client/src/api/          HTTP client and bearer-token header
client/src/context/      Authentication and cart state
client/src/components/   Shared UI
client/src/pages/        Product, auth, checkout, order, admin and try-on pages
server/config/          Database and image storage
server/controllers/     Auth and product handlers
server/middleware/      JWT verification and role checks
server/models/          Mongoose schemas
server/routes/          API routes
server/test/            Automated tests
```

Carts reference products and belong to a user. Orders snapshot product prices and belong to a user. The server derives ownership from the verified token rather than a client-selected user ID.

## Installation and running locally

Use Node.js 22.14+ and npm, a dedicated development MongoDB database, Cloudinary credentials for uploads, and Hugging Face access for AI generation.

```sh
git clone https://github.com/gundrathijaganmohangoud-cmyk/virtual-tryon-ai.git
cd virtual-tryon-ai/server
npm ci
```

Copy `server/.env.example` to `server/.env` without overwriting existing settings. In PowerShell: `Copy-Item .env.example .env`; on macOS/Linux: `cp .env.example .env`.

| Variable | Purpose |
| --- | --- |
| MONGO_URI | Development database URI |
| JWT_SECRET | Random secret of at least 32 bytes |
| JWT_EXPIRES_IN | Suggested: `1h` |
| PORT | Normally `5000` locally |
| NODE_ENV | `development` locally, `production` when hosted |
| CORS_ORIGINS | Exact comma-separated frontend origins; locally `http://localhost:5173` |
| CLOUDINARY_CLOUD_NAME | Cloudinary cloud name |
| CLOUDINARY_API_KEY | Server-side Cloudinary key |
| CLOUDINARY_API_SECRET | Server-side Cloudinary secret |
| HF_TOKEN | Server-side Hugging Face token |

Generate a JWT secret locally with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`. Keep it in the ignored environment file or your host's secret settings, never in Git.

Run `npm run dev` in `server/`. In a separate terminal, run `npm ci` in `client/`, copy `client/.env.example` to `client/.env`, set `VITE_API_URL=http://localhost:5000`, then run `npm run dev`. Open the URL Vite prints. `VITE_` variables are public: never place secrets there.

For an empty development database, register an account. An operator can promote that specific local account to `admin` through MongoDB Compass, then sign in again and create products using the admin page. No public endpoint grants admin rights. Do not share production admin credentials.

## Testing and commands

| Directory | Command | Purpose |
| --- | --- | --- |
| server | `npm test` | Automated tests |
| server | `npm start` | Start API |
| server | `npm run dev` | API with file watching |
| client | `npm run dev` | React development server |
| client | `npm run build` | Production bundle |
| client | `npm run lint` | ESLint checks |
| either | `npm audit` | Known dependency advisories |

See [testing notes](docs/TESTING.md) for actual coverage and [demo walkthrough](docs/DEMO.md). A passing build does not prove every workflow works.

## API

| Endpoints | Access |
| --- | --- |
| POST `/api/auth/register`, POST `/api/auth/login` | Public, rate-limited |
| GET `/api/auth/profile` | Signed-in user |
| GET `/api/products`, GET `/api/products/:id` | Public |
| POST `/api/products`, PUT/DELETE `/api/products/:id` | Admin |
| GET `/api/cart`, POST `/api/cart/add`, PUT `/api/cart/update` | Current user |
| DELETE `/api/cart/remove/:itemId`, DELETE `/api/cart/clear` | Current user |
| POST `/api/orders`, GET `/api/orders/my-orders` | Current user |
| GET `/api/orders/:id` | Owner or admin |
| GET `/api/orders`, PUT `/api/orders/:id/status` | Admin |
| POST `/api/tryon/upload-photo` | Signed-in user; multipart `photo` |
| POST `/api/faltryon/generate` | Signed-in user |

Protected calls use `Authorization: Bearer <token>`. Product uploads use multipart field `image`.

## Deployment

Render uses root directory `server`, build command `npm install`, and start command `node index.js`. Configure environment values in Render; `.env` is not committed. Vercel builds `client` with `VITE_API_URL` set to the API origin. Backend CORS must allow the exact frontend origin. Separate frontend hosting needs its own security headers.

## Known limitations

- No card payments, fulfillment integration, checkout transaction, stock reservation or idempotency handling.
- Tokens remain in browser storage; XSS could expose them.
- Rate limits are process-local and need a shared store for multiple instances.
- Photos use public Cloudinary URLs; private media access and retention remain future work.
- Full external AI/camera workflows need manual verification.
- Some schema errors return generic 500 responses; errors are not fully uniform.
- Credentials previously entered Git history. The deployed JWT secret was rotated; other provider credentials still need rotation. See [security audit](SECURITY_AUDIT.md).

## AI development experience

This is an existing project improved for the Frigga Cloud assessment. Codex assisted with earlier security/deployment work and assessment preparation. Actual Code0 tasks, findings and independent checks are documented in [Code0 activity record](docs/CODE0_ACTIVITY.md); earlier Codex work is not attributed to Code0. The candidate should personally run the demo and explain each component before submission.

Older troubleshooting files, including README_LEGACY.md, contain superseded claims. This README and the audit report state the current scope.
