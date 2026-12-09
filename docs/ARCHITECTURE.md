# Architecture — Quoin

Personal, self-hosted, local-first investment webapp. Open source.
Zero hosting cost, minimal maintenance, portable across a future relocation.

## Project shape (decision B)

**A single React Router app** (framework mode, SSR) with **folder boundaries**, not a
monorepo. `core` is pure TypeScript with no framework dependency, so extracting it into a
package the day there's a second consumer (CLI, Tauri) is mechanical. Setting up workspaces
now would pay complexity for portability not yet exercised.

## Layers and dependency direction

```
app (routes, components, root)  ->  adapters  ->  core
```

The direction points inward and is **enforced by lint** (`no-restricted-imports` per folder,
no heavy plugins):

- `app/core/**` pure domain. MUST NOT import from `adapters` or `app`.
- `app/adapters/**` implement core's ports. May use `core`, NOT `app`.
- `app/**` (rest) may use everything.

Convention: internal imports always use the `~/...` alias.

### app — interface language

`Locale` is `es | en`, Spanish by default, stored in a `quoin-locale` cookie and parsed
once in the `root` loader. Components read the copy with `useCopy()` and the formatters
with `useFormat()`, both over that loader's data — the same route-loader read the
calculation basis already used, so there is no context provider. Anything outside a
component (pure helpers, loaders, actions, `meta`) takes the copy as an argument.

Three decisions worth keeping:

- **`Copy` is `typeof es`, and `es` is deliberately not `as const`.** Literal types would
  force every other locale to repeat the Spanish strings verbatim; widened to `string`,
  `en: Copy` turns a missing or misspelled key into a compile error. That type is the only
  thing standing between an eleven-hundred-key object and a string that silently stays
  Spanish forever.
- **Formatters have no default locale; collators do.** `createFormat(locale)` exports no
  free `formatMoney`, because a Spanish figure under an English label is unfalsifiable on
  screen — `1.234,56` is a valid English number too. The collation tag defaults to `es-ES`,
  because a name list in the wrong collation is a different order, not a wrong number.
- **URLs are English and do not follow the locale.** One route tree, no `/en/` prefix: a
  link is an address, not copy, and localising it would make the same link mean different
  things to two people.

### core

- `domain/` value objects (Money as string + decimal.js), ledger event types, exposure leaves, `resolveIntrinsic` / `resolveWithHoldings` / `canonicaliseLeaves`, `InflationIndex` + `Period` / `periodOf` / `deflate` and the `Revalue` function every projection takes to work in real terms, the portfolio target and `getActiveTarget`
- `ports/` interfaces: `LedgerRepository`, `InstrumentRepository`, `MarketDataProvider`, `PriceRepository`, `HoldingsRepository`, `SecurityIdentityResolver`, `SecurityIdentityRepository`, `InflationRepository`, `TargetRepository` (planned: `FxProvider`)
- `projections/` pure functions: `walkAvco` and the two views over it (`computePositions`, `computeRealizedGains`), `computeTradeMeta`, `computeMarketValues`, `computeCostBasisTimeline`, `computeInvestedVsValueSeries`, `computePortfolioSummary` / `computeAllocation` / `computeTopPositions`, `computeReturns` and `computePortfolioReturns` over the shared `xirr` solver, `computeExposures` (look-through), `computeCurrencyExposure`, `computeFundOverlap` / `computeAllFundOverlaps`, `realBasis`, `deriveTargetWeights`, `computeRebalance`, `computeProjection` / `projectionWindow` / `solveContribution` / `solveHorizon`
- `tax/` the capital-gains projection of the residence's territory (Bizkaia, Gipuzkoa, Álava or Navarra _foral_, or régimen común), separate from `projections/` because it answers a different question about the same ledger: `walkFifo` (the shared FIFO fold, in the one trade order core fixes), `assessWashSales` (how much of each loss sale was repurchased, and by which units), `walkDeferredLosses` (where each non-computable loss travels and when it computes), `computeTaxHistory` (one pass over the whole ledger) with `taxYearOf` / `computeTaxLots` (one fiscal year) and `carryforwardPools` over it, and `territory.ts` (`TerritoryRules`: citations, scales, repurchase and swap rules, carryforward years, the cross limit, the unlisted notice, the updating coefficients). `Territory` is `"bizkaia" | "gipuzkoa" | "alava" | "navarra" | "comun"` — Spanish IRPF, not a multi-country abstraction.

