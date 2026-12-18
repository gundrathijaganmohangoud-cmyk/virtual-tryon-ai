# Code0 development activities — December 18, 2026

Tool: Frigga CodeZero VS Code extension, using OpenRouter Auto (free). Session title: `Orient in virtual try-on repo`.

The initial request failed because OpenRouter was not connected. After connection, Code0 read the repository. A subsequent focused prompt requested three read-only activities, using source-file tools without reading environment secrets or running commands. Code0 completed the review after 15 tool calls. The activities below are actual review work, not claims that Code0 originally built this project.

## 1. Understand the login flow

Prompt: Trace login from Login.jsx through AuthContext/Axios, auth routes/controller, authentication middleware and User.js; explain password hashing and JWT checks using current files.

Code0 described bcrypt hashing at cost 12, bcrypt comparison, token creation, client token storage and Axios authorization headers, and HS256 verification.

Independent check: Codex separately read Login.jsx, AuthContext.jsx, api/axios.js, authController.js, authMiddleware.js and User.js. The main flow matched. Code0's displayed signing example included an explicit `algorithm: 'HS256'` option; the actual signer relies on the library default, while verification explicitly restricts HS256. Line references were not treated as authoritative.

Outcome: confirmed the implementation flow and documented the distinction between signing and verification. No claim of a completed real-database login test is made.

## 2. Review order access and design regression tests

Prompt: Review orders.js for owner, different-user and admin access, and propose exact HTTP regression cases.

Code0 identified owner-scoped reads, admin access, non-owner 404 responses and forbidden non-admin status updates. It proposed owner, non-owner, admin and anonymous test cases.

Independent check: Codex inspected the route filters and role middleware, then implemented server/test/order-access.test.js. Tests cover owner 200, non-owner 404, admin 200, ordinary-user 403 for list/status updates, and server-controlled totals/payment status. Existing smoke tests cover anonymous access.

Outcome: all six test cases across both files passed. These are HTTP tests with mocked model methods for order scenarios; they do not prove MongoDB persistence or transaction behavior.

## 3. Compare frontend and backend registration rules

Prompt: Compare Register.jsx validation with authController.js and propose the smallest correction.

Code0 correctly identified a six-character frontend minimum versus a twelve-character backend minimum. It suggested changing the client threshold to twelve. It also suggested confirmation could be removed because the server does not validate confirmation.

Independent check: Codex read both files and confirmed the mismatch and the backend's 72 UTF-8-byte limit. The client threshold, placeholder and HTML minimum were updated; a TextEncoder byte-length check was added. Password confirmation was retained because it catches user typing mistakes, independent of backend validation.

Outcome: the client now communicates the backend password constraints. The production build passed after the change. Full browser boundary testing remains on the manual checklist.

## Attribution and remaining personal verification

The user initiated Code0 use; Codex operated the focused review prompt, checked its output, implemented the accepted changes and ran the recorded commands. Earlier security work and the Render deployment repair were performed with Codex, not Code0. The candidate must personally review these files, run the workflows and be able to explain the implementation. These automated checks must not be represented as checks personally performed by the candidate.
