# Deploying to Railway

This app is a single background worker (the Telegram bot, long-polling) plus Postgres and
Redis. No web server, no exposed port, no dashboard to configure.

## 1. Push to GitHub, create the Railway project

1. Push this folder to a GitHub repo.
2. railway.app → **New Project** → **Deploy from GitHub repo** → select it.
3. Railway detects `Dockerfile` + `railway.json` and uses the Dockerfile builder.

## 2. Add Postgres

**+ New** → **Database** → **Add PostgreSQL**. Railway exposes `DATABASE_URL` on that plugin.

## 3. Add Redis

**+ New** → **Database** → **Add Redis**. Railway exposes `REDIS_URL` on that plugin.

## 4. Set your app service's Variables

Open your app service → **Variables** → add:

| Variable | Value |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `REDIS_URL` | `${{Redis.REDIS_URL}}` |
| `BOT_TOKEN` | your BotFather token |
| `ADMIN_TELEGRAM_IDS` | your numeric Telegram ID(s), comma-separated |
| `SUPPORT_USERNAME` | e.g. `@StakeDXSupport` |
| `WALLET_TRC20` | your TRC20 wallet address |
| `WALLET_ERC20` | your ERC20 wallet address |
| `MIN_USDT` | `10` |
| `MAX_USDT` | `0` |
| `ORDER_PREFIX` | `SDX` |
| `NODE_ENV` | `production` |
| `BOT_WEBHOOK_URL` | leave empty |

That's the complete list — there's no `JWT_SECRET`, no `PORT` to worry about, nothing API-related,
since the whole app is just the bot talking to Telegram + Postgres + Redis.

Type `${{Postgres.DATABASE_URL}}` and `${{Redis.REDIS_URL}}` literally — that's Railway's
variable-reference syntax, not a placeholder for you to replace.

## 5. Deploy

Save the variables — Railway redeploys automatically. On startup it runs:
```
npx prisma db push --accept-data-loss --skip-generate && node src/index.js
```
`db push` syncs your schema straight to the database (no migration files needed). Watch
**Deploy Logs** — you should see `"Your database is now in sync..."` followed by
`"[bot] launched via long polling"`. No "Failed" badge, no health check to fail (there's nothing
listening on a port, which is fine — this is a worker service, not a web service).

## 6. Seed the database (one-time)

```bash
npm i -g @railway/cli   # if you don't have it
railway login
railway link            # pick this project
railway run npm run seed
```

This creates the default rate tiers. There's no admin account to seed — admin access is just
your Telegram ID being in `ADMIN_TELEGRAM_IDS`.

## 7. Test it

DM your bot on Telegram:
- `/start` as a regular user → captcha → main menu → try "Sell USDT"
- `/admin` as an admin account → the admin panel should open with Stats/Orders/Rates/Promo/Export buttons

## 8. Logs & backups

- Logs: Railway **Deployments** → **View Logs**.
- `scripts/backup.sh` writes to the container's ephemeral filesystem — add a Railway Volume for
  `/app/backups`, or point the script's commented `aws s3 cp` line at real object storage.

## Notes

- `docker-compose.yml` is for **local development only** — Railway ignores it.
- Since there's no HTTP server, Railway won't show a public URL for this service, and that's
  expected — the bot talks to Telegram's servers directly, not the other way around.