### adapters

- `ingestion/` `TradeRepublicCsvAdapter` + `KrakenCsvAdapter` (CSV -> events; filter card spending / non-BTC crypto; dedup by transaction id) and `holdings/`, one issuer-agnostic parser for fund compositions
- `persistence/` Prisma 7 + SQLite (schema, generated client, and the repositories behind every port: ledger, instrument, price, holdings, identity, inflation and target)
- `marketdata/` `YahooMarketDataProvider` (stocks and funds) and `KrakenMarketDataProvider` (crypto, `OHLC` daily candles and the last trade, one request a second for the whole process) behind the `MarketDataProvider` port; `MarketDataRouter` sends each `quoteSymbol` to the provider `quoteSourceOf` names (a `BASE/QUOTE` pair is Kraken's, anything else Yahoo's). How a Kraken answer becomes quotes is pure, in `core/prices/kraken.ts`, and pinned by the `kraken` contract for the mobile client
- `identity/` `OpenFigiIdentityResolver` behind the `SecurityIdentityResolver` port; maps an ISIN or a ticker to a share-class FIGI
- `inflation/` `ine/`, the consumer price index from INE's Tempus3 API (national and Bizkaia), parsed pure and separately from the fetch that feeds it
- `fx/` (planned) exchange rates for non-EUR quotes

#### The holdings parser has no per-issuer branch

Six real issuer exports were used to build it and none of them needed a rule of its
own. The trick is that the **weight column is the one whose values add up to about
100**, a signal that survives translation, reformatting and rebranding — and that
doubles as verification, since a file where nothing adds up is not a holdings table and
saying so beats importing half of one. The identity column is picked by ISIN shape and
then by being mostly unique, which is what stops a `Region` column of `US` and `JP` from
passing as tickers.

A ticker alone is not an identity: in one global fund `SAN` was Banco Santander in
Madrid and Sanofi in Paris, `MRK` was Merck & Co and Merck KGaA, and `6526` was
Socionext and Airoha — ninety collisions in one file. Identities therefore carry their
venue (`SAN.ES`), folded to ISO country codes so two issuers spelling it `US` and
`United States` agree. Same principle as a quote symbol being `IBE.MC` and not `IBE`.

#### Canonical identity closes the gap between issuers

Venue qualification is not enough, because issuers disagree on _what_ to publish: some
give an ISIN, others only a ticker, and they share hundreds of companies. Both are
mapped to a **share-class FIGI**, the level that links one share class across countries.
Composite FIGI would only link venues within a country and leave the gap open; the
instrument-level FIGI is per listing and would leave every venue separate.

Tickers are sent without an exchange code, because OpenFIGI speaks Bloomberg's exchange
vocabulary rather than ISO. Every listing comes back and only unanimity resolves; when
candidates disagree, the venue decides first (structured data) and the issuer's own name
second. If neither decides, the resolution is refused — a leaf keeps its raw identity and
still reports the right value, it just does not merge. A wrong merge would silently claim
a holding that does not exist, which is worse than not merging.

Resolution happens at import time and is cached permanently, misses included; no screen
ever touches the network. Lookups run in descending weight order, which is what makes an
unauthenticated run usable: the endpoint allows ten per request and twenty-five requests
a minute, so five thousand constituents would take twenty minutes — but nearly all of
them sit in the long tail, and a budget of a couple of hundred already covers every row
a person can see.

## Projections that needed a decision

Eight of them, written down here because the reasoning is not visible in the code and was
otherwise only in a commit message.

#### One AVCO walk, two projections

`computePositions` (what is held now) and `computeRealizedGains` (what each sale produced)
are two views over the same fold, `walkAvco`. They started as separate implementations of
the same arithmetic, which is how the portfolio total and the per-sale breakdown begin to
disagree; a test now asserts the sum of the sales matches the portfolio's realised total to
the cent. **AVCO is the portfolio view only.** FIFO exists for the foral return and is a
deliberately separate projection — the same sale has two correct answers depending on which
question is being asked, and merging them would lose that. (The FIFO half is its own
subsection below.)

