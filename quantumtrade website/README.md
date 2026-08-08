# QuantumTrade — Full Backend (all 14 modules, working demo)

A single Express app implementing every endpoint across all 14
QuantumTrade panels, tested end-to-end. In-memory data — swap for
Postgres (see `database-schema.sql`) before production use.

## Run it

```bash
npm install
npm start
```
Server starts on `http://localhost:4000`. Demo login:
`vashim@example.com` / `demo123`

## What's covered (all tested and working)

| Module | Endpoints |
|---|---|
| Auth | signup, login, `/users/me` |
| Copy Trading | traders list/filter, start/pause/stop copy |
| Wallet | balance, transactions, deposit, withdraw, payment methods |
| KYC | personal info submission, document upload (multipart) |
| Referral & Affiliate | referral summary, network, earnings |
| Leaderboard | ranked traders |
| EA Marketplace | list/filter, install |
| Trade Signals | list, execute, notification prefs |
| Risk Alerts | summary, alert log, rules (get/patch) |
| Multi-Account Manager | client accounts, allocation settings |
| Learning Academy | module path, complete module (awards XP), badges |
| Community | channels, messages (get/post) |
| Support Tickets | list/filter, create |
| Portfolio Analytics / Tax | KPIs, equity curve, income summary |

## Quick test sequence

```bash
# 1. Log in
TOKEN=$(curl -s -X POST http://localhost:4000/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"vashim@example.com","password":"demo123"}' | jq -r .token)

# 2. Try any endpoint
curl http://localhost:4000/v1/wallet/balance -H "Authorization: Bearer $TOKEN"
curl http://localhost:4000/v1/eas -H "Authorization: Bearer $TOKEN"
curl http://localhost:4000/v1/risk/summary -H "Authorization: Bearer $TOKEN"

# 3. Try a write action
curl -X POST http://localhost:4000/v1/copies \
  -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"trader_id":"t1","mode":"proportional","multiplier":1.5,"max_risk_pct":3}'
```

## What's real vs. mocked

| Real | Mocked |
|---|---|
| Full Express routing + JWT auth across all 14 modules | MT5 price feeds, trade execution (no broker connected) |
| Request validation, error handling, multipart file upload | Trader stats, EA performance numbers (hardcoded) |
| In-memory referential integrity (referrals, copies, tickets) | Payment gateway (deposit/withdraw just move numbers, no real money) |

## Next steps to production

1. **Database:** swap every in-memory array/object for queries against
   `database-schema.sql`'s tables — the shape of the data already matches.
2. **MT5 bridge:** see `mt5-bridge-integration-plan.md` — replace trader
   stats and copy-trade execution with real MetaApi.cloud calls.
3. **Payment gateway:** see `payment-gateway-integration-guide.md` — replace
   the deposit/withdraw handlers with real Razorpay order creation + webhooks.
4. **File storage:** KYC document upload currently discards the file after
   reading size/mimetype — wire `multer` to upload to S3/Cloudflare R2 instead
   of memory storage.
5. **Notifications:** see `notification-infrastructure-guide.md` — call
   the `notify()` dispatcher from the relevant routes (new signal, KYC
   status change, withdrawal completed, ticket reply).
6. **Testing:** see `testing-qa-plan.md` for the structured path from here
   to safe-with-real-money.

## Connecting the frontend

See `frontend-backend-wiring-guide.md` for the exact `fetch()` pattern to
replace each panel's mock data with calls to this backend.
