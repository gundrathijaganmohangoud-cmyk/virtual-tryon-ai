# Testing record

## Automated verification

Run `npm test` from server/. Six tests passed on December 18, 2026:

- Owner can read their order.
- A different user receives 404 without order data.
- Admin can read another user's order.
- Ordinary users cannot list all orders or update order status.
- Checkout ignores a client-supplied total and Paid status.
- Security smoke checks cover anonymous access, CORS, headers, dotfiles, query-operator input and weak registration passwords.

Order tests use real Express middleware, JWT signing/verification and HTTP requests, with mocked Mongoose methods. They require no production database or provider calls. They are not database-integration tests. The smoke test likewise exercises failures before database access.

`npm run build` from client/ passed. `npm run lint` reported 15 errors and two warnings in existing code, including context exports, effect state updates, functions referenced before declaration and unused variables. Lint is not claimed to pass.

## Manual checks still needed

- Fresh-clone setup against a disposable development database.
- Successful registration/login, persistence after restart and duplicate-email behavior.
- Cart CRUD and checkout through the browser; shipping-address validation.
- Cross-user order access against actual MongoDB documents.
- Admin product upload/update/delete and order status changes.
- Password boundaries (11/12 characters, 72/73 UTF-8 bytes, mismatch).
- AI provider generation, camera behavior and mobile layouts.

Use dummy test data and a dedicated test database. Do not use production customer records as fixtures. Record actual failures and fixes rather than marking unperformed checks as passed.