#### Real returns deflate flow by flow, never the total

Every contribution entered with a different purchasing power, so each one is restated **at
its own month inside the AVCO fold** and only then averaged. Deflating the finished total
would apply one month's index to money that arrived across years, and it would flatter the
result. The seam is one optional `Revalue` argument threaded through `walkAvco`,
`computeCostBasisTimeline` and `computeInvestedVsValueSeries`, so a projection is nominal
or real by what it is handed, not by a second implementation.

The month of a trade is Madrid's, never UTC's, and the reference month is the last one INE
has **published**, which lags by a few weeks. Both lines of the evolution chart are
restated — invested at each contribution's date, value at each price mark's — because
restating one and not the other turns plain inflation into a gap between them. A month with
no published level is reported and disables real mode; it is never interpolated.

#### The savings plan stores euros and derives weights

A plan is written in euros per month ("300 into FTSE"), so euros are the fact and
`deriveTargetWeights` is a view of them. Storing both invites the day they disagree — the
same mistake as storing a leaf total beside its contributions. Versions are resolved by
`activeFrom`, never by `createdAt`, and a version is never edited: changing the plan records
the next one, so "what was I aiming at in March" stays answerable. A line may name an
instrument never bought, which is why `PortfolioTargetLine.instrumentId` carries no foreign
key.

#### XIRR refuses rather than guesses

One shared solver (`projections/xirr.ts`): Newton-Raphson, with bisection behind it because
Newton alone wanders off on irregular flows and returns a confident number nobody can
defend. It returns `null` — never a stand-in — for fewer than two flows, for flows that all
carry the same sign (the rate is undefined), and for non-convergence; the UI states the
absence. Portfolio TWR is **not** an average of the per-instrument figures: it links the
sub-period returns between value points with each period's flow removed. Both figures stay
nominal even under the real basis, because the flows are the euros that actually left the
bank. A compounded return is unauditable as a scalar, so `explainPortfolioTwr` exposes the
chain link by link and `pnpm twr:explain` ranks it.

#### The projection simulates two pots, and refuses when the window is thin

Where the plan could end up is a bootstrap: months are drawn with replacement from the
window every planned line shares, and the result is reported as p10/p50/p90 because a
single line would pretend to know the future. Two decisions carry it.

**Money the plan names and money it does not are separate pots.** The planned one receives
the contributions at target weights; everything else held compounds at its own weights and
is never funded, because lending the plan's return distribution to a position the plan does
not mention is the same error as pro-rating an `UNRESOLVED` leaf. Both pots advance on the
**same drawn month index** — drawing separately would treat the two halves of the portfolio
as independent and understate a bad month. A held position that does not cover the whole
window is reported with its value and left out; adding it flat at 0% would be as false a
claim as lending it the plan's returns, and letting it shorten the window would let last
month's purchase shrink the sample everything rests on.

**Below sixty shared months the screen prints no number at all.** Resampling one market
regime and compounding it for decades extrapolates that regime, and a caveat under a large
figure stops being read — the same rule that has a CPI hole disable real mode outright.
`projectionWindow` is separate from the simulation precisely so the refusal can name the
limiting instrument without simulating anything.

The loop is the one place floats are allowed: it reports a guess, and a Monte Carlo median
quoted to the cent claims a precision the method does not have. `Money` still guards the
boundaries. How many paths to draw is **measured, not chosen** — `pnpm projection:converge`
reports how far each percentile moves between seeds at several simulation counts, as a
standard deviation rather than a range (a range grows with the seed count and makes two
runs incomparable) and fitted over the whole grid rather than its end rows. The tail is
about four times noisier than the median at any count, because it is estimated from far
fewer of the drawn paths; it converges at the same `1/√N` all the same, and the screen says
so rather than implying more history would settle it.

#### Currency exposure: the country comes from outside, OpenFIGI only confirms it

