# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.18.1] - 2026-12-21

### Fixed

- A chart's last value no longer covers the label of its highest point when the two fall side by side: it moves below its point, or keeps only the dot when below would cover the lowest point's label or leave the chart. Every point label now has a halo of the background colour and sits beside its point instead of over it, so the line no longer cuts through the figure.
- The rates of the savings scale are written through one formatter: no decimal when the rate is whole, one when it is not (19 %, 25,5 %).
- The English text is British throughout: the Realised view, its page and tab titles, the residence setting and the glossary no longer say "Realized", and the TER hint says "annual per cent".

### Documentation

- Moving from `docker run` to Compose uses a `compose.override.yaml` that marks the old `quoin-data` volume as external, so Compose neither warns about it nor deletes it, not even with `docker compose down -v`.

## [0.18.0] - 2026-12-09

### Upgrading

- **Update the mobile app and every computer that syncs with this one together.** The sync format moves to version 2: a device on another version does not sync and asks for the side that is behind to be updated, so nothing is half read.
- On its first start after the update, Quoin takes a new identity for the sync, once. Paired phones follow on their next sync, with nothing to pair again.
- In Bizkaia the tax figures change: the cost of what was bought in earlier years is now updated with the coefficients, so the gain on those purchases falls and a loss on them grows.
- Choose Gipuzkoa, Álava or Navarra as the residence only once the phone and every computer that syncs are on this version: an earlier one keeps the residence it receives but cannot read it, and asks to be updated.
- Two migrations: one adds a column to the ledger, the other lets an instrument have no thesis. The Docker image and `pnpm run db:deploy` back the ledger up before applying them. Instruments keep the thesis they have.
- **Going back to 0.17.0 means restoring the backup taken before the update.** The older image cannot read the migrated ledger nor sync with a phone on version 2: see Restoring a backup in the README.

### Redesign

- A new look for every screen: open sections instead of boxes, pill buttons and fields, large thin figures, and charts with a soft gradient, the highest and lowest point marked and a label on hover. No figure changes.
- The menu floats on the left and folds into round buttons that show their name on hover or keyboard focus. Each screen has its own title, with its actions beside it and a link back from a sub-view.
- Every instrument carries a mark: a circle with the initial for a stock, a coin for crypto, a tile with the category for a fund.
- Better contrast in both themes: the green, the red and the greys of the light theme are darker, and the fourth category of a breakdown is hatched.
- The glossary opens as a side panel with a search that ignores accents. A new plan version is written in a side panel too.
- A fund's composition is imported in a dialog, and pairing a phone shows the code in one. The concentration threshold is changed in a dialog and saved on purpose.
- Portfolio no longer has a type column: the type is shown under each name.
- Every amount carries a thousands separator, four-digit ones included, so 2.723,89 and 26.763,80 line up in one column.
- Long explanations move to the glossary or to a note behind a link; a screen keeps one sentence.
- Instruments: the table is read-only and a row opens a side panel where everything is edited. Counters of what is missing (price symbol, composition, TER, category) filter the table, beside a search and an all, pending, held, closed filter.
- Instrument: the title, value and change share one row, and a single chart switches between the price and your position.
- Every long list (Movements, an instrument's movements, Sales, the tax view's sales, Instruments) shows 10, 25, 50 or 100 rows per page, with the range shown. The size is kept in the address and remembered for next time; a list of 10 rows or fewer has no pager. Sales repeats a year's header with «continúa» when a page starts inside it, and the year's totals stay whole.
- Realized, tax view: the savings scale is drawn to proportion with a cut in the open bracket, and gains and losses, savings income, withholdings and how it is calculated are blocks of their own. Sales shows gains, losses, the number of sales and the share that won.
- Target: a long note shows two lines and opens whole in a dialog; versions are a list that unfolds.
- Summary: three figures beside the value (cost, time-weighted and money-weighted return), a pill with the current year's savings base that opens the tax view, and a card with that year's base, its gains and income, and the quota.
- Allocation, rebalance: the plan's monthly contribution is the starting amount and the split is recalculated as you type; each line shows its drift in signed points, and a block shows the total drift now and after the contribution. Positions outside the plan are listed apart, with a link to Target.
- Projection: a fan chart with the 10th, 50th and 90th percentiles each year, drawn from the same simulated paths as the figures, and with a goal set, the share of paths that reach it. Positions outside the plan fold into one line, and how it was computed is its own section.
- Charts: the last value, the high and the low carry the same mark in every chart, and the point that follows the cursor has no ring.
- Tables: every table has the same row height, padding, column gap and hover, its headers line up with their columns, and figures are right-aligned with digits of equal width. A narrow window scrolls a table sideways instead of cutting its last column.
- Instruments: the whole row opens the editor, from the keyboard too, and ends in an arrow that lights up on hover or focus. The editor gathers the price symbol, its source, closes and history in one section, the euro hedge is a switch that explains each state, and the footer stays in view.
- Allocation, overlap: each pair shows its two funds on two lines and one line with the companies in common and the largest contributor, whose name is cleaned of share-class and currency tails. The matrix shows each pair once, shaded by its overlap, and a column header names its fund on hover.
- Residence names start with a capital when they stand alone and stay in lower case inside a sentence, and a screen's subtitle always starts with one.
- Switching between tabs slides the highlight to the new one.
- No shadows: the menu, dialogs, menus, tooltips and notifications stand out by their border.
- A tooltip opens in place, without showing for an instant in the corner.

### Added

- Three more tax residences: Gipuzkoa and Álava, with the rules of Bizkaia and their own norms, and Navarra, whose two savings pools cross up to 25%, with no repurchase rule for crypto and no dividend exemption. Each brings its savings scale and citations.
- Realized, tax view: in Bizkaia, Gipuzkoa and Álava each lot's acquisition cost is updated with the coefficients approved for the year of the sale, by its year of purchase, for sales from 2021 on. A sale shows its cost before and after the update and each lot's coefficient; a year with no table on file is computed without it, and the screen says so. The glossary explains the updating coefficient.
- An instrument can have no thesis. A new one arrives without one instead of as Core, the editor offers «Sin tesis», and Instruments filters by it. It is not counted as pending, and it travels through the sync.
- Summary: the subtitle says when the phone last synced, and a pill says whether prices are up to date or of which day. Settings → Devices says how long ago each phone synced.
- Movements: grouped by month with each month's net, filtered by type, broker and year, with the year's contributions, withdrawals, dividends and interest, and fees on top. Export downloads what is shown as a CSV file with English headers, amounts in euros and a decimal point, so any spreadsheet reads it the same way. An instrument's «Ver todos» opens Movements filtered to it.
- Portfolio: grouped by category or not, filtered by category, with a search, the current price and each position's return; a tile with the return of what is priced.
- Target: each line's real weight among the plan's lines, the share of the portfolio outside the plan, and «Partir de esta», which starts a new version from an old one.
- TER cost: each fund's share of the yearly cost.
- Instrument: a fund's TER and the size and date of its composition.
- Allocation: the weight of each category, without looking inside funds.
- Realized, tax view: the year's savings income split into interest, saveback and dividends.
- Glossary: terms filed by topic (returns, costs, portfolio, tax), each with where you see it and a link there, and two new terms, the savings base and the repurchase rule.
- Portfolio: a broker's CSV can be dropped on the import area at the foot of the page, which opens the import with it.
- Settings: the concentration threshold dialog lists the positions it would flag as the threshold changes, and the title shows the version and the licence.
- Pairing a phone: the dialog walks through the three steps, where to find pairing on the phone, scanning, and comparing the code.
- A `compose.yaml` for Docker Compose: the web answers on localhost only, the sync port is published on every interface unless `QUOIN_SYNC_IP` sets one address, and backups go to `./backups` beside it.
- Importing a fund's composition: the date can be confirmed or picked in the preview, and a picked date counts as read from the file. A file with no date is saved under today, unconfirmed, until a day is picked. The preview says when the composition is identical to the stored one and what saving it would change.
- Importing a Trade Republic file again fills in the tax withheld on interest stored without it, and counts those rows as Corrected. The withholding reaches the other devices through the sync.
- An operation the sync set aside because two devices hold different versions of it can now be settled: keep this computer's version or take the other one, on the phone or with `pnpm sync:import --keep` or `--take`, which name each operation set aside. The choice reaches every device. Settings → Devices shows how many operations the last sync replaced.

### Changed

