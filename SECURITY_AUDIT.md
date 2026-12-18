# Security audit ? 2026-12-18

Scope: local checkout of origin gundrathijaganmohangoud-cmyk/virtual-tryon-ai; 51 locally available commits. No remote push, deployment, database access, or history rewrite performed. This is a code review and hardening pass, not a guarantee of security or a live penetration test.

## Findings and changes

- CRITICAL: server/.env and client/.env tracked in Git. Server variables include database credentials, JWT secret, Cloudinary credentials and HF_TOKEN; frontend includes VITE_FAL_KEY. Removed env files from the index while preserving local configuration; removed the frontend key, added blank templates and broader ignore rules. Previously built bundles and history may still expose credentials.
- HIGH: authenticated users could read any order by ID, including shipping details. Single-order query now scopes to the current user unless their database role is admin.
- HIGH: clients could submit paymentStatus=Paid; frontend simulated card processing. Server always creates pending orders and accepts only COD; card selection disabled pending a real server-verified payment integration.
- HIGH: arbitrary image URLs enabled SSRF and unbounded downloads. Inputs now require HTTPS Cloudinary image/upload URLs in the configured account. Downloads reject redirects, have body timeouts and a 5 MB streaming limit. Provider results restricted to the expected HF origin or permitted Cloudinary origin.
- HIGH: missing input validation permitted query operators, regex abuse and invalid quantities. Reject dangerous object keys, validate authentication field types/lengths, escape search regex, cap results and quantities, check products exist. Product updates use a field allowlist and schema validators; order status updates run validators.
- HIGH: exposed diagnostic routes disclosed token prefixes and provider details. Diagnostics require authentication plus admin role; token preview/log removed and error responses reduced.
- HIGH: no abuse controls. Added per-IP API, authentication and AI/upload rate limits, 32 KB JSON limit, and 5 MB upload limits with image MIME filtering. Cloudinary decodes supported image formats.
- MEDIUM: permissive credentialed CORS. Replaced with exact configurable origin list, no cookie credentials. CORS is not an authorization mechanism.
- MEDIUM: missing browser security headers. Added Helmet with CSP, frame and MIME protections; disabled Express fingerprinting; dot paths denied and generic error handler installed.
- MEDIUM: weak password policy and excessive password retrieval. Existing bcrypt cost 12 retained; new registrations require 12 characters and at most 72 UTF-8 bytes; password hashes excluded by default. JWT verification restricted to HS256; default expiry shortened to one hour, startup requires a 32-byte secret. Existing JWT_EXPIRES_IN configuration overrides the default.
- MEDIUM: admin UI accessible without a route gate. Added gate; API authorization still uses current database role. Hiding a URL cannot secure it.
- HIGH: dependency advisories. Updated packages/locks, migrated off multer-storage-cloudinary to Cloudinary 2 upload streams, removed nodemon in favor of native watch, removed unused express-fileupload, node-fetch, fal client, camera/drawing utilities. Both npm audits report zero known vulnerabilities at validation time.
- Repository hygiene: removed tracked node_modules from the index, leaving local installed files available. This accounts for the large staged deletion count.

## History and secrets

Scanned locally available history for env paths and credential patterns without printing values. Matches occurred in server/.env, historical server/.env.example, AI_SERVICE_TROUBLESHOOTING.md, COMPLETE_AUDIT_CHECKLIST.md and ENV_SETUP.md. Pattern matches may include examples; current matching documentation values were redacted. This is not an exhaustive secret-detector scan and does not cover unreachable objects or remote-only refs.

Rotate MongoDB credentials, JWT_SECRET, Cloudinary API secret/key, Hugging Face token and the exposed Fal key at their providers. Rotate JWT secret to invalidate existing sessions. Update deployment secrets and rebuild frontend assets. Purging history requires coordinated history rewriting and cannot revoke credentials already copied.

## Remaining work and limits

- Configure NODE_ENV=production, HTTPS, exact CORS_ORIGINS, a random JWT_SECRET and JWT_EXPIRES_IN=1h at the host. Separate frontend hosting needs its own headers; Express headers only cover Express responses. Verify CSP against the deployed MediaPipe camera workflow.
- Rate limits are process-local. Multi-instance hosting needs a shared store and verified proxy configuration; current conservative configuration does not trust forwarded client IPs.
- MongoDB network allowlists, TLS, least-privileged service credentials, backups and current admin accounts require infrastructure access to verify. No production database was contacted.
- Bearer tokens remain in browser storage and are exposed if XSS occurs. React escaping is retained; no raw HTML injection sink found. A cookie/session migration requires deployment topology and CSRF design.
- Uploads are public Cloudinary URLs; private user-photo storage/retention and access-controlled AI inputs require a broader media ownership design. AI processing concurrency/provider quotas still require operational controls.
- Checkout is not transactional: concurrent orders, stock reservation and cart concurrency need a separate transaction/idempotency implementation. No real card payment support exists.
- Validation is strengthened but not a complete schema migration for every form. Provider end-to-end behavior, authenticated database ownership tests and full browser flows remain unverified.

## Validation

Passed Node syntax checks for server source; security smoke test covers unauthenticated orders/diagnostics, CORS, headers, hidden env paths, operator injection and weak registration passwords. Client production build passed. npm audit reports zero for client and server. No live provider calls or database integration tests performed.

Reference: https://expressjs.com/en/advanced/best-practice-security/