Which currencies the portfolio does business in is a question about the securities held,
not about where each trade settled — buying NVIDIA on Xetra in euros is dollar exposure.
The provider does not answer it directly: OpenFIGI's `/mapping` response carries no
`currency` field (`currency` is a request filter only), and it publishes no primary-listing
flag — every large cap is composite-listed in a dozen countries, so a first version that
refused on "more than one country" refused 99% of an already-resolved set.

So the country is **supplied from outside and OpenFIGI only confirms it**, in three
branches, in order: (1) the venue the issuer published in the holdings file (`NVDA.US`) —
a fact, no provider, and four fifths of holdings are venue-qualified; (2) a bare ISIN
proposes its registered country, taken **only if** a row of that share class actually
carries that country's code — the prefix never decides alone, which is what keeps Accenture
(`IE...`, no Irish listing) from being reported as EUR; (3) anything else is unresolved and
reported at full value in its own bucket, never pro-rated. `SecurityIdentity.exchCode`
stores the confirmed code and the currency is **derived at read** through a Bloomberg→ISO
table (`bloombergCurrency`), so a wrong entry is a one-line fix, not a re-resolution of
thousands of identities. That table is held to a higher bar than the ISO→Bloomberg one it
looks like the inverse of: a wrong entry there is a wrong currency on screen with nothing
to catch it, where the other only narrows an already-ambiguous set.

The fold is over **contributions, never over leaves**: one company held directly and
through a hedged fund is one leaf and two different currency exposures, so folding at the
leaf would have to pick one. Hedging is a property of the vehicle and is in no market data
— `Instrument.hedgedToBase` is set by hand and excluded from `InstrumentWriteData`, like
`ter`. This view converts nothing: valuation has already put every price in euros at the
ECB rate (`pricesInBase`), so it labels and sums, and the currency it reports comes from
the leaf, never from the currency the quote line trades in.

#### Fund overlap: `Σ min(weight)`, and the residual never crosses

How much of two funds is the same company is the industry measure,
`Σ min(weight_A, weight_B)` over the companies both hold. The weight is the holding's
weight **inside its own fund** (the composition that sums to ~1), never its weight in the
portfolio — overlap is a property of the two funds, and how much is invested in each does
not change how alike they are. There is no division anywhere, so an empty intersection is
an exact `0`, never `NaN`.

A fund with no composition imported is left out and counted in the header, never given a
false 0%, and an `UNRESOLVED` leaf (a fund's own undecomposed residual) never crosses:
pro-rating it would invent a shared bet that is not there. A fund's cash buffer is
dropped from the **listed contributors** — two funds holding yen is a settlement artefact,
not a shared position — but kept in the **overlap figure itself**, which stays
arithmetically the sum of the minimums. The screen is scoped to open positions: a closed
fund is not part of today's concentration.

#### The foral return is FIFO, and it is a separate projection

The tax return, foral or común, pairs a disposal with the **oldest lots first**, where the
portfolio view uses AVCO. `walkFifo` is the counterpart to `walkAvco` — one fold, per
instrument queue, that both `computeTaxLots` (one fiscal year) and
`carryforwardPools` (the target year and the four before it) are views over. The
fiscal year is the residence zone's calendar, the same timezone rule as `periodOf`. Nothing FIFO is
persisted: every figure is recomputed from the ledger on read, so it can never drift from
the events, and the AVCO realised view is untouched beside it.

Two rules carry the domain. **Art. 43 defers a loss; it does not delete it.** A loss
sale with homogeneous securities (the same instrument) acquired in the two months before
or after is non-computable **in proportion to the units repurchased**, and that part stays
attached to the repurchasing units until they are transmitted with no new repurchase in
their own window — then it computes in that year, as a line of its own. That sale is
assessed whether it is at a gain or at a loss: if it has a repurchase, the deferral moves
on to the new units, while the sale's own gain is never held back. The arithmetic follows
the DGT's rulings on the parallel state rule (V1403-21 for purchases before the sale: only
what is still held counts, `min(before, R)`, and the later transmissions must be
definitive at a gain or at a loss; V1117-21 for purchases after: proportional; V3282-18
for the chain), which do not bind the Hacienda Foral and are cited as the best criterion
available. Crypto-assets are outside the rule — the DGT does not treat them as securities
admitted to trading — and are injected as a set of ids from the app layer, because core
cannot read `Instrument.type`. A crypto loss rebought within a year carries a notice and
changes no figure. Before and after are decided by instant under one total order (`ts`,
then BUY before SELL, then `externalId`) that core fixes for both the FIFO fold and the
rule, rather than trusting the repository's `orderBy`. A unit repurchases one sale only,
assigned to the oldest sale first; that, and which held units receive a deferral, are
Quoin's own criteria and say so beside the code. Because a year can depend on a sale from
any earlier year, everything is **one pass over the whole ledger** split into years
afterwards, never a per-year recomputation. **Carryforward is recomputed, not tracked.** `carryforwardPools`
walks `targetYear − 4 .. targetYear` over that single pass, consuming pending losses
oldest-first; restricting the window to four years is what enforces expiry without storing
a countdown. A deferred loss counts in the year it computes, so a year that ends negative
because of one starts that loss's four years there (Art. 66).

