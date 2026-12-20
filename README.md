# Home Automation Management System

A university project for CENG 475 to manage home automation.

## Prerequisites

- Node.js 20.13.1 or newer compatible with Vite 6, and npm

## Installation

Install dependencies for each application:

```sh
cd server
npm install
cd ../client
npm install
```

## Database setup

From the `server` directory, run `npm run db:init` to create the local SQLite database and schema, then `npm run db:seed` to add the four device types. Both commands can be repeated; seeding does not duplicate types. The server also initializes the schema on startup. Data is stored locally in `server/data/home-automation.sqlite` and is ignored by Git. The SQLite driver uses a native Node.js addon; installation may require a compatible prebuilt binary or build tools.

See [shared contracts](docs/contracts.md) for the planned data and API conventions.

## Development

In separate terminals, run:

```sh
cd server
npm run dev
```

```sh
cd client
npm run dev
```

Open http://localhost:5173. Vite proxies `/api` requests to the Express server at http://localhost:5000. Register or log in to access the dashboard. Accounts receive the HOMEOWNER role. Sessions persist across refreshes and can be ended with Logout.

Devices, rules and notifications are stored in SQLite per user. Devices are simulations: actions update stored state and do not control physical equipment. Enabled daily TIME rules use the browser IANA timezone captured when the rule is created; EVENT rules trigger on a motion sensor transition from clear to detected. The server checks schedules every five seconds. A scheduled minute missed while the server is offline is skipped; it is not replayed on restart. A repeated local time during daylight-saving fall-back runs once per local date and configured time, and a nonexistent spring-forward time is skipped. Run authentication tests with `npm test` in `server` and integration tests with `npm test` in `client`. For deployment, set `NODE_ENV=production` and `APP_ORIGIN` to the exact public HTTPS origin (for example, `https://example.com`); HTTPS is required for secure session cookies. Serve the client and API on the same origin. Authentication sessions expire after seven days. Existing `USER` roles are migrated to `HOMEOWNER` at database initialization; back up an existing database before upgrading.

To build the frontend for production, run `npm run build` in `client`. To run the backend without nodemon, use `npm start` in `server`.

To provision an administrator, first register the account normally, then run `npm run admin:promote -- user@example.com` from `server` on the machine hosting the SQLite database. Replace the example address with the existing account's email. This local command grants ADMIN access; registration itself always creates HOMEOWNER accounts. Protect shell and database access, since an administrator can view registered users and activity logs.

## Contributors

- Bejan
- Melike
- İbrahim
