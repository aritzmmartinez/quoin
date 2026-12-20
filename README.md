<p align="center">
  <img src="docs/logo.png" width="72" height="72" alt="">
</p>

<h1 align="center">Quoin</h1>

<p align="center">
An open-source portfolio tracker: allocation analysis, true look-through exposure, and tax support. Self-hosted, so your data never leaves your machine.
</p>

<p align="center">
  <a href="https://github.com/aritzmmartinez/quoin/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/aritzmmartinez/quoin/ci.yml?branch=main&logo=github&label=CI" alt="CI status"></a>
  <a href="CHANGELOG.md"><img src="https://img.shields.io/github/package-json/v/aritzmmartinez/quoin?label=version&color=blue" alt="Version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/aritzmmartinez/quoin?color=blue" alt="AGPL-3.0 licence"></a>
</p>

<p align="center">
  <a href="#why">Why</a>
  ·
  <a href="#getting-started">Getting started</a>
  ·
  <a href="#roadmap">Roadmap</a>
</p>

---

Quoin tracks a buy-and-hold portfolio (broad-index ETFs plus a few single
names): allocation analysis, true look-through exposure, and support for
Spanish income tax, the foral regimes of Bizkaia, Gipuzkoa, Álava and Navarre and
régimen común, that
off-the-shelf trackers ignore. It's not built for trading. It's built to understand a portfolio, and it doubles as a
learning project.

![Quoin — Summary screen](docs/summary_dark_en.png)

> **Status: actively built.** A broker CSV goes from file to valued,
> look-through position inside the app: fund compositions are matched by
> canonical identity, not by name, so a holding counts once whether you bought
> it directly or it arrived inside an index. Returns are time-weighted and
> money-weighted, adjustable to today's purchasing power. Realised gains follow
> the tax residence's rules, _foral_ (Bizkaia, Gipuzkoa, Álava, Navarre) or régimen común
> (FIFO, updating coefficients, wash-sale rule, loss carryforward, the savings base and its quota), as a separate projection from the
> portfolio's average-cost view.

## Why

Existing trackers do charts and dividends well, but none of them:

- model **Spanish IRPF, foral (Bizkaia, Gipuzkoa, Álava, Navarre) and común** — FIFO by lot,
  the Basque updating coefficients, the short-term
  repurchase exclusion, four-year loss carryforward, the savings base with its two pools —
  as a projection kept separate from the portfolio's average-cost view;
- compute **true look-through exposure** — your real single-name weight counting holdings
  inside each ETF, not just direct positions;
- stay **local-first and self-hosted** with zero recurring cost, so the data you own
  actually stays yours and survives a broker or country change.

Quoin is built around an **immutable ledger** as the single source of truth: positions,
cost basis, P&L, allocation and look-through are all pure projections derived from it.

## Tech stack

React Router 8 (SSR) · React 19 · TypeScript (strict, with noUncheckedIndexedAccess) ·
Tailwind v4 · Hugeicons · Zod · Recharts · Papa Parse ·
Prisma 7 + SQLite (better-sqlite3 driver adapter) · decimal.js · Vitest · Docker.

## Getting started

### With Docker