**The bracket scale is keyed by year.** `TerritoryRules.savingsScales` holds the savings-base brackets per
`(territory, year)` with the norm that set them as a `source` string; `getTaxScale` returns
`null` for a year not on file and the screen states the absence rather than applying a
stale scale. Same rule as the plan storing euros and deriving the weight: a rate is data,
and a superseded scale is a wrong number that looks right.

Never cite an NF 13/2013 article number that has not been checked against the actual text.
Two were fabricated during development (`Art. 47.2`, `Art. 71` — both plausible, both
wrong; the real ones are Art. 43 and Art. 66). A guessed-but-plausible citation invites a
trust nobody earned. `Art. 47.2` was wrong as the repurchase rule; since NF 6/2025 it exists
with other content (FIFO for fungible crypto-assets of the same type, NF 13/2013 consolidated
at 01/01/2026) and is cited only for that.

## Persistence (Prisma 7 + SQLite)

- **Prisma 7** uses a query compiler and **requires a driver adapter**: SQLite uses
  `@prisma/adapter-better-sqlite3` + `better-sqlite3` (native module; compiled on install).
- ESM `prisma-client` generator with `output` inside the persistence layer
  (`app/adapters/persistence/generated/`, gitignored). The client lives where it can be used,
  and the lint boundary keeps `core` from importing it.
- The connection URL lives in **`prisma.config.ts`** (Prisma 7), not in the datasource block.
- **Models**: `Instrument` (master, key = ISIN or symbol; `quoteSymbol` for price lookups,
  `exposureKind`/`exposureLeafId` for look-through, `ter` for the annual fee,
  `hedgedToBase` for a currency-hedged vehicle and `thesis` for why it is held — all six set
  by CLI or the instruments screen, never by ingestion, and omitted from
  `InstrumentWriteData` at the type level so a re-import cannot clobber them),
  `LedgerEntry` (immutable ledger), `PriceSnapshot`
  (append-only price history, `@@unique([instrumentId, asOf])`), `EtfHolding` (a fund's
  published composition), `InflationIndex` (monthly CPI levels), `InflationSync` (one row per
  sync attempt, including one that finds nothing new — which is the whole point: it answers
  "has anybody checked", where the newest `InflationIndex` row answers "what do the euros on
  screen mean", and one timestamp cannot do both), `PortfolioTarget` +
  `PortfolioTargetLine` (the savings plan, one version per `activeFrom`, one line per
  instrument per version) and `SecurityIdentity` (the identity cache). Every
  amount/quantity/price/weight is a `String` (decimal) -> operated on with decimal.js.
  `@@unique([source, externalId])` makes ingestion idempotent.
- **`InflationIndex` rows carry their `base`, unlike `PriceSnapshot`.** A past price is a
  fact that never changes; a past index level is republished against a new reference year
  every few years. Append-only alone would keep the old levels beside the new ones and every
  ratio spanning the boundary would be wrong, in the flattering direction — so `ipc:sync`
  refuses on a base change until told to rebase the series wholesale.
- `EtfHolding` is **replace-only, not append-only** like price history: a holdings file is a
  snapshot of what a fund holds today, not an event that happened, so appending would keep
  constituents that have left the index. The residual — cash, derivatives and rounding — is
  derived at read time and never stored beside the weights, because storing both invites the
  day they disagree.
- Repositories implement core's ports (`LedgerRepository`, `InstrumentRepository`,
  `PriceRepository`); the loader reads snapshots persisted by `prices:sync` and never hits the
  network in a request.