- The Docker image is smaller: about 563 MiB, down from 624 MiB in 0.17.0.
- Negative percentages carry the minus sign (−), as amounts already did.
- When the ECB now publishes another rate for a day already stored, the notice the import showed also appears when checking or assigning a price symbol, downloading or rebuilding a history, in the wizard's price step and in Refresh prices.
- A revoked phone no longer appears in Settings → Devices.
- Deleting a version of the plan asks for confirmation first, and says when the version in force is the one being deleted.
- **The sync format is version 2**, so that an operation replaced on one device is never lost on another that cannot read it. Quoin and the mobile app are updated together; a device on an older version asks to be updated (see Upgrading).
- Quoin asks the ECB only for rates it may have published: nothing before 16:30 Frankfurt time, at weekends or on TARGET holidays, and after an answer still missing the day's rate, nothing again for that currency for 15 minutes. A phone sync that brings a foreign currency no longer waits on the ECB every time.

### Fixed

- Fund compositions whose market column carries Bloomberg exchange codes are no longer read as countries, which could merge two different companies or show the wrong currency. It applies once the file is dropped again.
- Importing a file of 499 rows or more failed with a database error.
- A Trade Republic row repeated in the file with the same id counted twice. Identical copies now count once, and copies that differ are shown as one error.
- An import is all or nothing: one that stopped halfway could leave instruments without their operations, or saveback purchases not marked as such.
- The rows that could not be imported show their date and time in your time zone, as every other screen does, instead of as written in the file.
- A page opened while an import, a price refresh or a sync was writing could show, for one load, figures from a write that was not finished or was then undone.
- A restored backup takes its own identity for the sync. Before, what this computer had sent to the phone after the backup was taken never came back, and a restored copy on another computer synced as the same device.

## [0.17.0] - 2026-11-23

### Upgrading

- Update the mobile app together with this computer, and every other computer that syncs with them, before you choose a residence other than Bizkaia. A device on an earlier version keeps the new residence when it arrives through a sync, but cannot read it, and asks to be updated until it is. The tax figures also change in this version (the savings income, the dividend exemption, the 2025 scale), so a phone left behind shows different ones.
- Import Trade Republic files only after every device that syncs is updated. A device on an earlier version records the interest's tax withheld as 0, and the next sync sets that row aside.
- If you open Quoin through a name other than localhost or an IP address (a NAS, a reverse proxy), add that name to `QUOIN_ALLOWED_HOSTS` before updating, or every request gets a 403. If you run `pnpm start` and open it from another machine, set `QUOIN_HOST`, because it now listens on 127.0.0.1 only. The Docker image is not affected.
- Trade Republic interest imported before this version has no tax withheld recorded, so the year's withholdings leave it out. Importing the file again does not fill it in, because rows already in the ledger are not rewritten; the tax view says so in every year that has such interest.
- Changing the residence recalculates nothing already stored. The day a plan version takes effect, the day each price was stored under and the exchange rate each operation was booked at stay as the old residence's zone set them; from then on, every screen reads the new zone and the new rules. Between Bizkaia or the mainland and the Canary Islands that is one hour, so it only shows near midnight. If you are not resident in Bizkaia, choose the residence in Settings → Tax before you import or record a plan; every database that already exists has Bizkaia.
- Update every computer that syncs with this one before you change any crypto symbol to a Kraken pair. A computer still on 0.16.0 that receives `BTC/EUR` through a sync deletes that instrument's prices, as it does for any new symbol, and then asks Yahoo for them, which knows no such symbol: the crypto stays without a price on that computer until it is updated, and the first price refresh after that fills it in from Kraken. Nothing changes until you change a symbol: a crypto asset already mapped to Yahoo keeps being priced by Yahoo.
- No migration in this version: the database opens as it is.

### Régimen común and Canarias

- Settings → Tax: a tax residence. Bizkaia keeps the foral rules; Régimen común covers the mainland, the Balearic Islands, Ceuta and Melilla; Canarias is régimen común on Canary time. Changing it changes the savings scale, the repurchase rule, the offsetting between pools, the dividend exemption, and the day and year each operation falls in. The Ceuta and Melilla deduction is not calculated, and Settings says so.
- Realized, tax view in régimen común: the savings scale from 2025 (no quota for earlier years), the two-month repurchase rule for stocks and ETFs (Quoin does not know which market each security trades on, so it applies two months to all of them; a security listed only outside the EEA and the markets declared equivalent, the United States among them, would have one year), no repurchase rule for crypto (a loss rebought within a year computes whole and gets a notice, because whether art. 33.5.e applies is unsettled), swaps at the greater value and no dividend exemption.
- Realized, tax view in régimen común: a negative balance in one pool offsets the other's positive balance up to 25 %, and so do earlier years' losses that their own pool cannot absorb, within the same yearly 25 %. The carryforward table shows those offsets.
- Realized: the tax tab is named after the residence, and every article it cites comes from that territory's rules.
- `pnpm tax:explain` follows the residence: it cites its rules, prints the zone, both savings pools, the base and the quota the tax view shows, instead of a quota over capital gains alone, and no longer attributes a crypto notice to assets not admitted to trading.

### Savings income

- Realized, tax view: interest and dividends paid in cash enter the savings base as income from movable capital, a pool of their own beside capital gains. In Bizkaia the two never compensate each other, and each carries a negative balance for four years. The quota now applies to the sum of their positive balances, so a year with interest or dividends shows a higher base and quota than before. A year with income and no sales shows it, instead of only pointing to another year.
- Realized, tax view: in Bizkaia a stock's cash dividends are exempt up to 1500 € a year and leave the savings base; an ETF's or a fund's never are. The income block shows the exempt amount with its article, and their withholdings still count among those recorded. Shares bought in the two months before a dividend and sold in the two after lose the exemption, and Quoin does not check that yet.
- Realized, tax view: Trade Republic interest counts for the month it was earned, as Trade Republic declares it: the interest paid on 1 January belongs to the year before. The current year says so in the income block.
- Realized, tax view: Trade Republic's saveback counts as income from movable capital at its value on receipt, with its withholding, as Trade Republic declares it among bank accounts. It is not a dividend, so the exemption never reaches it, and it leaves the Income received in kind block. That block lists the income received in units that does not enter the income pool, such as crypto rewards, with the same generic text as the mobile app.
- Realized, tax view: the year's recorded withholdings on that income, shown beside the quota and never subtracted from it, because they are payments on account of the whole income tax. Spanish and foreign withholdings are one figure.
- Import: Trade Republic interest keeps the tax withheld on it, and Movements shows that interest net of it, as it already did for dividends.
- Realized, tax view: Bizkaia's savings scale for 2025, Art. 76 as worded before NF 2/2025, so 2025 has a quota of its own. A scale stays in force until the next one: a year with no scale of its own takes the latest earlier one, and the citation says so and that the quota will change if a new scale is approved for that year. A year before the first scale still shows no quota.

### Crypto prices from Kraken

- Crypto prices from Kraken's public market data. A symbol written as a pair, `BTC/EUR`, is priced by Kraken; stocks and funds stay on Yahoo. The import wizard suggests the euro pair of each crypto asset, or the dollar pair where Kraken has no euro one (`USDG/USD`, valued at the ECB rate). To move a crypto asset already on Yahoo, change its symbol in the Symbol column of Instruments, or run `pnpm prices:map <CODE> <CODE>/EUR`. Kraken keeps only the last two years of daily closes, so the history before that is replaced too; the README lists what that means.
- Settings: External data has a Crypto prices row, Market Data: Kraken, with its own refresh.
- Instruments: downloading the history of a symbol again keeps the prices older than the first candle that arrives, instead of replacing everything. A source that reaches back less far, Kraken's two years or a Yahoo line whose history now starts later, no longer shortens what was stored. A new symbol still replaces the whole history.

### Default category

- Summary: the Allocation card classifies a stock as Stock and a crypto asset as Crypto when no exposure has been chosen for it, as the look-through already did. This replaces the rule that put every instrument without an exposure under Unclassified instead of inheriting the broker's type: that slice now measures only what the type cannot tell, the funds, which are what you have to classify. A category you choose always wins, and the automatic one is never saved or synced.
- Instruments: an instrument with no exposure chosen shows the automatic one in the Exposure column, as Auto: Stock, or Unclassified when its type says nothing about what it holds. Choosing a category replaces it, and choosing the first option again goes back to it. The categories in that list are named in your language.

### Security