Images for `linux/amd64` and `linux/arm64` are published on Docker Hub as
[`aritzmmartinez/quoin`](https://hub.docker.com/r/aritzmmartinez/quoin), one per release.

Docker Compose is the recommended way. Download [`compose.yaml`](compose.yaml) into an
empty folder, create a `backups` folder beside it, and start Quoin from there:

```bash
mkdir backups
docker compose up -d
```

Then open http://localhost:3000 and bring in your trades with **Import trades** on the
Portfolio screen: drop the CSV export from Trade Republic or Kraken (Kraken: every asset
bought or sold against fiat, and swaps between crypto assets), exactly as you downloaded it, and the wizard
takes it through symbols, prices and a summary. The broker is detected from the file's
columns. Importing the same file again adds nothing.

A `.env` file beside `compose.yaml` changes what it sets up without editing it:
`QUOIN_WEB_PORT` (3000), `QUOIN_SYNC_PORT` (3443), `QUOIN_SYNC_IP`, `QUOIN_DATA_VOLUME`
(`quoin_quoin-data`) and `OPENFIGI_API_KEY`.

- **The web port answers on this computer only** (`127.0.0.1`). Quoin has no login:
  publishing it on every interface puts your portfolio on your network, or on the internet
  if the machine is exposed. Keep the `127.0.0.1:` in `compose.yaml`, and in `-p` with
  `docker run`.
- **The ledger lives in a volume**, never in the image. `docker compose down` keeps it;
  `docker compose down -v` deletes it.
- **Every start applies pending migrations.** When a new image brings migrations and a
  ledger already exists, it is backed up first. The first start takes a little longer,
  while it prepares the database.
- **Backups are kept outside the volume**, in `backups/` beside `compose.yaml`: those of
  each update, those you take by hand with `docker compose exec quoin db-backup`, and the
  phone's daily ones in `backups/sync/`. Losing the volume does not take them with it.
- **On Linux, create `backups` before the first `up` and give it to uid 1000**, the user
  the container runs as: `mkdir backups && sudo chown 1000:1000 backups`. A folder Docker
  creates for you belongs to root, the container cannot write to it, and an update that
  brings migrations then does not start, because it cannot back up first. Docker Desktop on
  Windows and macOS needs neither step.
- **OpenFIGI key:** add `OPENFIGI_API_KEY=…` to `.env` if you have one.
- **Opening it by a name other than localhost or an IP address**, a NAS's or a reverse
  proxy's, needs `QUOIN_ALLOWED_HOSTS`: add `- QUOIN_ALLOWED_HOSTS=nas.local` under
  `environment:` in `compose.yaml`, and see
  [Opening it from another machine](#opening-it-from-another-machine). `QUOIN_HOST` is not
  needed in Docker: the image listens on every interface inside the container, and the
  published ports decide what reaches it.
- **Choose your tax residence** in **Settings → Tax** before you import, if it is not
  Bizkaia: Bizkaia, Gipuzkoa, Álava, Navarra, Régimen común (mainland, Balearic Islands,
  Ceuta and Melilla) or Canarias. It decides the tax rules and the zone every day and fiscal year is read in, and
  changing it later recalculates nothing already stored.

Everything else runs from the app's screens. Apart from `db-backup`, the CLI commands
below are not in the image: with Docker, the wizard is the way to import. The sync port is
explained in [Syncing with the phone](#syncing-with-the-phone).

**With `docker run`** instead of Compose:

```powershell
docker run -d --name quoin -p 127.0.0.1:3000:3000 -v quoin-data:/app/data --restart unless-stopped aritzmmartinez/quoin:latest
```

The ledger is in the `quoin-data` volume and the backups too, in `data/backups/`. Back up
with `docker exec quoin db-backup` and copy the snapshots off the volume:
`docker cp quoin:/app/data/backups ./quoin-backups`. Pass the OpenFIGI key and other
names with `-e OPENFIGI_API_KEY=…` and `-e QUOIN_ALLOWED_HOSTS=…`.

**Moving from `docker run` to Compose** keeps the same ledger. Compose names its own
volume `quoin_quoin-data`; the one `docker run` created is `quoin-data`, and Compose is
told to use that one as it is. In the folder with `compose.yaml` and `backups` (on Linux,
owned by uid 1000 as above):

1. Copy the snapshots out of the volume, because `backups/` takes the place of
   `data/backups/` and hides what is there: `docker cp quoin:/app/data/backups/. ./backups`.
   On Linux, then `sudo chown -R 1000:1000 backups`.
2. Remove the old container: `docker rm -f quoin`. The volume stays.
3. Create `compose.override.yaml` beside `compose.yaml`. Compose reads it on its own, and
   `data` is the same key `compose.yaml` gives the volume:

   ```yaml
   volumes:
     data:
       name: quoin-data
       external: true
   ```

4. `docker compose up -d`.

An `external` volume belongs to you, not to Compose: Compose never creates it and never
deletes it, not even with `docker compose down -v`. If `up` says it cannot find
`quoin-data`, check the name with `docker volume ls` before anything else: Compose does
not create an external volume, so it refuses rather than start on an empty one. Deleting
it is `docker volume rm quoin-data`, and only that.

### From source

Requirements: Node.js 24+ and pnpm.

```bash
cp .env.example .env    # DATABASE_URL -> data/quoin.sqlite
pnpm install            # builds better-sqlite3 + generates the Prisma client
pnpm run db:deploy      # creates the database and applies every migration
pnpm run dev            # http://localhost:5173
```

Then open the app and import your trades with **Import trades** on the Portfolio screen,
as in the Docker section above: the wizard reads the broker export, maps symbols and
fetches prices without the terminal. Symbols can be assigned or changed later in the
Symbol column of **Instruments**, which also downloads an instrument's history again or
rebuilds every history at once.

The same work, and everything around it, is also available from the command line:

```bash
pnpm ingest --broker=trade-republic path/to/export.csv   # CSV -> ledger (idempotent)
pnpm ingest --broker=kraken path/to/ledgers.csv
pnpm prices:map <ISIN> <SYMBOL> [range]   # set a symbol (VWCE.DE on Yahoo, BTC/EUR on Kraken) and replace the history
pnpm prices:sync                  # fill missing daily closes and store today’s quote, one price per day
pnpm prices:backfill [ISIN] [1y|2y|5y|10y|max]   # daily price history (default 5y)
pnpm prices:rebuild [ISIN]        # download every mapped history again, daily
pnpm exposure:map                 # list how every instrument resolves for look-through
pnpm exposure:map <ISIN> <KIND> [LEAF]           # e.g. XS00TEST0003 COMMODITY XAU
pnpm identity:resolve             # give holdings a canonical id so duplicates merge
pnpm identity:resolve --report    # what merged, and what is still ambiguous
pnpm ipc:sync                     # INE consumer price index (national + Bizkaia)
pnpm target:set [<file>]          # show, or record a version of, the savings plan
pnpm sync:export <file>.quoin.json        # this database's user state, for another device
pnpm sync:import <file>.quoin.json [--dry-run]       # merge another device's export into this one
```

`ingest`, `prices:sync` and `prices:backfill` do the same work as the import wizard
(`prices:sync` is also **Refresh prices** on Portfolio),
`prices:map` and `prices:rebuild` the same as the Symbol column and **Rebuild all
histories** on Instruments, and `ipc:sync` the same as the button in the IPC notice on
Summary. Only `prices:map --clear` has no button.

Fund compositions are imported from the **Instruments** screen: drop the issuer's
holdings CSV onto the fund's row. One parser handles every issuer — the weight column
is found by being the one that adds up to about 100, so it survives a different
language, layout or number format without a rule per provider. There is no command
for it on purpose.

`sync:export` and `sync:import` keep two installations in step through a file: the
ledger, instruments and what you set on them, savings-plan versions, fund compositions,
identities and settings. Prices, rates and the CPI are not in it; the import downloads
what a new symbol or currency needs. A field changed on both sides, or a ledger entry
that differs, is a conflict: nothing is written and each one is listed. Into the live
ledger, a verified backup is taken first. The file holds your portfolio, so its name
must end in `.quoin.json`, which git and the Docker build ignore.

Quote symbols and exposure classifications live only in your local database (never in
the repo), so a public clone never discloses your holdings. A symbol quoted in another
currency is accepted as long as the European Central Bank publishes reference rates for
it, and is valued in euros at that rate. Use the exchange ticker, not the ISIN: Yahoo
answers `<ISIN>.SG` with a current price but no daily history.

Stocks and funds are priced by Yahoo Finance, crypto assets by Kraken's public market
data (Market Data: Kraken). The symbol says which: a Kraken pair is written
`BASE/QUOTE`, such as `BTC/EUR`, and a Yahoo symbol never has a `/`. The import wizard
suggests the euro pair of each crypto asset, or the dollar pair where Kraken has none
(`USDG/USD`, valued at the ECB rate). A crypto asset mapped to Yahoo before 0.17.0
keeps its symbol until you change it in the Symbol column of **Instruments**, one at a
time, or with `prices:map <CODE> <CODE>/EUR`. Each price request tells Kraken, like
Yahoo, which pair you hold.

Kraken serves only the last 720 daily candles, about two years. Changing a symbol to a
Kraken pair replaces the whole history, so anything older is gone; later downloads of
the same pair keep what is already stored. When an instrument's prices start after its
first trade, nothing warns about it: today's value only needs the latest price and an
instrument's own returns use its trade prices, but the charts carry the last trade
price flat until the first close and then jump to it, the portfolio's time-weighted
return books that jump on the first day with a close instead of across the gap, and a
Kraken reward without a dollar value from that stretch cannot be valued on import.

The opportunity-cost screen replays every contribution into a benchmark ETF, `VWCE.DE`
by default. Pick another under _Benchmark index_ in `/settings` — the list offers
only instruments you have mapped to a symbol, in the import wizard or on Instruments,
with a price history in euros or in a currency the ECB publishes rates for.

Two databases, on purpose. `data/quoin.sqlite` is the ledger — real trades, and the only
thing here that cannot be regenerated. `data/dev.sqlite` is scratch: point `DATABASE_URL`
at it, run `pnpm db:seed` for a synthetic portfolio, and develop against that. Commands
that destroy data refuse to run against the ledger, and refuse just as firmly when they
cannot tell which database they have been handed. Take a snapshot with `pnpm db:backup`
before anything you have not done before.

`exposure:map` exists because brokers do not report what a fund actually is: Trade
Republic labels both equity ETFs and physical-gold ETCs as `FUND`, so an ETC arrives
indistinguishable from an index fund. Stocks and crypto resolve from their type
automatically; ETCs and bond funds need one command each, once.

`identity:resolve` exists because issuers disagree on what to publish. Some list an
ISIN, others only a ticker, and they hold hundreds of the same companies — so the same
business arrives as `US00TEST0005` from one fund and `ACME.US` from another and counts
twice. Both are mapped to a share-class FIGI via [OpenFIGI](https://www.openfigi.com/),
which links one share class across countries. Set `OPENFIGI_API_KEY` in `.env` for a
free and far higher rate limit; without one it still works, just slower. Anything that
cannot be resolved keeps its raw identity: it will not merge with its twin, but it
still appears with the right value.

Share classes are deliberately **not** merged. `GOOG` and `GOOGL`, or Berkshire A and
B, are separate securities with separate ISINs and separate prices; reporting them
apart is more correct than tidying them together.

Other scripts:

```bash
pnpm run typecheck      # react-router typegen + tsc
pnpm run lint           # eslint (includes the layer boundaries)
pnpm run build          # production build
pnpm run db:generate    # regenerate the Prisma client after a schema change
pnpm run db:migrate     # development only: create a migration; refuses the ledger
pnpm run db:studio      # Prisma Studio (GUI to inspect the data)
pnpm run db:backup      # VACUUM INTO data/backups/, keeping the last 30
pnpm run db:seed        # synthetic portfolio -> the scratch database
pnpm twr:explain        # audit the portfolio TWR chain link by link, worst first
pnpm tax:explain        # replay the residence's FIFO year by year, and the year's base and quota
pnpm projection:converge    # how much the projected range moves between seeds, per simulation count
pnpm test               # Vitest (pure domain / projection / mapper tests)
pnpm run test:integration   # migrations against a temporary SQLite database
```

### Opening it from another machine

Quoin has no login, so by default it answers only on the machine it runs on.

- **`pnpm start` listens on `127.0.0.1`.** Set `QUOIN_HOST` to listen elsewhere,
  `QUOIN_HOST=0.0.0.0` for every interface. `HOST` is ignored, so one exported by your
  shell cannot open it by accident. The image listens on every interface inside the
  container, and `-p` decides what reaches it.
- **Only localhost and IP addresses are answered.** Any other name in the address bar is
  refused with a 403 unless it is listed in `QUOIN_ALLOWED_HOSTS`, separated by commas,
  without a port: `QUOIN_ALLOWED_HOSTS=nas.local,quoin.example.org` (with Docker,
  `-e QUOIN_ALLOWED_HOSTS=…`). This is what stops a page on another site that points its
  own name at your computer from reading the portfolio.
- **Behind a reverse proxy**, list the name the proxy sends in `Host`. That is the public
  name with Caddy, or with nginx and `proxy_set_header Host $host`; nginx without it
  sends the upstream's, such as `quoin`. A refused request is logged with the host it
  carried, so the log says what to add.
- **Changes are refused from any other site**, whatever the address: a page open in
  another tab cannot write to Quoin.

Exposing it on your network puts the portfolio, with no login, in front of everyone who
can reach that address. It is your decision and your responsibility.

### Syncing with the phone

The mobile app keeps a copy of the portfolio and syncs it with this computer over the
local network, never through a server of anyone else's. Pair it from **Settings →
Devices**: scan the QR from the phone, check that the six digit code is the same on both
screens, and confirm. From then on each sync goes both ways: the phone brings what was
recorded on it, and takes everything else, prices included.

The sync has its own port, 3443 by default, served over HTTPS. The phone trusts the
computer's certificate by the fingerprint in the QR, so it needs no certificate
authority and no domain. Devices proposes this computer's address on the local network;
in Docker, which cannot see it, write it there once. The API the phone speaks is in
[`docs/sync-api.md`](docs/sync-api.md).

With Docker, the sync port is published on every interface: `compose.yaml` does it, and
with `docker run` it is one more `-p`:

```powershell
docker run -d --name quoin -p 127.0.0.1:3000:3000 -p 3443:3443 -v quoin-data:/app/data --restart unless-stopped aritzmmartinez/quoin:latest
```

In **Devices**, write the computer's address on the local network and the port published
on it: 3443, or your `QUOIN_SYNC_PORT`. That pair is what the QR carries; inside the
container the sync always listens on 3443, whatever the published port.

- **The port is open on every interface** of the computer, a VPN or a public one
  included, not only the local network.
- **On Linux, Docker adds its own firewall rules, which skip ufw**: a port ufw denies is
  open anyway.
- **It answers only paired phones.** The connection is TLS and the phone pins this
  computer's certificate by the fingerprint in the QR; every request carries the device's
  token; a pairing needs the code confirmed on this computer's screen; and nothing listens
  on the port until a phone is paired.
- **Never forward the port on your router.** The phone syncs over the local network, and
  nothing in it needs to reach Quoin from outside.

If you can reserve the computer's address in your router, publish the port on that
address only: `QUOIN_SYNC_IP=192.168.1.20` in `.env`, or `-p 192.168.1.20:3443:3443` with
`docker run`. If the address changes, the container needs the new one.

**On Windows, allow access on private networks only when Windows asks**, the first time
the port opens. If it never asked, or the phone cannot connect, open the port yourself
from PowerShell as administrator:

```powershell
New-NetFirewallRule -DisplayName "Quoin sync" -Direction Inbound -Protocol TCP -LocalPort 3443 -Profile Private -Action Allow
```

**Nothing asks on the computer once a phone is paired.** Its syncs apply as they arrive,
so a lost phone can write to the ledger until it is revoked. What stands in for a
confirmation:

- **Revoke** a phone in Devices. From then on every request it makes is refused, and to
  sync again it has to be paired as a new device.
- **A daily snapshot.** The first sync of each day that brings changes copies the
  database first into `data/backups/sync/`, keeping the last 14 days. It restores like
  any other backup: see [Restoring a backup](#restoring-a-backup).
- **The counts in Devices.** Each phone shows when it last synced, from which address,
  what that sync brought (entries, instruments, plans, compositions) and any download
  that failed after it.

**Each installation is one device for the sync.** Restoring a snapshot, here or on
another computer, gives the ledger a new identity on its next start (see
[Restoring a backup](#restoring-a-backup)). Copying the whole volume, or the whole
`data/` folder, copies the identity with it: Quoin cannot tell the copy from the
original, so the two computers sync as one device and each takes the other's changes
for its own. Keep only one of them running Quoin, or move the ledger by restoring a
snapshot on the new computer instead.

### Updating

With Docker Compose, from the folder with `compose.yaml`:

```bash
docker compose pull
```

```bash
docker compose up -d
```

Compose recreates the container on the new image; the volume, `backups/` and `.env` stay.

With `docker run`: pull the image, remove the container and run the same command again.

```bash
docker pull aritzmmartinez/quoin:latest
```

```bash
docker rm -f quoin
```

Then the same `docker run` as above, with the sync port if a phone is paired (see
_Syncing with the phone_). Either way:

- **Your data is in the volume, not the container.** Removing the container keeps it;
  the new one opens the same ledger.
- **A new image backs up before it migrates.** When it brings migrations and a ledger
  exists, it takes the same snapshot as `db-backup` into `data/backups/` first, and does
  not start if that backup fails.
- **Going back to an earlier version needs that backup.** An older image cannot open a
  database migrated by a newer one: see [Restoring a backup](#restoring-a-backup).
- **Update the phone and every other computer that syncs with this one together.** A
  device left on an older version keeps what it receives, but may not be able to read it
  (a residence other than Bizkaia, a Kraken symbol) until it is updated too.
- **A new tax residence applies from the moment it is saved.** Days already stored (when a
  plan took effect, the day of each price, the rate each operation was booked at) keep the
  old residence's zone; nothing is recalculated.
- **Read the _Upgrading_ notes** of each version you skip in the
  [CHANGELOG](CHANGELOG.md).

From source, pull the new version, then migrate:

```bash
pnpm install
pnpm run db:deploy      # backs up the ledger if a migration is pending, then applies it
```

`db:deploy` first prints the database it is about to migrate and whether it is the
ledger. When it is, and a migration is pending, it takes the same backup as `db:backup`
before migrating, and stops without migrating if that backup fails.

`db:migrate` refuses the ledger. It is `prisma migrate dev`, meant for writing
migrations: when it finds the schema out of step, it can offer to reset the database.

### Restoring a backup

Every snapshot is a complete copy of the ledger, and restoring one replaces the ledger
with it. They live in the volume: `data/backups/` holds those of `db-backup` and of each
update (`quoin-YYYYMMDD-HHMM.sqlite`, the last 30), and `data/backups/sync/` those taken
before a phone's sync (`quoin-sync-YYYY-MM-DD.sqlite`, the last 14 days). To list them:

```bash
docker run --rm -v quoin-data:/app/data --entrypoint ls aritzmmartinez/quoin:latest -l /app/data/backups /app/data/backups/sync
```

To restore one, stop the container, then, from a one-off container over the same volume,
delete the ledger's `quoin.sqlite-*` files and copy the chosen snapshot over the ledger.
Then start it again:

```bash
docker stop quoin
```

```bash
docker run --rm -v quoin-data:/app/data --entrypoint sh aritzmmartinez/quoin:latest -c "rm -f /app/data/quoin.sqlite-* && cp /app/data/backups/quoin-YYYYMMDD-HHMM.sqlite /app/data/quoin.sqlite"
```

```bash
docker start quoin
```

A `quoin.sqlite-journal` (or `-wal`) left beside the ledger belongs to the old file, and
SQLite would replay it over the restored copy: that is what the `rm` is for.

With Docker Compose, the snapshots are in `backups/` beside `compose.yaml`. Stop and start
with `docker compose stop` and `docker compose start`, and give the one-off containers the
volume, `quoin_quoin-data` (or your `QUOIN_DATA_VOLUME`, or `quoin-data` after moving from `docker run`), and that folder, from the same
place:

```bash
docker run --rm -v quoin_quoin-data:/app/data -v ./backups:/app/data/backups --entrypoint sh aritzmmartinez/quoin:latest -c "rm -f /app/data/quoin.sqlite-* && cp /app/data/backups/quoin-YYYYMMDD-HHMM.sqlite /app/data/quoin.sqlite"
```

- **A snapshot from before some migrations restores the same way.** On start, the image
  finds them pending, backs up the restored copy like any other update, and migrates it.
- **Paired phones go back with the ledger.** A phone paired after the snapshot was taken
  has to be paired again, and one revoked after it is paired again: revoke it once more
  in Devices.
- **A restored snapshot takes a new identity for the sync.** On its next start Quoin sees
  that the ledger is older than what it last sent to a phone and syncs from then on as a
  new device. Phones handle it alone, with nothing to pair again, and their next sync
  brings back what this computer had sent them after the snapshot was taken.

**Going back to an earlier version** is the same restore, with two differences: the
snapshot is the one the update took before migrating, and both the one-off container and
the one you start afterwards use the older image. With `docker run`, remove the container
instead of starting it, and run the older tag:

```bash
docker run --rm -v quoin-data:/app/data --entrypoint sh aritzmmartinez/quoin:0.15.2 -c "rm -f /app/data/quoin.sqlite-* && cp /app/data/backups/quoin-YYYYMMDD-HHMM.sqlite /app/data/quoin.sqlite"
```

With Docker Compose, set that tag in `image:` and run `docker compose up -d`. Any change
made after the update is in the newer ledger only, and is lost.

**From source**, stop the app, delete `data/quoin.sqlite-*`, copy the snapshot from
`data/backups/` over `data/quoin.sqlite`, and start it again. A snapshot from before some
migrations needs `pnpm run db:deploy` first, which backs up the restored copy before
migrating it. To go back to an earlier version, check out its tag and run `pnpm install`
before starting.

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md). In short: a single React Router app
with `app -> adapters -> core` layers enforced by lint; money is always a string operated
on with decimal.js; data and secrets are never committed.

## Roadmap

- [x] Skeleton: layered structure, design tokens, lint boundaries
- [x] Persistence: Prisma ledger schema (Instrument + LedgerEntry) and first migration
- [x] Core domain: `Money`, ledger event types, repository ports, `computePositions` (average cost)
- [x] CSV import: Trade Republic + Kraken adapters (filter card spending, dedup by transaction id)
- [x] Holdings screen (sortable table, expandable per-position detail)
- [x] Market data: Yahoo price provider, `PriceSnapshot` persistence, `prices:sync`, `prices:backfill`
- [x] Surface market columns (value, unrealized P&L, weight) + price freshness in the UI
- [x] Asset-detail view (price chart, invested-vs-value, TWR/MWR)
- [x] App shell (sidebar / bottom nav, light and dark) and summary screen
- [x] Movements screen (full ledger, URL-driven pagination)
- [x] Exposure model: leaves, intrinsic resolution, `exposure:map`
- [x] Instruments screen: classify exposure, import fund compositions by dropping a CSV
- [x] Generic holdings parser: one parser for every issuer, no per-provider rules
- [x] Allocation screen: true look-through, direct vs via-fund attribution, concentration threshold
- [x] Canonical identity via OpenFIGI, so a company held directly and inside a fund counts once
- [x] Read `.xlsx` holdings directly (most issuers publish Excel, not CSV)
- [x] Ledger safety: scratch database, synthetic seed, verified `VACUUM INTO` backups
- [x] Realised P&L broken down by sale (AVCO at the instant of each sale)
- [x] Portfolio target: the savings plan, versioned by the date it took effect
- [x] Real returns: a nominal/real switch backed by INE's monthly consumer price index
- [x] Portfolio-level TWR and MWR, with an XIRR solver that refuses rather than guesses
- [x] Rebalance the next contribution towards the plan without selling anything
- [x] Projection: bootstrap the plan into a range, with the simulation count measured rather than assumed
- [x] Opportunity cost: every real purchase replayed into the index, in euros and in MWR
- [x] Fee cost: the portfolio's weighted TER, and what it compounds to over the projection horizon
- [x] Bizkaia foral tax module (FIFO lots)
- [x] Instrument thesis: why each position is held (core / conviction / tactical)
- [x] Guided import: broker CSV to valued position from the app, no CLI
- [x] Interface redesign: new palette, mono figures, grouped sidebar, theme setting
- [x] English interface alongside Spanish, with figures and dates formatted per locale
- [x] Docker image for amd64 and arm64, published on every release
- [x] Import onboarding: symbol column on Instruments, in-kind rewards and saveback, gap-free daily prices
- [x] Docker image without npm: back up with `docker exec quoin db-backup` (0.13.0)
- [x] Multi-currency: other currencies converted at the ECB's reference rate (0.13.0)
- [ ] Display currency: show every amount converted, with historical rates
- [ ] Watchlist and trade journal
- [ ] DCF valuation module
- [x] Kraken: every asset against fiat, and swaps between crypto assets (0.14.0)
- [x] Sync-ready: one calendar zone everywhere, and a merge engine between installations (0.15.0)
- [x] Sync server: pair a phone by QR and sync over the local network (0.16.0)
- [x] Régimen común and Canarias, savings income in the tax base, crypto prices from Kraken (0.17.0)
- [x] Mobile app (0.18.0)

## License

© 2026 Aritz Martínez. Licensed under [AGPL-3.0-only](LICENSE) — you may use, fork and
even run it as a service, but any derivative (including a hosted service) must remain
open under the same license.