### Database setup

```bash
cp .env.example .env    # DATABASE_URL -> data/quoin.sqlite
pnpm install            # builds better-sqlite3 + generates the client (postinstall)
pnpm run db:deploy      # creates the database and applies every migration
pnpm run db:studio      # (optional) GUI to inspect the data
```

### In the Docker image

The container never uses `db:migrate`. Its entrypoint runs `prisma migrate deploy` on every
start against the ledger in the `/app/data` volume, so a new image migrates the live ledger
with nobody watching. That is why it backs up first when a migration is pending and a ledger
exists, and refuses to start if the backup fails: a ledger that cannot be backed up is never
migrated. It does not back up on a start with nothing pending, because each backup rotates
the 30-file window and a restart loop would push every good snapshot out.

## Non-negotiable principles

- **Ledger as the source of truth.** Immutable transactions; everything else is derived.
  Pragmatic implementation (ledger + derived queries), no CQRS.
- **Money as a string + decimal.js.** Never `number`. Never the ORM's Decimal on SQLite.
- **ISIN as the instrument key** (an identifier; crypto uses its symbol).
- **Fragile integrations behind a port**, with manual/CSV import as the always-works fallback.
- **What cannot be broken down is reported, never spread.** An undecomposed fund becomes an
  `UNRESOLVED` leaf carrying its own value; pro-rating it across the leaves we do know would
  invent a concentration. The same rule applies inside a fund: one published with only its top
  ten resolves to eleven leaves, ten companies and a large unknown.
- **Contributed is what left the bank, fees included** — one definition, shared by the cost
  basis, the invested timeline and the XIRR cash flows. The foral rule puts inherent costs
  inside the acquisition value, and excluding them flatters returns. TWR is the exception on
  purpose: it works from price marks, and a fee is not a price. TWR is how the **asset** did,
  MWR how **my money** did; under monthly contributions they diverge, and that is the point.
- **Derived figures are never stored beside their inputs.** A leaf total, a target weight, a
  base year: each is computed on read. Storing both invites the day they disagree, which is
  exactly how the fee bug happened.
- **Contributions are kept, not summed.** "NVIDIA 11.2%" is not actionable; "9.7% held
  directly, 1.5% inside the index funds" is, because only the first part is a decision.

## Data and secrets (public repo)

The code is public; data and credentials, NEVER. `data/`, `*.sqlite`, `*.csv`, `.env` and
`credentials*` are gitignored. `.env.example` documents the variables without values.
Quote symbols (which reveal holdings) live only in the local DB, never in the repo.

The Docker image is public too, so `.dockerignore` excludes the same user data from the build
context, `*.xlsx` included, even though no `COPY` names it. The database is a volume, never a
layer.

## Stack

React Router 8 (SSR) · React 19 · strict TypeScript (`noUncheckedIndexedAccess`) ·
Tailwind v4 · Lucide · Zod · Recharts · Papa Parse ·
SQLite + Prisma 7 (better-sqlite3 adapter) · decimal.js · Vitest ·
Docker (`node:24-trixie-slim`, amd64 + arm64).

No form library, and no component library either. Every mutation is a native React Router
`action` — five of them: the savings plan, the instruments screen, and the three endpoints
behind the import, price-sync and IPC-sync buttons — each validating with the same Zod
schema the CLI uses, so there is one source for the vocabulary rather than a second
definition living in the browser.

The controls are hand-built for the same reason (`ui/Select.tsx`, `ui/DatePicker.tsx`,
`ui/Hint.tsx`, all placed by the pure `popover-place.ts`): a native `<select>` popup and a
native date picker are drawn by the operating system, so they ignore the palette and cannot
carry a description per option. The cost is honest and worth stating — both post through a
hidden input, so with JavaScript disabled a form still submits, but only with the value it
was rendered with. The screens that mutate are already interactive ones; nothing that only
_reads_ the portfolio depends on this.
