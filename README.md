# Nuqta ATM — Full-Stack Web App (Node.js + Express + SQLite + Vanilla JS)

A browser-based ATM System: physical-kiosk-styled frontend (card insert
animation, keypad PIN entry, numbered menu buttons like a real ATM) backed
by a proper Node.js/Express API with JWT auth and a SQLite database.

No PostgreSQL install needed — the database is a single file
(`database.sqlite`) created automatically the first time you run it.

## Project structure

```
atm-web/
├── backend/
│   ├── package.json
│   ├── .env                     # PORT, JWT secret
│   └── src/
│       ├── server.js             # entry point
│       ├── app.js                # express app + serves the frontend
│       ├── config/database.js    # SQLite connection
│       ├── models/                # Sequelize models (Customer, Account, Card, Transaction)
│       ├── domain/                # plain OOP classes: AccountRules (Savings/Current),
│       │                            CashDispenser (denomination logic), exceptions
│       ├── services/              # business logic (authService, accountService)
│       ├── controllers/           # request handlers
│       ├── routes/                # /api/auth, /api/account
│       ├── middleware/            # JWT auth guard, error handler
│       └── seed.js                # creates demo customer/accounts/cards
└── frontend/
    ├── index.html                 # login (card insert + PIN keypad)
    ├── dashboard.html             # ATM menu screen
    ├── css/style.css
    └── js/ (api.js, login.js, dashboard.js)
```

## How to run (Windows / Mac / Linux — same steps)

1. Open a terminal (Command Prompt / PowerShell / Terminal) in the
   `backend` folder:
   ```
   cd atm-web/backend
   ```
2. Install dependencies (only needed once):
   ```
   npm install
   ```
3. Seed demo data (only needed once, or whenever you want to reset):
   ```
   npm run seed
   ```
4. Start the server:
   ```
   npm start
   ```
5. Open your browser at **http://localhost:5000** — the frontend is
   served directly by the backend, so you don't need a second server.

## Demo login

- Card: `CARD-0001` → Savings Account `10002345` (Rs. 75,000)
- Card: `CARD-0002` → Current Account `10002999` (Rs. 20,000)
- PIN (both cards): `1234`

Both cards belong to the **same demo customer**, who owns both accounts —
after logging in with either card you can switch between accounts from
the menu (option 7).

## What's implemented

- JWT-based authentication; 3 wrong PIN attempts auto-**blocks** the card.
- Deposit, Withdraw (with real note-denomination dispensing logic —
  a backtracking search over the ATM's note inventory), Transfer (creates
  a linked debit + credit transaction), Change PIN, Mini Statement.
- SavingsAccount vs CurrentAccount business rules implemented as a real
  OOP hierarchy (`backend/src/domain/AccountRules.js`) — polymorphic
  `calculateWithdrawalLimit()` / `lowestAllowedBalance()`.
- Custom error classes for every failure case (blocked card, insufficient
  balance, daily limit exceeded, ATM out of cash, bad denominations, etc.)
  mapped to proper HTTP status codes.
- Daily withdrawal/transfer limits tracked per card, auto-reset on a new day.
- Transaction fees: Rs. 50 withdrawal, Rs. 100 transfer.

## Notes

- The ATM's physical cash tray (`CashDispenser`) is in-memory and resets
  when the server restarts — this mirrors how a real ATM's note trays
  are separate from the bank's core ledger.
- `database.sqlite` and `node_modules/` are git-ignored — don't commit them.

## Deploying to Vercel (free, no card required)

Vercel is serverless, so SQLite (a file-based database) doesn't work there --
the code automatically switches to Postgres when a `DATABASE_URL` is set.

1. **Create a free Postgres database on [neon.tech](https://neon.tech)**
   (no credit card needed). Copy the connection string it gives you
   (starts with `postgresql://...`).
2. Push this project to GitHub.
3. On [vercel.com](https://vercel.com), sign up with GitHub -> **Add New
   Project** -> import your repo.
4. In **Environment Variables**, add:
   - `DATABASE_URL` -> paste the Neon connection string
   - `JWT_SECRET` -> any random string
   - `JWT_EXPIRES_IN` -> `30m`
5. Deploy. Vercel builds `api/index.js` as a serverless function (it wraps
   the same Express app) and serves everything in `frontend/` as static files.
6. **Seed the database once**, from your own computer:
   ```
   cd backend
   set DATABASE_URL=your-neon-connection-string   (Windows: use `set`; Mac/Linux: use `export`)
   npm run seed
   ```
   This runs the seed script against your live Neon database over the network.
7. Visit your `*.vercel.app` URL -- login with `CARD-0001` / PIN `1234`.