- A page open in the browser on another site can no longer send changes to Quoin: every request that writes is refused with a 403 when the browser says it comes from another site, and not only the ones to Devices (#141).
- Quoin answers only requests addressed to localhost or to an IP address. Opening it through any other name, a NAS's or a reverse proxy's, needs that name in `QUOIN_ALLOWED_HOSTS`, separated by commas; without it the request gets a 403. This stops a page on another site that points its own name at your computer from reading the portfolio.
- `pnpm start` listens on 127.0.0.1 by default, instead of every interface, and ignores `HOST`: set `QUOIN_HOST` to listen elsewhere, `QUOIN_HOST=0.0.0.0` for every interface. The Docker image still listens on every interface inside the container, and `-p` still decides what reaches it.
- A dependency of Prisma's configuration loader, effect, is pinned to 3.22.5.

### Fixed

- Import: the summary counts operations in every figure, so its rows add up to the total. A Trade Republic saveback and the purchase it paid for were two in the total, and two set-aside or failed entries when the purchase could not be imported; they are one operation now, listed by the purchase with the saveback beneath it as the same operation.
- Import: the summary names a row by its type in your language (Saveback, Card payment, Reward…) instead of the broker's own code, and a file with nothing that can be saved no longer says that every trade was already in the ledger.
- Import: a purchase already in the ledger that only gains its missing saveback row is no longer counted as new. It is counted apart, as Completed, in a row the summary shows only when there is one.

## [0.16.0] - 2026-11-10

### Upgrading

- This version adds two migrations: the tables for paired phones, and a column that versions each instrument's price history. The Docker image backs up the ledger before migrating, as usual, and does not start if that backup fails.
- Going back to 0.15.x needs that backup: an older image cannot open the migrated database. See _Restoring a backup_ in the README.
- The image now also exposes the sync port, 3443. Nothing listens on it until a phone is paired, and it is reachable only if you publish it. Publish it on the computer's address on the local network, `-p 192.168.1.20:3443:3443`, never on every interface: on Linux, Docker's own firewall rules skip ufw. On Windows, allow the port on private networks. See _Syncing with the phone_ in the README.
- Without a phone, there is nothing to change: the same `docker run` keeps working.

### Added

- Settings has a Devices section to pair the mobile app: scan a QR, check that the six digit code is the same on both screens, and confirm. Phones sync with this computer over the local network, through HTTPS on a port of their own, trusting its certificate by the fingerprint in the QR. The section also sets this computer's name, address and port, and lists each phone with its last sync, what it brought and any download that failed after it, with a button to revoke it.
- Before the first sync of each day that brings changes, the database is copied into `data/backups/sync/`, keeping the last 14 days.
- The API the phone speaks is described in `docs/sync-api.md`.
- `pnpm sync:import` resolves conflicts: every conflict is listed with a key, and `--keep <key>` keeps the value here while `--take <key>` takes the one in the file. A value kept here travels to the other device on the next sync, so the same conflict does not come back. Instrument fields, the residence, plan versions (also two on the same day) and compositions can all be resolved.

### Changed

- `pnpm sync:import`: a ledger entry that differs on the two devices no longer stops the import. It is set aside, each device keeps its own version, the rest is applied, and the command lists it and exits with an error on every sync until the two agree. When one entry of a linked operation (a Kraken swap) differs, both are set aside.
- When another device saves a tax residence this version does not know, the sync keeps working and the value is kept as it arrived. Every screen asks to update Quoin instead of failing with a generic error.
- The sync server logs its port and database when it starts, and says when its port is already taken by another process.
- The Docker image applies the Debian security updates published after its base image was built.

### Fixed

- Refresh prices: an instrument with no daily price downloads its whole history again, instead of only a live price from then on. Gaps are counted from the last daily price, so a live price no longer hides the missing days before it.
- Two backups taken in the same minute no longer fail because the second one finds the first one's name taken: it gets a numbered name.
- A backup whose row counts did not match the database is taken again once before it fails, since a write that lands while it is being taken changes the counts.
- A write in the app that reads first now takes the database's write lock from its start, so a sync running beside it is turned away before it starts, and tries again, instead of merging and then being undone at the end.
- A write made while another one was failing could be lost after the screen had already confirmed it: an import running beside a price refresh that failed halfway lost its instruments and entries, and the same could happen to a check time, a price, a CPI month or a resolved identity. Each write now waits for the one in front of it and keeps its own result.
- `pnpm sync:import` reads, merges and writes in one transaction, so a change made in the app while it runs is taken into account instead of being overwritten, and a write the app is making is never mixed into the sync's.
- Importing a file in another currency: when the ECB now publishes a different rate for a day already stored, the import window and `pnpm ingest` say so, with the currency, the day and both rates, and that the series was not updated. Before, nothing was said, and the trades of days with no stored rate appeared only as trades with no exchange rate, with advice to refresh the rates that could not help.

## [0.15.2] - 2026-11-01

### Added

- Reference cases for importing a broker CSV, shared with the mobile app: invented Trade Republic and Kraken files and what each becomes (instruments, entries, set-aside rows, notices, row errors, missing exchange rates), or why the whole file is refused. They are written by a script in the repository, and a test fails if the file and the script disagree.

### Changed

- Trade Republic: a row with an asset class Quoin does not read yet, such as a bond or a derivative, is set aside by name, with its date, type and asset class, instead of being counted as an error. The import warns when it is a purchase or a sale, because the position then does not include it.
- A row that cannot be read is listed with its id, date and type, and why (an invalid date or number, no instrument identifier, the wrong number of fields), in the import window and in `pnpm ingest`, instead of a bare count. A row without an id is named by its place in the file.
- A file that cannot be imported is refused with the reason, and nothing is written: not UTF-8, not comma-separated (another separator or an unclosed quote), or missing a column. A Kraken row that cannot be read refuses the whole file, because every row is needed to check the balances. Before, these failed with a generic error.

### Fixed

- Trade Republic: a row with a date without a time zone offset is an error of that row alone; the rest of the file imports. Before, it stopped the whole import.
- Trade Republic: a saveback paired with a purchase that is set aside or cannot be read is now listed beside it. Before, it disappeared from the summary.
- Kraken: a purchase that pays nothing in fiat, or a sale that receives nothing, is set aside as not supported. A purchase like that was recorded as free units bought with cash.

## [0.15.1] - 2026-10-30

### Added

- Two more sets of reference cases shared with the mobile app: decimal arithmetic, and what the home screen shows (positions, their value and unrealised gain, the summary and the allocation). Some of the home screen figures are also worked out by hand, with the arithmetic in the case. Each set is written by a script in the repository, and a test fails if the file and the script disagree.

### Changed

- An amount is read only as a plain decimal, optionally with an exponent of at most a thousand. Hexadecimal, binary and octal forms and digits grouped with underscores are refused, like any other malformed value. No broker export or price source writes them.
- Lists ordered by instrument id break ties by the characters of the id, the same on every system, instead of by language rules. Names on screen are still sorted the Spanish way.

### Fixed

- A purchase and a sale of the same instrument at the same instant are always booked purchase first, as the tax calculation already did. Before, the average cost and the instrument's time-weighted return depended on the order the database returned them in.
- Zero counts as neither positive nor negative, whatever its sign. No figure on screen changes.
- Kraken: a row whose fee takes all the units received or delivered is set aside as not supported. A reward like that was counted as an error with no detail, or stored as zero units, and a purchase like that recorded a cost with no units.

## [0.15.0] - 2026-10-29

### Upgrading

- This version adds a settings table holding where you are tax resident (Bizkaia), from which the tax territory and the calendar zone are derived. There is nothing to set. The Docker image backs up the ledger before migrating, as usual.
- If two versions of the savings plan were recorded for the same day, the migration keeps the one that was in force (the later one) and deletes the others with their lines. The backup taken before migrating still has them.
- The database gets an identity of its own, created once on start, and every value you set by hand records when it last changed. Copying the database file copies that identity, so a copy cannot sync with its original: from source, set up a second installation by importing an export into an empty database instead.
- Ledger entries without an id from their source get one of their own. No broker import produces them, so an ordinary ledger is unchanged.
- A fund composition imported from a file without a readable date keeps the day it was imported, now marked as inferred.

### Added

- From source, `pnpm sync:export` and `pnpm sync:import` keep two installations in step through a file. It carries the ledger, your instruments and what you set on them, the savings-plan versions, fund compositions and settings. Prices, exchange rates and the CPI are not in it: each installation downloads its own.
- A value changed on both sides, or a ledger entry that differs, is a conflict: nothing is written and each conflict is listed. `--dry-run` shows what an import would change, and a file with nothing new reports that everything is already up to date.
- Importing into the live ledger takes a verified backup first. A new quote symbol or currency gets its prices or rates after the import; a download that fails is reported, and the import stays.
- The file holds your whole portfolio, so its name must end in `.quoin.json`, which git and the Docker build ignore.

### Changed

- Every date is assigned and shown in the zone of your tax residence (Madrid), on the server and in the browser alike. Chart axes and tooltips no longer follow the browser's clock.
- Savings plan: a day holds one version only. Recording a second one for the same day is refused, naming the version already there.
- Import: a file with a row that has no transaction id is refused whole, before anything is written. A Trade Republic file whose dates carry no time zone is refused too, since each machine would read it differently. None of the exports seen so far has either.
- Fund compositions: dropping the same file again changes nothing, its date included.

### Fixed

- A date with no time of day could show as the day before in a time zone west of Greenwich.
- A savings-plan version took over at 01:00 or 02:00 in Madrid, midnight UTC, instead of at the start of its day.
- Fund compositions: a date the file wrote ambiguously, such as 05/06/2026, or one that does not exist, such as 31/02/2026, was shown in the preview but not stored, and the import's day was stored instead. Such a date is no longer read, and the preview says the import's day will be used.

## [0.14.0] - 2026-10-26

### Upgrading

- This version adds database columns (where a row's value came from, and the link between the two rows of a swap). The Docker image backs up the ledger before migrating; to go back to an earlier image, restore that backup (see _Updating_ in the README).
- If you already imported Kraken, import the export again, in the current format (it has a wallet column): it brings the rest of the assets and the swaps, and what was already imported is reported as duplicated.

### Added

- Kraken: every asset bought or sold against fiat is imported, not only Bitcoin.
- Kraken: a swap between two crypto assets is imported as a sale and a linked purchase, each valued on its own. For tax, both take the Bizkaia rule's value: the greater of what was delivered and the gross value received, less the fee taken from what is received. A swap with a leg that has no price is set aside whole and recovered by downloading prices and importing the same file again.
- A swap is neither a contribution nor a withdrawal: it stays out of Total contributed, out of the flows behind the portfolio's returns and out of the net cash flow in Movements, where its two rows read as a swap, with where it went, instead of as a purchase and a sale. On the instrument page it counts, and its result shows like any other sale.
- Kraken: rewards in any asset are valued at the figure Kraken gives in the export, and at the price history only when it gives none.
- Kraken: moves between your own Kraken wallets create nothing, including money sent from spot to Earn, and a transfer with another account is stored as cash and flagged. Money coming back from Earn is set aside by name and flagged, since it can include yield.
- Kraken: the mapping step suggests `<CODE>-EUR` for each crypto asset, and says what to try when Yahoo has no price for it.
- Tax: a loss sale whose repurchase window is still open says until when, since a purchase before then can still defer it.
- Each ledger row records where its value came from.

### Changed

- Tax: a repurchase that defers less than a cent is a quiet note instead of a highlighted warning, and a share too small to show says so instead of reading 0.0 %.
- Tax: the deferred losses still pending are grouped by the sale that created them, with the total and the number of acquisitions, and the detail unfolds. An amount that rounds to 0,00 € reads "< 0,01 €" in a muted tone, in the group, in its detail and in the breakdown of a sale (non-computable loss and units that receive the deferral).
- Kraken: an export without the wallet column, the older format, is refused. Download a new one from Kraken.
- Kraken: a file whose balances do not follow from its rows is refused whole, naming the asset, wallet and time, before anything is written.
- Kraken: an import no longer renames an instrument that already exists.
- Tax: from 2025, a crypto loss with a purchase of the same asset in the two months before or after is deferred (Art. 43.i, NF 6/2025), whichever broker each trade was at. Crypto sold before 2025 is unchanged. This can change the savings base of 2025 and later years.
- Import: a crypto row whose symbol is not an asset code is set aside and named instead of becoming an instrument of its own.

### Fixed

- Prices below a cent were stored to six decimals, so a crypto quoted in millionths lost most of its value or became zero; they are now stored as Yahoo sends them and shown with significant digits in Portfolio, the instrument chart, Instruments and Realised.
- Quantities are shown to ten decimals without losing digits on large holdings.
- A Kraken reward that the export gives no value for was valued at the close of its own day, published hours after it; it now takes the last close already published. Rewards already imported are not revalued.
- The symbol check compared each trade with a close published after it; it now uses the last one before.
- The symbol check compares against Kraken rewards only when Kraken valued them.

### Security

- body-parser updated to 2.4.0 (CVE-2026-111181, denial of service via an uncaught exception).

## [0.13.0] - 2026-10-22

### Upgrading

- After this update, an older version can no longer open the database. The Docker image backs up the ledger before migrating; to go back, restore that backup (see _Updating_ in the README).
- If you hold anything quoted in another currency, open Settings → External data and update exchange rates.

### Added

- Multi-currency: instruments and trades in other currencies are converted to euros at the European Central Bank's reference rate, each trade at its own day's rate and today's value at the latest one.
- Kraken and Trade Republic imports convert trades in other currencies instead of setting them aside.
- Settings → External data: prices, CPI and exchange rates in one place, each with its last update and an Update now button.
- The benchmark can be an instrument in any currency the ECB publishes.

### Changed

- Opportunity cost no longer uses a benchmark close more than a week older than a purchase, and names the purchases it leaves out.
- From source: every command says which database it uses, `db:deploy` backs up the ledger before migrating, `db:migrate` refuses to touch it, and `pnpm fx:sync` downloads exchange rates.

### Removed

- npm, npx, corepack and yarn from the Docker image. Back up with `docker exec quoin db-backup`.

### Fixed

- Kraken trades, deposits and withdrawals in another currency were recorded as if they were in euros.
- Entries in another currency with no exchange rate counted as euros. They are now left out and named.
- A provider that did not answer (Yahoo, INE, OpenFIGI) could leave the app waiting with no end. Requests now time out.
- `identity:resolve` no longer marks as not found what OpenFIGI failed to answer.
- Notices no longer tell you to run commands the Docker image does not have.
- Clearer messages: the ECB is named when it is the one failing, a failure common to every instrument is reported once, and prices in the symbol check are formatted like every other amount.

## [0.12.1] - 2026-10-18

### Upgrading

- This release has no database migration. The Docker image finds nothing to apply when it starts, so it takes no backup; from source, `pnpm db:deploy` has nothing to do.
- If a fund's composition file names countries in full ("France", "United Kingdom") rather than by code, its holdings were stored under obsolete country codes and did not merge with the same companies from other funds. Instruments marks those funds: drop their composition file on the row again. Nothing else needs to be re-imported.
- Instruments marks a symbol that has no daily history, such as an ISIN with a .SG suffix: download its history again, or change it to the fund's ticker on a euro exchange (.DE, .AS…).
- From 0.13.0 the Docker image no longer carries npm: back up with `docker exec quoin db-backup` instead of `docker exec quoin npm run db:backup`. This release still ships npm, so both work until then.

### Changed

- The Docker image is built on Debian 13 (trixie) instead of Debian 12 (bookworm), pinned by digest.

### Fixed

- Holdings named by country in full stored some countries under obsolete codes: France as FX, the United Kingdom as UK, Russia as SU and Serbia as YU, among others. Those holdings did not merge with the same companies listed by code in other funds, and their currency could show as unknown. Country codes are now always the current ones, whether the file writes the name or the code.
- Checking a symbol, in the import wizard or on Instruments, refuses one Yahoo quotes but has no daily history for, such as an ISIN with a .SG suffix, which left the instrument with no chart. A symbol with a history but no close on the dates of your trades can still be saved, as before.
- A rate limit or an outage at Yahoo no longer reads as "no history" or "no price": checking, saving and downloading say Yahoo could not be reached and to try again. Refresh prices and Rebuild all histories name the instruments affected, and the import wizard carries on with the rest instead of stopping.
- On Instruments, a row whose TER was stored with fewer decimals than the screen writes looked edited as soon as the page loaded, with Save enabled.

### Security

- The image no longer carries any Critical or High vulnerability with a fix available. Docker Scout on 0.12.0 reported 5 Critical and 23 High; this image reports 0 Critical and 3 High, none of them fixable.
- Fixed in the app's dependencies: proxy-addr 2.0.8, fast-uri 3.1.8, compression 1.8.2, morgan 1.12.1, qs 6.16.1, and mysql2 3.24.4 through Prisma 7.10.1.
- Excel holdings files are read with SheetJS 0.20.3 from its official CDN, pinned by integrity, which fixes the two High vulnerabilities of 0.18.5, the last version on npm.
- The image's npm is 11.21.1, whose bundled brace-expansion, undici and http-cache-semantics are fixed.
- The base image change removes four Critical and ten High in Debian packages (perl, util-linux, openssl).
- Left, with no fix available anywhere: CVE-2026-85091 in Debian's zlib (High), CVE-2025-45582 in tar (Medium) and 26 Low in Debian packages. Docker Scout also still reports CVE-2023-30533 and CVE-2024-22363 against SheetJS 0.20.3: its source marks every version on npm as affected, while both were fixed in 0.19.3 and 0.20.2, so 0.20.3 is not affected.

## [0.12.0] - 2026-10-17

### Upgrading

- This release adds a column to the ledger; its migration marks the Kraken rewards already imported as in-kind. The Docker image backs up the ledger and applies the migration on its own when it starts; to keep a snapshot of your own first, run `docker exec quoin npm run db:backup`. From source, run `pnpm db:backup` and then `pnpm db:deploy`.
- Import your Trade Republic CSV again, covering everything since your first saveback. Saveback income is recorded and its purchases are marked; nothing is duplicated.
- On Instruments, run Rebuild all histories once if it warns about weekly or monthly prices, or if your price history has gaps older than a week.

### Added

- Empty screens offer an Import trades button when importing is the next step.
- Summary, Allocation and Projection list what they still need, with a button for each pending step.
- Instruments has a Symbol column: assign or change an instrument's Yahoo symbol there, with the same check as the import wizard. Saving downloads its daily history.
- Download the history of an instrument again from its row, or rebuild every history at once. Old prices are replaced only if new ones arrive, and trades are never touched.
- Instruments warns when an instrument still has weekly or monthly prices from old downloads.
- prices:rebuild downloads every mapped history again from the command line.
- db:deploy applies pending migrations to the ledger when updating from source. db:migrate is for development only.
- Trade Republic saveback is imported: each one is matched with the purchase it paid for, and a saveback with no single match is listed in the import summary.
- The tax view lists the year's rewards and saveback, with their tax classification pending verification. They are not added to any tax figure.

### Changed

- Kraken rewards and Trade Republic saveback no longer count as contributions: they stay out of Total contributed, the number of contributions, the average amount and the money-weighted return. They keep their market value as cost, and the time-weighted return does not change.
- Movements shows those purchases as "In-kind purchase" and their income as "Reward".
- Summary, Allocation and Projection open noticeably faster, especially with years of price history.
- Charts show a placeholder with hinted axes while the page loads, instead of an empty box. It is announced to screen readers and does not pulse when reduced motion is on.
- When the range or basis on Summary takes a moment to reload, the portfolio value chart stays on screen dimmed instead of looking frozen.
- Screens without charts load about a third less JavaScript: the charting library is now downloaded only by the screens that draw charts.
- Empty screens share the look of the error screens.
- Target explains what it is for when none is set.
- The realised result on Summary says it is average cost across all years, and restated when the basis is real; it links to the tax view, where the FIFO result for each year lives.
- Messages that pointed to a command now point to the button that does the same, when there is one.
- Messages that send you to Instruments say what to do there.
- Include sold funds, in fund overlap, is a checkbox like See more detail, with its explanation next to it instead of on hover.
- Refresh prices moves to Portfolio, next to when prices were last updated, and counts the open and closed positions that still have no symbol. Instruments keeps Rebuild all histories, which asks for confirmation and shows its progress in a notification.
- The Composition column on Instruments reads "Company", "Crypto · BTC" or "Not broken down" instead of internal codes.
- The TER field is shown only for ETFs, ETCs and funds, without a sample value.
- Changing a symbol downloads the new symbol's history before replacing the old one, and refuses a history that is not in euros. prices:map does the same on the command line.
- Checking a symbol, in the import wizard or on Instruments, shows its Yahoo name, refuses a symbol that does not quote in euros, and compares your last three trades with its close on those days, with a warning when they do not match. It works for closed positions too.
- TWR and IRR, on Summary and on an instrument, are both annual over a year or more, TWR with its cumulative figure beside it and IRR with what it amounts to over the period, and the return for the period under a year, each saying since when.

### Fixed

- Refresh prices and prices:sync only stored the price of the moment, so every day the app was not opened was left without a price. They now fill the daily closes missing since the last sync and keep one price per day, refusing prices not in euros. Each instrument is synced in turn with progress shown, and failures are listed at the end. Gaps older than a week are filled by Rebuild all histories.
- The value total on Portfolio showed in Spanish in the English interface.
- On an instrument's page, a range with no data in it showed the chart's axes around nothing. It now says the range has no data.
- Importing a Kraken file showed discarded rows as an internal code ("non-btc: N"). Each reason is now named, listed row by row with asset and date, and BTC swaps, BTC transfers and BTC rewards without a price come with a warning that the BTC position does not include them. ingest prints the same breakdown.
- The first import of a Kraken file into an empty Quoin left out every BTC reward, because there were no BTC prices yet to value them. The import now values them once its price step has run and says how many it recovered. A file with nothing but rewards can now be imported too. On the command line, ingest offers to download the prices and import again.
- Long price histories were downloaded as monthly or weekly prices. They are now daily.
- The price step of the import wizard stored histories in other currencies, which Quoin cannot value. It now leaves them out and says which symbols to change. prices:backfill does the same on the command line.
- Summary counted open positions with no price in its chart, TWR and IRR at their last trade price. They are now left out, and the screen says how many and what they cost. Closed positions still count.
- Summary separates the cost of what you hold, unpriced positions included, from the total contributed, which includes what you sold. Portfolio and the instrument page called that cost "contributed"; they now call it cost, and the instrument page shows both.
- A closed position without a price had no TWR or IRR; it now has both.
- The cost and value charts, on Summary and on an instrument, now start their amount axis at zero, so small moves no longer look larger than they are.
- The time axis of an instrument's price chart repeated labels ("Oct 25 Oct 25…") or crowded them. It now uses the same marks as Summary, by day on short ranges.
- An instrument's price chart on All started at the beginning of its price history, years before the first trade, with the trades squeezed into a corner. All now runs from the first trade to today, for a closed position too. The other ranges are unchanged and the stored history is kept whole.
- On an instrument's price chart, the average cost line of a closed position dropped to zero after the closing sale and pulled the price axis down with it. The line now ends at that sale and starts again at the next purchase, and it runs up to today while the position is open.

## [0.11.1] - 2026-10-06

### Changed

- Losses on a sale with a repurchase within two months (Art. 43) are now held back only in proportion to the units bought back, and computed when those units are sold instead of being dropped. Crypto is no longer subject to this rule. This can change the taxable base of the current and past years.
- The tax view and tax:explain show how the repurchase rule was applied to each affected sale, and any losses carried to later sales.

### Fixed

- The two-month repurchase window for losses (Art. 43) now counts date to date on Madrid's calendar. A sale at the end of a month used to reach the wrong day: 30 April looked back to 2 March instead of 28 February, and 31 December reached forward to 3 March instead of 28 February. Trades late in the evening were placed on the UTC day instead of Madrid's. Both boundary days are inside the window. This can change which losses are excluded in a tax year.
- The realized gains page groups sales by year on Madrid's calendar, so a sale late on 31 December appears under the same year as in the tax panel, also when Quoin runs in UTC, as the Docker image does.
- tax:explain prints dates and the repurchase window on Madrid's calendar, and the window it prints is the one the tax calculation uses.
- Selecting text in a field and releasing the mouse outside a dialog no longer closes it.
- In the import wizard, the confirmation shown when closing early is centred on screen, takes keyboard focus, and pressing Escape no longer closes the wizard by accident.
- First-import instructions now point to the import wizard, with the command line as the alternative when running from source.

## [0.11.0] - 2026-09-24

### Added

- Docker image, published on Docker Hub as aritzmmartinez/quoin for linux/amd64 and linux/arm64. The database lives in a volume at /app/data, never in the image. The README has the docker run line.
- Every container start applies pending migrations. When a new image brings migrations and a ledger already exists, it's backed up first with the same checks as db:backup. If the backup fails, the container doesn't start, so a ledger that can't be backed up is never migrated.
- db:backup runs inside the container: docker exec quoin npm run db:backup.
- Pushing a version tag publishes the image, and only after CI passes on that tag.

### Changed

- Dependencies updated. Minor and patch: react and react-dom 19.3, react-router and its three @react-router packages 8.4 (kept in lockstep), vite 8.3, zod 4.6, eslint 10.11, typescript-eslint 8.70, lucide-react 1.47, isbot, tsx and the React type packages. Majors: recharts 3, vitest 5, dotenv 18 and TypeScript 6.
- pnpm pinned to 12.6.0, up from 12.3.4.
- prisma and tsx moved from devDependencies to dependencies, since the container runs them in production: migrations on start, and the backup script.
- The Dockerfile left over from the React Router template is gone. It used npm and a package-lock.json this project never had, so it couldn't build.

### Fixed

- Chart legends keep their order under recharts 3, which otherwise sorts them alphabetically, so the order would change with the interface language. A tooltip label that recharts 3 can now pass as undefined no longer crashes the chart.
- The instrument chart's tooltip no longer lists a raw timestamp as "t: …" under each buy and sell series, which recharts 3 started adding. The summary chart's tooltip rows get their spacing back.

## [0.10.0] - 2026-09-23

### Added

- Concentration threshold can now be changed in Settings, from 5% to 30%. Allocation uses whatever you set there.
- Benchmark index can now be changed in Settings. It's a list, not a text field: only instruments with price history in euros appear, each showing how far back that history goes. Since Quoin has no way to add an instrument outside an import, you can only compare against something you hold or have held, and the setting says so. If the chosen index stops being usable, it stays selected and is flagged, instead of being quietly swapped for another one.
- When the opportunity-cost screen has no usable index, it now links to Settings to pick one.

### Changed

- The threshold slider on Allocation is gone. The threshold lives only in Settings now, and Allocation shows the value in force with a link there.

### Removed

- The BENCHMARK_SYMBOL setting in .env. If you had it set, pick the same index in Settings; until then, the benchmark is VWCE.DE.

## [0.9.0] - 2026-09-15

### Added

- English interface, alongside Spanish. Spanish stays the default; the choice lives in a quoin-locale cookie read by the server, so the page arrives already translated instead of switching after paint.
- Language setting on /settings, which also changes how figures and dates are written: 1.234,56 € in Spanish, €1,234.56 in English. English is en-GB, not en-US, since the app is euro-denominated and day-first.
- Settings screen regrouped into Apariencia, Preferencias and Cartera, each a card of rows. Moneda de visualización, Umbral de concentración and Índice de referencia show up as disabled rows for now: the layout is ready, the features aren't.

### Changed

- Every route, search param and param value moved from Spanish to English: /cartera to /portfolio, /asignacion to /allocation, /movimientos to /movements, /realizado to /realized, /coste-oportunidad to /opportunity-cost, /coste-ter to /ter-cost, /objetivo to /target, /proyeccion to /projection, /instrumentos to /instruments, /ajustes to /settings, and the same for the query params and their values. Old links and bookmarks stop working, and nothing forwards them: a redirect table for a single-user app is a permanent thing to maintain for what's really a one-off retype. URLs don't follow the interface language either, since a link is an address, not copy.
- Every user-facing string now resolves through the active locale, read with useCopy(). Numbers, currency, dates and relative time are bound to the locale too, with no locale-free formatter left to call by accident. Sorting follows the locale's collation for names and instrument types.
- The wash-sale notice on the foral tax view now comes from the copy layer instead of being assembled directly in app/lib/tax.ts.

### Fixed

- Three aria-labels were hardcoded in Spanish: the sidebar, the bottom bar and the breadcrumb. Screen-reader-only text, so nothing on screen ever gave it away.

## [0.8.0] - 2026-09-14

### Added

- Ajustes screen at /ajustes, with the theme setting: Oscuro, Claro or Sistema. Sistema follows the operating system and updates with it.
- The theme is applied before the first paint, so a light theme no longer flashes dark on load.
- Sidebar sections (Cartera, Análisis, Sistema) and a collapsed mode that folds it down to icons. Collapsed items show their name on hover.
- While you are on Realizado, Coste de oportunidad or Coste del TER, those three appear nested under Resumen in the sidebar.
- Breadcrumb in the header, replacing the back link that sat above each subpage.
- Custom dropdown replacing the native select on Instrumentos, the holdings import, the symbol mapping step and the fiscal year picker. It is searchable where the list is long.
- Custom calendar for the date field of a savings plan version, replacing the native date input.
- 404 page for an address that matches no screen.
- Full page error state with a retry button, a link to Instrumentos and the time of the last attempt.
- Info glyph beside a title or a figure, opening its explanation on hover and pinning it on click. The long intro paragraphs of Realizado, Coste de oportunidad and Coste del TER now live behind it instead of above the table.
- Shared table styles (header, row, divider, numeric cell) used by the nine tables in the app.
- Geist Mono for every figure, so amounts line up column by column.
- Chart time axis that picks day or month ticks from the range shown, instead of always printing the month.
- Styled scrollbars and a styled slider for the concentration threshold.
- Tests for the tick spacing, the calendar grid and the popover placement.

### Changed

- New colour palette in both themes, with tokens for a subtle border, body text, faint text and an accent pair. The header height is a token too, so the error state can centre itself against it.
- Stat tiles redesigned: mono figures, an optional info glyph, an arrow when the tile is a link, and a quieter inset variant for tiles inside a card.
- New primary button variant, used for the main action of each error state, with fixed heights across the three sizes.
- Charts redesigned: accent colour for value, a dashed line for aportado, legend at the top left, richer tooltip, and a donut with separated segments over a track.
- File dropzone redesigned, with a larger target and a clearer hint.
- The inflation notice only appears when something is wrong. The reference month and how far behind it runs moved into the info glyph next to the badge in the header.
- Headers of Realizado, Coste de oportunidad and Coste del TER cut down to a single line of figures.
- The glossary moved from the header into the sidebar. On mobile it stays in the header, next to a link to Ajustes.

### Removed

- The light and dark toggle in the header, replaced by the theme setting in Ajustes.
- The back link component, replaced by the breadcrumb.
- The portfolio specific error card, folded into the shared error state.

## [0.7.0] - 2026-09-11

### Added

- A "Sincronizar IPC" button on the inflation notice (Resumen and /realizado). Whenever the CPI series needs a refresh — nothing stored, a gap in the range, or data stale enough that INE may have published without us noticing — it's one click instead of a trip to the terminal. pnpm ipc:sync still works exactly as before.
- Real mode now tells you when its CPI series is stale, instead of assuming it's "a few weeks behind" just because it's running. If nobody has synced in over 35 days (past one INE publication cycle), you'll see a different, more honest notice.
- A new Quoin favicon.
- A four-step import flow ("Importar operaciones") on /cartera: drop the CSV, map any symbols we don't recognise, fetch their prices, review the summary. You can always jump back to a step you've already completed.
- The broker is detected automatically from the file's header row — no selector to get wrong. A file that matches neither Trade Republic nor Kraken is refused by name, not guessed at.
- When mapping a symbol, you now see its quote, timestamp and implied position value — so a price that's off by a multiple is caught before it's saved. pnpm prices:map benefits from the same check.
- A shared dropzone component for both import flows (holdings and operations) — each keeps parsing its own way, but neither reinvents the drop target.
- A clearer step indicator for the import modal: checked steps, the current one outlined, the rest muted. Back and Next live at the bottom, separate from the action button, so moving and doing are never the same click.
- The import summary's "Descartadas" row can now expand — for unsupported movement types only — into the date, broker and instrument behind each one. Stock splits and share deliveries can change a real position, so those stay visible; routine noise like card spending doesn't.

### Changed

- IPC sync logic moved out of the script and into a shared function, used by both the CLI and the new sync endpoint behind the button. --force-rebase stays CLI-only — it wipes a series outright, too destructive for a button — though the endpoint will now tell you when a rebase is needed.
- The "last updated" tooltip on the basis badge now reflects when we last checked INE, not when the newest stored month arrived. A sync that finds nothing new still counts as a sync.
- The "no IPC data" notices no longer tell you to run a command — the button next to them does it for you.
- Import now writes to the ledger at step 1, with the later steps only filling in symbols and prices. The button says "Importar N operaciones", not "Confirmar" — and the operations stay saved even if you close the modal early. The last step is a summary, not a completion screen.
- The import modal can no longer be closed mid-request — Escape, the backdrop, the close button all wait until it resolves. (Chrome has its own opinion on double-Escape, so we reopen the dialog if it tries to force-close while something's still in flight.)
- Closing the modal after import but before the summary now asks first, and says plainly that your operations are already saved and where to finish mapping any leftover symbols.
- Both the mapping and summary steps now point you to Instrumentos to finish any symbols you skipped — and the mapping step makes clear upfront that skipping is fine.
- Price backfill and symbol remapping logic extracted into shared functions, so the CLI and the import flow don't drift apart.
- pnpm prices:backfill now points you to pnpm prices:sync when it's done — the freshest prices you just fetched don't count as "synced" until you run it.
- A new thesis field on each instrument (Core, Conviction, Tactical) — why you're holding it, not where the trade came from. Editable from /instrumentos, protected from being overwritten on re-import.
- The thesis chip only shows up when it's not Core — no more "Core" repeated on every row of five screens.

### Removed

- LedgerEntry.sleeve. Every adapter wrote it as "Core" and nothing ever set it to anything else, so the field it powered — AVCO lots, FIFO queues, wash-sale matching — was quietly keyed by instrument alone the whole time. Nothing changes for your tax figures; the partition was never really active.
- tradeMetaKey and the sleeve filters on ledger events and movement rows — dead code nobody was calling.

### Fixed

- An instrument held under two sleeves used to show up twice: duplicated in its exposure leaf, taking two Top-5 slots, double-counted in priced/unpriced totals. One instrument, one position, now.
- A repurchase inside the wash-sale window could dodge the rule if it happened to carry a different sleeve label. Art. 43 cares about the security, not our internal bookkeeping.

## [0.6.0] - 2026-09-05

### Added

- "Refrescar precios" button on /instrumentos, syncing quotes from the screen instead of only from the CLI. The toast reports partial runs with the misses split into stale quotes and symbols the provider never answered for, rather than reporting a clean success.
- The 15 % concentration threshold is now a slider, 5 % to 30 % in steps of 1.
- Shared button, two variants (default, ghost) and three sizes (md, sm, icon), replacing eleven hand-rolled buttons that had drifted into three paddings.
- Glossary modal reachable from the header on every page: 13 terms, each a one-line definition over a collapsed worked example.
- Back link on every subpage (/realizado, /coste-oportunidad, /coste-ter, /instrument/:id).

### Changed

- prices:sync logic extracted out of the script's main into syncPrices, so the CLI and the new route share one implementation and one set of counts. The script now only formats what the function returns.
- A quote symbol mapped by two instruments now syncs both. Keying the instrument by symbol collapsed them, so one got the price and the other was reported as "no quote returned".
- Shared modal, folding the four hand-rolled ones into a single implementation: the glossary and the three method notes.
- Replaced the four separate keys holding the word "Cerrar" with one. Four keys would be four translations of the same word the day a second locale lands.
- Proyección: the "Cómo se ha calculado" card moved behind a link into its own modal, one card fewer on the page.
- Coste del TER and Coste de oportunidad: the method footnotes under their tables moved behind a link into their own modals.
- Shared notelink, the underlined link that opens a modal of explanatory text. All three sites that had one were identical but for where the link sits.
- Resumen donut now classifies by exposureKind instead of Instrument.type. Trade Republic maps both FUND and SYNTHETIC to "ETF", so a physical-gold ETC was drawn as an index fund. Categories are now Acción, Fondo de renta variable, Fondo de bonos, Materias primas and Cripto. An instrument with no exposureKind set is reported as "Sin clasificar" instead of inheriting the broker's type, so the size of that slice is how much is still unmapped.
- The sidebar keeps the parent section highlighted while on one of its subpages.
- The instrument page's two hand-rolled back links folded into the shared one.

### Fixed

- Buttons had no pointer cursor anywhere in the app. Fixed once in the base layer.
- A disabled button no longer paints its hover background.
- Resumen allocation card: donut and legend are vertically centred in the card, which the grid stretches to match the taller Top posiciones beside it.
- Expanding a leaf named the company on every line instead of the fund it came through, which is the one question the expander exists to answer. Each contribution is now named after its container; the leaf itself still takes the direct position's name.
- A leaf reached through exactly one fund did not expand at all, so that fund stayed invisible, while a leaf held directly by two instruments expanded into two lines that both read "directa". A row now expands when some contribution arrives through a fund, not when it has more than one contribution.
- The expander was unreachable without a mouse.

## [0.5.2] - 2026-08-31

### Added

- Two spacing tokens unifying row/header padding and card inset across the app.
- Shared segmented control, replacing five duplicated implementations.
- Shared component for table intro/caveat/footnote prose, replacing four copies of the boxed caveat.

### Changed

- Ten duplicated route-level ErrorBoundarys folded into one shared component. Migrated from useRouteError() to the Framework Mode prop pattern.

### Fixed

- Removed nested main in /instrumentos and /objetivo.
- Explanatory text boxes now size to their content instead of a fixed width unrelated to the page.
- Instrument-page movements table (/instrument/:id): fixed missing flexible grid track that pushed the table against the left edge.
- Foral tax table (/realizado?vista=fiscal): fixed 20px header/row misalignment.
- Unified row/header padding and column gap across all 9 tables.
- Fixed the one table header still in small caps ( coste-oportunidad).
- Removed duplicated grid template on /coste-ter.

## [0.5.1] - 2026-08-28

### Added

- The running version is shown at the foot of the sidebar. Read from package.json in the _shell loader (server-side) and passed to the sidebar as a prop, so nothing pulls node:fs or the manifest into the client bundle.
- BENCHMARK_SYMBOL env var: the opportunity-cost benchmark (/coste-oportunidad and the Resumen card) can now be changed from the default global all-world ETF. Must be an instrument already mapped and backfilled with EUR history.

### Changed

- Dependencies bumped to their latest minors/patches, runtime (Prisma 7.10, React 19.2.8, papaparse 5.7, lucide-react, isbot) and dev (eslint, tailwindcss 4.3, vitest, tsx, typescript-eslint, vite, @types/*). No API changes.

### Fixed

- Instruments screen: a TER row stayed marked as unsaved after a correct save whenever the typed form was not byte-identical to the canonical one (0.22 vs 0,22, a trailing zero, surrounding spaces). The dirty check now parses the input through the same schema that decides the write and compares fractions.
- Fund overlap matrix (/asignacion?vista=solapamiento&modo=matriz): more spacing between the row number and the fund name.

### Removed

- MARKET_DATA_API_KEY from .env.example the Yahoo price provider takes no key and nothing read the variable.

## [0.5.0] - 2026-08-26

### Added

- Bizkaia foral tax module (/realizado?vista=fiscal): capital gains for the savings base, computed the way the foral return actually pairs a sale — FIFO by lot, not the AVCO the portfolio view uses. The same disposal has two correct answers depending on the question, so computeTaxLots is a second projection over the same ledger, never a replacement: it walks the events lot by lot per fiscal year (Madrid calendar), and nothing FIFO is stored. A loss on securities repurchased within two months is flagged and excluded from that year's deductible net — a deliberate simplification, the exclusion is shown on screen rather than silently deferred the way the real rule defers it. Unused losses carry forward four years, consumed oldest-first, recomputed from the ledger on every view. The 2026 savings-base bracket scale is applied to the resulting net to show the quota.
- pnpm tax:explain — replays the foral FIFO year by year against the real ledger, printing every lot each sale consumes, so the tax figure can be checked against the broker's own history rather than trusted.
- Fund overlap (/asignacion?vista=solapamiento): how much of any two funds is the same company, as Σ min(weight_A, weight_B) over the constituents both hold — the industry formula, applied to the funds actually owned rather than to a market-wide comparator. List and matrix views, switched with ?modo=matriz. The weight is the holding's weight inside its own fund, so the figure is a property of the two funds and does not move with how much is invested in each. A fund with no composition imported is left out and counted in the header, never given a false 0%, and a fund's undecomposed residual never crosses. A fund's cash buffer is excluded from the listed contributors — two funds holding yen is a settlement artefact, not a shared bet on a company — but not from the overlap figure, which stays arithmetically true.
- Currency exposure (/asignacion?vista=divisa): which currencies the portfolio does business in, through ETFs and cross-listings rather than by where each trade settles. Buying NVIDIA on Xetra in euros is dollar exposure, and a fund domiciled and quoted in EUR is not EUR exposure unless it hedges.
- Instruments screen: a per-instrument "hedged to EUR" flag, for the case no market data can reveal — a "Physical Gold USD (EUR Hedged)" ETC quotes on the same venue in the same currency as an unhedged one and differs only in the prospectus. Set by hand, like the TER; ingestion never writes it.
- pnpm identity:resolve --refresh — re-asks every identity including the ones already resolved. The cache never re-asks what it has placed, so this is what fills a column added after the fact.

### Changed

- Identity resolution now keeps the listing's exchange code from the same OpenFIGI response it already made. No extra requests: the field was being read to disambiguate and then discarded. The code is stored and the currency derived at read time, so correcting the translation table costs nothing.
- The currency of a holding is read first from the venue its issuer published (NVDA.US), which needs no provider at all and answers for four fifths of holdings. A bare ISIN falls back to its registered country, taken only when a real listing there confirms it — OpenFIGI publishes no primary-listing flag, and every large cap is composite-listed in a dozen countries.

### Fixed

- Holdings import: a fund's cash buffer became a company leaf instead of folding into the residual. The parser intended to fold it and only ever did so by accident, through the negative-weight test — the one fixture covering it carried negative cash, so the case that actually matters, an ordinary positive buffer with a usable ticker ("JPY", "JPY CASH"), went straight through as a constituent. Both the currency code and that code appearing as a whole word of the name are now required, so Nokia (ticker NOK, and NOK is the Norwegian krone) stays a holding. Existing funds keep their cash leaves until re-imported: EtfHolding is replace-only.
- Kraken staking rewards recorded the market value on receipt only as the acquisition cost of the lot, never as income. v0.4.0 fixed the cost side (a zero there inflated every later realised gain); the income side stayed invisible. A reward now also emits a DIVIDEND event for the same value — the "rendimiento de capital mobiliario" the foral return expects — sharing the refid but with a distinct externalId so both survive the dedup key. A reward with no price for that day is still discarded, never zeroed.

## [0.4.0] - 2026-08-23

### Added

- Rebalance by contribution (/asignacion): split the next contribution across the active savings plan toward target weights without selling — no realised gain, no tax. The drift threshold shown is informative only; it never changes where the money goes.
- Projection engine (/proyeccion): p10/p50/p90 by bootstrap of each plan instrument's historical monthly returns, deterministic via a seeded PRNG. Plan and off-plan money are simulated as two correlated pots on the same drawn month. Refuses to print a figure below 60 months of shared history. Nominal and real, optional quartiles (?detalle=1). Two inverse modes: how much to contribute, and how long to reach a goal.
- pnpm projection:converge — measures, against the plan actually held, how many simulations the result needs to stop moving between seeds. Default raised from 3000 to 10000 based on a real run, not a guess.
- Opportunity cost (/coste-oportunidad): every real purchase replayed into VWCE.DE at that day's close, so "would I have more money in the index" gets an answer. Difference in euros and in MWR, plus a per-position breakdown, both sides paying the same fees.
- TER cost (/coste-ter, plus a tile on Resumen): what fund management fees cost per year, and what they add up to over the projection horizon. TER is entered by hand per instrument; an instrument without one is excluded and named rather than assumed free, so the projected cost is a floor, not an estimate.

## [0.3.0] - 2026-08-20

### Added

- Portfolio target: the savings plan now lives in Quoin (/objetivo), versioned by date, weight derived from the monthly amount. pnpm target:set <file> records a version from a plan file.
- Realised P&L by sale: /realizado lists every closed sale with cost consumed, result in € and %, holding period, grouped by year. Valued at AVCO in force at the instant of the sale — explicitly not FIFO.
- Real (inflation-adjusted) returns: a nominal/real toggle on Resumen and /realizado restates past amounts in today's purchasing power, using INE's monthly CPI (national and Bizkaia). pnpm ipc:sync fetches the series; a missing month blocks real mode instead of interpolating.
- Portfolio-level TWR and MWR, shown side by side on Resumen. XIRR via Newton-Raphson with bisection fallback; returns null rather than a guessed number when it can't solve.
- pnpm twr:explain — audits the TWR chain link by link, isolating which sub-periods drive an extreme figure and whether the cause is a real price move or a bad snapshot.
- pnpm db:backup — consistent snapshots of the live ledger via VACUUM INTO, with integrity check and 30-snapshot rotation.
- pnpm db:seed — synthetic scratch database for development, covering known bug shapes (fees, unpriced positions, partial sells).
- Destructive commands now refuse to run against anything but a confirmed local ledger.

### Fixed

- Kraken staking rewards are valued at market price on receipt instead of zero cost.
- Seeded database no longer crashes every screen: LedgerEntry.type is now constrained to the six types the domain models (FEE/TAX_WITHHOLDING/SPLIT were never modelled and no broker emits them).

## [0.2.0] - 2026-08-08

### Added

- Import fund holdings straight from an issuer's .xlsx, not only CSV — the format most issuers actually publish, so the file no longer has to be converted by hand. The workbook is rendered to CSV in the browser and fed to the existing parser unchanged; the holdings sheet is the one that parses, a disclaimer or cover sheet is skipped, and a workbook with two holdings-shaped sheets is refused rather than guessed. SheetJS loads only when a workbook is dropped and never enters the server bundle.

### Fixed

- A market-allocation export (weights by country, no securities) is no longer read as holdings with each country becoming a company: a column that is mostly country names can no longer be taken as the identity.
- The weight column can no longer also be taken as the identity — short numeric weights have the shape of tickers, which let a numeric-weight allocation file slip through.
- Classifying an instrument as a fund (EQUITY_FUND / BOND_FUND) no longer fails with "Datos no válidos": the leaf input is disabled for kinds that don't need one, and a disabled input isn't submitted, so an absent leaf is now accepted as "none".
- Position weights are shown to two decimals with a "<0,01%" floor for a holding that is tiny but real — a company reached only through a fund — across Allocation and the holdings preview, so it reads as present, at its true magnitude, not "0,0 %".
- prices:map warns when the position is closed (0 units held): a zero implied value can't sanity-check the symbol against what was paid, so the venue must be checked by hand.
- prices:backfill warns when Yahoo silently degrades a long range to weekly candles.

## [0.1.0] - 2026-07-27

First tagged release. A portfolio can be taken from a broker CSV all the way to true
look-through exposure: what you actually own once every fund is opened up, counting a
company once whether you bought it directly or it arrived inside an index.

Local-first and self-hosted throughout — no account, no server, no data leaving the
machine. Not feature-complete: the tax module and the trading sleeve are still ahead, and
fund holdings must be supplied as CSV rather than the Excel most issuers publish.

### Ledger and ingestion

- Immutable event ledger as the single source of truth; every figure is derived from it
- CSV import for Trade Republic and Kraken, idempotent by the broker's own transaction id
- Money is decimal throughout, never a float

### Market data

- Yahoo price provider behind a port, with daily history backfill
- Per-instrument quote symbols and exposure classification live only in the local
  database, never in the repository

### Screens

- **Resumen** — portfolio value, evolution, allocation by type, largest holdings
- **Cartera** — holdings with value, unrealized P&L and weight, sortable via the URL
- **Movimientos** — the full ledger, paginated via the URL
- **Instrumentos** — classify what a fund really is, and import its composition
- **Asignación** — look-through exposure, direct versus via-fund, with a concentration
  threshold
- **Detalle de activo** — TWR and money-weighted return side by side, price with trade
  marks and stepped average cost, contributed versus value

### Look-through

- One holdings parser for every issuer, with no per-provider branch: the weight column is
  found by being the one that adds up to about 100
- Fund compositions imported by dropping the issuer's CSV onto its row
- Canonical identity via OpenFIGI, so a company held directly and inside a fund counts
  once. Share classes such as GOOG and GOOGL stay separate, because they are separate
  securities
- What cannot be broken down is reported rather than spread across what is known

### Foundations

- Layered architecture (app → adapters → core) with the dependency direction enforced by
  lint
- Zod schemas as the single source of both types and validation
- 384 unit tests plus an integration test against a real SQLite database; lint, type-check,
  build and test on every push

Design rationale lives beside the code it explains, in `docs/ARCHITECTURE.md` and in the
commit history — not here.

[Unreleased]: https://github.com/aritzmmartinez/quoin/compare/v0.18.1...HEAD
[0.18.1]: https://github.com/aritzmmartinez/quoin/compare/v0.18.0...v0.18.1
[0.18.0]: https://github.com/aritzmmartinez/quoin/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/aritzmmartinez/quoin/compare/v0.16.0...v0.17.0
[0.16.0]: https://github.com/aritzmmartinez/quoin/compare/v0.15.2...v0.16.0
[0.15.2]: https://github.com/aritzmmartinez/quoin/compare/v0.15.1...v0.15.2
[0.15.1]: https://github.com/aritzmmartinez/quoin/compare/v0.15.0...v0.15.1
[0.15.0]: https://github.com/aritzmmartinez/quoin/compare/v0.14.0...v0.15.0
[0.14.0]: https://github.com/aritzmmartinez/quoin/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/aritzmmartinez/quoin/compare/v0.12.1...v0.13.0
[0.12.1]: https://github.com/aritzmmartinez/quoin/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/aritzmmartinez/quoin/compare/v0.11.1...v0.12.0
[0.11.1]: https://github.com/aritzmmartinez/quoin/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/aritzmmartinez/quoin/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/aritzmmartinez/quoin/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/aritzmmartinez/quoin/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/aritzmmartinez/quoin/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/aritzmmartinez/quoin/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/aritzmmartinez/quoin/compare/v0.5.2...v0.6.0
[0.5.2]: https://github.com/aritzmmartinez/quoin/compare/v0.5.1...v0.5.2
[0.5.1]: https://github.com/aritzmmartinez/quoin/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/aritzmmartinez/quoin/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/aritzmmartinez/quoin/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/aritzmmartinez/quoin/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/aritzmmartinez/quoin/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/aritzmmartinez/quoin/releases/tag/v0.1.0
