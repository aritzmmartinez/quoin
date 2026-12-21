import type {
  DiscardReason,
  NoticeReason,
  RowErrorReason,
} from "~/adapters/ingestion/discard";
import type {
  ExposureKind,
  InstrumentType,
  LeafKind,
  Residence,
  Thesis,
} from "~/core/domain";
import type { RepurchaseAssetClass, Territory } from "~/core/tax";
import type { GlossaryEntry, GlossaryPlace, GlossaryTopic } from "../glossary";
import type { PendingKind } from "../instrument-filters";

import type { ExcludedNotice } from "./es";
import type { Copy } from "./types";

const SETTINGS = "Settings";
const EXTERNAL_DATA = "External data";
const REFRESH_NOW = "Update now";
const REDOWNLOAD = "Download the history again";
const REFRESH_RATES = `use “${REFRESH_NOW}” on exchange rates in ${EXTERNAL_DATA} (${SETTINGS})`;
const REFRESH_CPI = `use “${REFRESH_NOW}” on the CPI in ${EXTERNAL_DATA} (${SETTINGS})`;

const DISCARD_REASON_LABELS: Record<DiscardReason, string> = {
  "swap-unpriced": "Swaps between crypto assets without a price",
  "crypto-transfer": "Crypto transfers",
  "reward-unpriced": "Rewards without a price",
  "fx-unavailable": "Trades with no exchange rate for their day",
  "invalid-crypto-code": "Crypto with an invalid asset code",
  "earn-return-unverified": "Returns from Earn not yet verified",
  "internal-move": "Moves between your Kraken wallets",
  "card-spending": "Card payments",
  "saveback-unpaired": "Saveback with no paired purchase",
  "unsupported-asset-class": "Unsupported asset class",
  unsupported: "Unsupported",
};

const DISCARD_REASON_HELP: Record<DiscardReason, string | null> = {
  "swap-unpriced": `There is no price for those dates for one of the assets in these swaps, so they were not recorded and their positions do not include them. In Instruments, open the symbol of that asset and use “${REDOWNLOAD}” with a range that reaches those dates. Then import this same file again: what is already recorded is not duplicated.`,
  "crypto-transfer": null,
  "reward-unpriced": `There is no price for those dates for the asset of these rewards, so they were not recorded and its position does not include them. In Instruments, open that asset's symbol and use “${REDOWNLOAD}” with a range that reaches those dates. Then import this same file again: what is already recorded is not duplicated.`,
  "fx-unavailable": `The ECB had no rate for the day of these trades in another currency (one from today before 16:00, or a currency it does not publish), or could not be reached, so they were not imported and do not count towards their positions. Later, ${REFRESH_RATES} and import this same file again: what is already recorded is not duplicated.`,
  "invalid-crypto-code":
    "Quoin identifies each crypto asset by its asset code (BTC, ETH…), the same at every broker, so that its purchases and sales form a single position. These rows carried something else in its place, so they were not imported and their position does not include them.",
  "earn-return-unverified":
    "Money coming back from Earn to your spot wallet. It can include the yield as well as what you put in, and Quoin has not yet checked how Kraken reports it, so it was not recorded: treating it as a move between your own wallets would lose the yield without a word. Your position of that asset may not match the broker's.",
  "internal-move":
    "Steps between your own Kraken wallets, such as allocating to Earn or taking back from it. They do not change what you hold, so they are not recorded.",
  "card-spending": null,
  "saveback-unpaired":
    "The purchase this saveback paid for was not found (one purchase of the same amount in the 7 days after it, and only one). If that purchase is in the file, it counts as your own contribution. If it is in another export, import one that covers both dates.",
  "unsupported-asset-class":
    "Rows with an asset class (the export's asset_class column) that Quoin does not read yet, such as bonds or derivatives. They were not imported. If they are purchases or sales, that asset's position does not include them and may not match the broker's.",
  unsupported: null,
};

const ROW_ERROR_LABELS: Record<RowErrorReason, string> = {
  "invalid-date": "Invalid date",
  "duplicate-id": "Same transaction id as another row, with different content",
  "invalid-number": "Invalid number",
  "missing-instrument": "No instrument identifier",
  "wrong-field-count": "Number of fields differs from the header",
  unexpected: "Unexpected fault in Quoin while reading it",
};

const NOTICE_LABELS: Record<NoticeReason, string> = {
  "account-transfer": "Transfers with another account",
  "internal-booked-as-reward": "Internal moves recorded earlier as rewards",
};

const NOTICE_HELP: Record<NoticeReason, string> = {
  "account-transfer":
    "Cash leaving this Kraken account for another account, or arriving from one. It is recorded as a withdrawal or a deposit.",
  "internal-booked-as-reward":
    "An earlier version of Quoin recorded these steps between your Kraken wallets as rewards, and they are still in the ledger as purchases in kind. They do not change what you hold, so that position includes units it should not.",
};

const THESIS_LABELS: Record<Thesis, string> = {
  CORE: "Core",
  CONVICTION: "Conviction",
  TACTICAL: "Tactical",
};

const THESIS_DESCRIPTIONS: Record<Thesis, string> = {
  CORE: "Indexed core: what holds the portfolio up and does not get touched.",
  CONVICTION:
    "A single bet I mean to hold for years — not an index, and not a trade.",
  TACTICAL: "A position taken with the exit already in mind.",
};

const TYPE_LABELS: Record<InstrumentType, string> = {
  ETF: "ETF",
  STOCK: "Stock",
  CRYPTO: "Crypto",
  BOND: "Bond",
  COMMODITY: "Commodity",
  CASH: "Cash",
};

const RESOLVES_LABELS: Record<LeafKind, (id: string) => string> = {
  COMPANY: () => "Company",
  COMMODITY: (id) => `Commodity · ${id}`,
  CRYPTO: (id) => `Crypto · ${id}`,
  UNRESOLVED: () => "Not broken down",
};

const EXPOSURE_KIND_LABELS: Record<ExposureKind, string> = {
  COMPANY: "Stock",
  EQUITY_FUND: "Equity fund",
  BOND_FUND: "Bond fund",
  COMMODITY: "Commodities",
  CRYPTO: "Crypto",
};

export const en: Copy = {
  common: {
    close: "Close",
    cancel: "Cancel",
    save: "Save",
    marketDataUnavailable: "The price source could not be reached. Try again.",
    halted: (cause: string): string =>
      `Stopped before finishing: ${cause.replace(/\.+$/, "")}. This is not a problem with one instrument, so the others were not tried.`,
    noRateExcluded: (names: readonly string[]): string => {
      const one = names.length === 1;
      return `No exchange rate: ${names.join(", ")}. ${one ? "It has" : "They have"} trades in another currency that could not be converted to euros, so ${one ? "it is" : "they are"} left out of every figure: an invented rate would give a false cost and value. The trades are still in Movements.`;
    },
    noRateTax: (names: string): string =>
      `No exchange rate: ${names}. Their trades could not be converted to euros and are not part of this calculation. Check them before using these figures in a tax return.`,
    unclassifiedTax: (names: string, citation: string): string =>
      `No repurchase rule: ${names}. Its type (bond, commodity or cash) is neither a listed security nor a crypto asset: a bond held directly yields income from movable capital, to which the repurchase rule (${citation}) does not apply, and a commodity held directly would have a rule of its own, which Quoin does not model. Its sales are computed with no repurchase rule. Check them before using these figures in a tax return.`,
  },
  notFound: {
    title: "Page not found",
    body: "That address does not match any Quoin screen.",
    home: "Go to the summary",
  },
  deviceUnclaimed: {
    title: "Quoin cannot start",
    body: "It could not check this database's sync identity, so nothing has been written. The reason is in the server log: fix it and reload.",
  },
  unsupportedResidence: {
    title: "Update Quoin",
    body: "Another device has saved a tax residence this version of Quoin does not know. Your data is untouched: update Quoin on this computer to continue.",
  },
  select: {
    empty: "No results",
  },
  datePicker: {
    placeholder: "Pick a date",
    open: "Open calendar",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    today: "Today",
    clear: "Clear",
    weekdays: ["M", "T", "W", "T", "F", "S", "S"],
    weekdayNames: [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ],
  },
  steps: {
    label: "Steps",
    done: " (done)",
    current: " (current step)",
    goTo: (label: string): string => `Back to “${label}”`,
  },
  nav: {
    brand: "Quoin",
    home: "Quoin, go to the overview",
    overview: "Summary",
    portfolio: "Portfolio",
    allocation: "Allocation",
    movements: "Movements",
    instruments: "Instruments",
    version: (v: string): string => `v${v}`,
    groups: {
      portfolio: "Portfolio",
      analysis: "Analysis",
      system: "System",
    },
    collapse: "Collapse the menu",
    expand: "Expand the menu",
  },
  theme: {
    label: "Theme",
    dark: "Dark",
    light: "Light",
    system: "System",
  },
  settings: {
    title: SETTINGS,
    subtitle: (version: string): string => `Quoin v${version} · AGPL-3.0`,
    soon: "Coming soon",
    appearance: {
      title: "Appearance",
      desc: "How Quoin looks on this device.",
      theme: { label: "Theme", hint: "Dark is Quoin's primary theme" },
    },
    preferences: {
      title: "Preferences",
      desc: "Number formatting and the language of the interface.",
      currency: {
        label: "Display currency",
        hint: "Converts every amount into this currency",
      },
      language: { label: "Language" },
    },
    tax: {
      title: "Tax",
      desc: "Which income tax rules the Tax view of Realised applies.",
      residence: {
        label: "Tax residence",
        options: {
          bizkaia: "Foral regime, NF 13/2013",
          gipuzkoa: "Foral regime, NF 3/2014",
          alava: "Foral regime, NF 33/2013",
          navarra: "Foral regime, DFLeg 4/2008",
          comun: "Mainland, Balearic Islands, Ceuta and Melilla",
          canarias: "Canary Islands, Canary time",
        } satisfies Record<Residence, string>,
        help: "Changes the savings scale, the repurchase rule, the offsetting between pools and the dividend exemption, and also the day and year each operation falls in and the time shown. What is already stored is not recalculated: the days plans take effect, the day of each price and the exchange rates already applied stay as they were.",
        ceutaMelilla:
          "The deduction for income obtained in Ceuta and Melilla is not calculated.",
      },
    },
    portfolio: {
      title: "Portfolio",
      desc: "Parameters used by the Allocation and Opportunity cost analyses.",
      threshold: {
        label: "Concentration threshold",
        hint: "A position above this is marked as concentrated",
        decrease: "Lower the threshold",
        increase: "Raise the threshold",
        above: (threshold: string): string =>
          `At ${threshold}, these are flagged`,
        loading: "Working out the look-through exposure…",
        noneAbove: (threshold: string): string =>
          `At ${threshold}, no position is flagged.`,
      },
      benchmark: {
        label: "Benchmark index",
        hint: "Used in Opportunity cost and the Summary. You can only compare against instruments you hold or have held, with a mapped symbol and a history in euros or in a currency the ECB publishes rates for",
        search: "Search ticker or name",
        since: (date: string): string => `history since ${date}`,
        unusable:
          "Unavailable: no instrument with a history that can be valued carries this symbol",
        none: "No instrument has a symbol and a history that can be valued yet. Give one a symbol in the Symbol column of Instruments: saving it downloads its history.",
      },
    },
    externalData: {
      title: EXTERNAL_DATA,
      desc: "What Quoin downloads from outside. Each source updates on its own.",
      refresh: REFRESH_NOW,
      refreshing: "Updating…",
      lastChecked: (when: string): string => `Last updated: ${when}`,
      neverChecked: "Never updated",
      dataUntil: (date: string): string => `Data up to ${date}`,
      dataUntilFor: (date: string, name: string): string =>
        `Data up to ${date}, held back by ${name}`,
      noData: "No data yet",
      prices: {
        label: "Prices",
        hint: "Yahoo Finance: open stocks and funds, and the benchmark",
      },
      cryptoPrices: {
        label: "Crypto prices",
        hint: "Market Data: Kraken. Open crypto assets with a Kraken pair",
      },
      inflation: { label: "CPI", hint: "INE: national and Bizkaia" },
      rates: {
        label: "Exchange rates",
        hint: "European Central Bank: currencies in use",
      },
    },
    devices: {
      title: "Devices",
      desc: "Paired phones sync with this computer over the local network.",
      refused: "This can only be done from within Quoin.",
      saved: {
        name: "Name saved",
        host: "Address saved",
        port: "Port saved",
        revoked: (name: string): string => `“${name}” revoked`,
      },
      name: {
        label: "Name of this computer",
        hint: "The one the phone will show when pairing",
        invalid: "The name cannot be longer than 100 characters.",
      },
      address: {
        host: {
          label: "Address of this computer",
          hint: "The local network IP the phone will use to reach it",
          hintManual:
            "Quoin cannot see this computer's IP from here. Enter it once and it will be remembered",
          placeholder: "192.168.1.20",
        },
        port: {
          label: "Sync port",
          hint: "The one published to the local network",
          database: (path: string, kind: "ledger" | "scratch" | "other") =>
            `Database: ${path} (${{ ledger: "live ledger", scratch: "scratch", other: "neither the ledger nor scratch" }[kind]})`,
        },
        save: "Save",
        invalidHost: "Enter a valid IP address or computer name.",
        invalidPort: "The port must be a number between 1 and 65535.",
      },
      pair: {
        start: "Pair a phone",
        scan: "The phone syncs with this computer over the local network, encrypted and without going through the internet.",
        steps: [
          {
            title: "Open Quoin on the phone",
            body: "Settings → Sync → Pair with your PC.",
          },
          {
            title: "Scan this code",
            body: "The phone and this computer have to be on the same network.",
          },
          {
            title: "Compare the code",
            body: "If it is the same on both, pair. If not, reject.",
          },
        ],
        expiresIn: (time: string): string => `Expires in ${time}`,
        qrLabel: "QR code to pair a phone",
        confirmTitle: (name: string): string => `Pair “${name}”?`,
        confirmBody: "Check that the code is the same on both devices.",
        code: "Code",
        confirm: "Pair",
        reject: "Reject",
        cancel: "Cancel",
        again: "Generate another code",
        expired: "The code has expired.",
        rejected: "Pairing rejected.",
        done: (name: string): string => `“${name}” is now paired.`,
        needAddress: "Enter the address of this computer first.",
        portUnavailable: (port: number): string =>
          `Port ${port} could not be opened. Check that no other program is using it.`,
      },
      list: {
        empty: "No phones paired.",
        pairedAt: (when: string): string => `Paired ${when}`,
        lastSync: (when: string, address: string): string =>
          `Synced ${when}, from ${address}`,
        neverSynced: "Not synced yet",
        revoke: "Revoke",
        confirmRevoke: (name: string): string =>
          `“${name}” will no longer be able to sync. Using it again will need a new pairing.`,
      },
      counts: {
        none: "No changes",
        ledger: (n: number): string =>
          n === 1 ? "1 transaction" : `${n} transactions`,
        instruments: (n: number): string =>
          n === 1 ? "1 instrument" : `${n} instruments`,
        targets: (n: number): string => (n === 1 ? "1 plan" : `${n} plans`),
        holdings: (n: number): string =>
          n === 1 ? "1 composition" : `${n} compositions`,
        identities: (n: number): string =>
          n === 1 ? "1 identity" : `${n} identities`,
        settings: "the residence",
        replaced: (n: number): string =>
          n === 1 ? "1 operation replaced" : `${n} operations replaced`,
        setAside: (n: number): string =>
          n === 1 ? "1 transaction set aside" : `${n} transactions set aside`,
      },
      failedPrices: (n: number): string =>
        n === 1
          ? "A download failed after the last sync. It will be tried again at the next price update."
          : `${n} downloads failed after the last sync. They will be tried again at the next price update.`,
      failedRates: (n: number): string =>
        `${n === 1 ? "An exchange rate download failed" : `${n} exchange rate downloads failed`} after the last sync. To try again, ${REFRESH_RATES}.`,
    },
  },
  fx: {
    rateConflict: {
      title: (currencies: readonly string[]): string => {
        const list = currencies.join(", ");
        return currencies.length === 1
          ? `The ECB now publishes another rate for days already stored for ${list}, so the ${list} rate series was not updated. Refreshing the rates will not help while the two differ.`
          : `The ECB now publishes another rate for days already stored for ${list}, so the rate series of ${list} were not updated. Refreshing the rates will not help while the two differ.`;
      },
      line: (
        currency: string,
        day: string,
        stored: string,
        incoming: string,
      ): string =>
        `${currency}, ${day}: stored ${stored}, the ECB gives ${incoming}`,
    },
    unrated: (
      names: readonly string[],
      currencies: readonly string[],
    ): string => {
      const one = names.length === 1;
      return `No recent exchange rate: ${names.join(", ")}. ${one ? "It is" : "They are"} quoted in ${currencies.join(", ")} and there is no ECB rate from the last week, so ${one ? "it is" : "they are"} left unvalued, like an instrument with no price. To value ${one ? "it" : "them"}, ${REFRESH_RATES}.`;
    },
    noClosesInBase: `Its price history is in another currency and there is no exchange rate for any of those dates, so it cannot be drawn in euros. To see it, ${REFRESH_RATES}.`,
    ratesUnavailableFor: (names: string): string =>
      `The ECB did not respond, so the history of ${names} was not downloaded: it is quoted in a currency with no rates stored. Try again later with “${REDOWNLOAD}” in Instruments.`,
    unratedCloses: (count: number): string =>
      count === 1
        ? "1 close is not shown: there is no exchange rate for that week."
        : `${count} closes are not shown: there is no exchange rate for those weeks.`,
    quotedIn: (currency: string): string =>
      `Quoted in ${currency}: valued in euros at the ECB rate.`,
    noRateSeries: (currency: string): string =>
      `The ECB publishes no rates for ${currency}, so this symbol cannot be valued. Pick its line on another venue.`,
    noRateSeriesHistory: (symbol: string, currency: string): string =>
      `The history of ${symbol} comes in ${currency} and the ECB publishes no rates for that currency, so nothing was changed.`,
    noRateSeriesCount: (count: number): string =>
      count === 1
        ? "1 symbol is quoted in a currency the ECB publishes no rates for, and its history was not downloaded. Change it in the Symbol column of Instruments."
        : `${count} symbols are quoted in currencies the ECB publishes no rates for, and their history was not downloaded. Change them in the Symbol column of Instruments.`,
    sync: {
      loading: "Updating ECB rates…",
      upToDate: "Exchange rates were already up to date.",
      added: (n: number): string =>
        n === 1 ? "1 exchange rate added" : `${n} exchange rates added`,
      none: "No currency other than the euro is in use.",
      error: "Exchange rates could not be updated.",
      unavailable: "The ECB is not responding. Try again later.",
      conflict: (currencies: readonly string[]): string =>
        `The ECB has revised rates already stored for ${currencies.join(", ")}: nothing was written for ${currencies.length === 1 ? "that currency" : "those currencies"}.`,
    },
  },
  glossary: {
    open: "Glossary of terms",
    title: "Glossary",
    search: "Search a term",
    noResults: "No term matches the search.",
    topics: {
      all: "All",
      returns: "Returns",
      costs: "Costs",
      portfolio: "Portfolio",
      tax: "Tax",
    } satisfies Record<GlossaryTopic | "all", string>,
    where: "Where you see it",
    places: {
      summary: "Summary",
      portfolio: "Portfolio",
      realized: "Realised",
      tax: "Realised · Tax",
      allocation: "Allocation",
      rebalance: "Allocation · Rebalancing",
      currency: "Allocation · Currency",
      overlap: "Allocation · Overlap",
      target: "Target",
      instruments: "Instruments",
      instrument: "Each instrument's page",
      opportunityCost: "Opportunity cost",
      ter: "TER cost",
      settings: "Settings",
    } satisfies Record<GlossaryPlace, string>,
    terms: [
      {
        term: "Unrealised and realised result",
        topic: "returns",
        where: ["portfolio", "realized"],
        short: "What your investments have made, in euros.",
        detail:
          "The unrealised result is what you would make if you sold today what you still hold: current value minus what it cost you. The realised one covers what you already sold, and is closed. They are shown apart because they answer different questions: «how is what I hold doing» and «how much have I actually made». That cost includes fees, because the acquisition cost includes them for tax purposes and leaving them out would flatter the return.",
      },
      {
        term: "TER",
        topic: "costs",
        where: ["ter", "instruments", "instrument"],
        short: "What managing your funds costs you a year, as a percentage.",
        detail:
          "A 0.20% TER on €10,000 is €20 a year, taken straight out of the fund's value. It never shows up as a charge on your statement, because the price the fund quotes is already net of that cost. It is the main reason two funds tracking the same index can return slightly different amounts. You enter it on Instruments, because no statement carries it. An instrument with no TER stays out of the weighted average and counts as 0% in the accumulated cost, which is why that figure is a floor, not an estimate.",
      },
      {
        term: "TWR",
        topic: "returns",
        where: ["summary", "instrument"],
        short: "Measures how the assets did, without fees.",
        detail:
          "It is a pure price mark: how your portfolio would have behaved if you had invested everything at once at the start, regardless of when each euro went in or what each trade cost you. That is why it diverges from MWR, which does account for both. Quoin computes it from the first included trade to today, whatever range the chart shows: over a year or more it is shown annualised, with what it amounts to over the whole period beside it. Under a year, it shows the return for the period, because annualising a few months would stretch one streak over a whole year. Open positions with no price are left out with all their trades, but closed ones still count.",
      },
      {
        term: "MWR / IRR",
        topic: "returns",
        where: ["summary", "instrument", "opportunityCost"],
        short: "Measures how your money did, not the asset.",
        detail:
          "It weights each contribution by how long it has been invested. If you put in €1,000 three years ago and another €1,000 last month, a rise two years ago weighs heavily in TWR, because the asset had been rising for a while, but barely at all in your MWR, because most of your money has only just arrived. Contributing bit by bit makes them diverge on purpose. It is not an error — they are different questions. It covers the same period and trades as TWR, always in nominal euros, even when the rest of the screen is in today's purchasing power: its flows are the euros that left the bank.",
      },
      {
        term: "AVCO",
        topic: "portfolio",
        where: ["portfolio", "instrument"],
        short:
          "Weighted average cost: your average purchase price, recomputed every time you buy more.",
        detail:
          "If you buy 10 shares at €100 and then 10 more at €120, your AVCO is €110. On a sale, Quoin uses that average cost to work out the gain, and it is the basis of your portfolio view and of Realised. It is not the one the tax return requires.",
      },
      {
        term: "FIFO",
        topic: "tax",
        where: ["tax"],
        short: "«First in, first out», the mandatory tax basis.",
        detail:
          "Unlike AVCO, FIFO matches each sale against the oldest purchases rather than an average price. With the same example, 10 at €100 and 10 at €120, if you sell 10, FIFO says you sold the first ones, at €100, where AVCO would have used €110. That is why the result of a sale can differ between your normal view and the Tax tab. Both are legitimate bases for different questions.",
      },
      {
        term: "Look-through exposure",
        topic: "portfolio",
        where: ["allocation"],
        short: "Seeing what is really inside your funds, not just their names.",
        detail:
          "«Holding a global index fund» does not say much on its own. What matters is which companies it contains and at what weight. Looking through, Quoin breaks each fund down into its real constituents and adds them to your direct positions, so you see your true exposure to each company and not just to the wrapper.",
      },
      {
        term: "Overlap",
        topic: "portfolio",
        where: ["overlap"],
        short: "How much the same companies repeat across two of your funds.",
        detail:
          "Two funds with different names can share a large part of their constituents. A world fund and an emerging-markets one, for instance, both hold TSMC or Samsung. If the overlap is high, holding two funds gives you less real diversification than it looks.",
      },
      {
        term: "Concentration threshold",
        topic: "portfolio",
        where: ["allocation", "settings"],
        short: "The percentage above which a position counts as too large.",
        detail:
          "There is no universal number, but 10% to 15% is a common alarm reference for a single position. Quoin marks in red whatever exceeds the threshold you set, so you decide whether it is a risk taken deliberately or something to correct.",
      },
      {
        term: "Rebalancing and drift",
        topic: "portfolio",
        where: ["rebalance", "target"],
        short: "How far your portfolio has drifted from the split you planned.",
        detail:
          "If your plan was 70% equities and 30% gold, and the rises have left it at 80 and 20, that difference is the drift. Rebalancing corrects it, and Quoin does so without selling: it directs your next contribution towards whatever has fallen behind, so as not to trigger unnecessary tax.",
      },
      {
        term: "Opportunity cost",
        topic: "costs",
        where: ["opportunityCost", "summary"],
        short:
          "What would have happened if you had always bought the index instead of your assets.",
        detail:
          "Quoin replays your own dates and amounts as if every contribution had gone into a benchmark index. The difference tells you whether picking specific assets paid off against simply indexing.",
      },
      {
        term: "Hedged currency",
        topic: "portfolio",
        where: ["currency", "instruments"],
        short: "A fund that neutralises the effect of the exchange rate.",
        detail:
          "An unhedged dollar gold fund depends on gold and on the dollar-euro rate alike. A currency-hedged one cancels that second effect with derivatives, so your result tracks the underlying asset closely, at the price of an extra cost usually already inside its TER.",
      },
      {
        term: "Nominal versus real",
        topic: "returns",
        where: ["summary", "realized"],
        short:
          "Nominal is your euros as they are. Real is adjusted for inflation.",
        detail:
          "€1,000 made today is not worth what it was three years ago, because prices have risen in between. Real mode discounts each contribution by the CPI of its own month, so the return reflects actual purchasing power and not just the figure on screen.",
      },
      {
        term: "Savings base",
        short:
          "The part of income tax where what you gain by selling and what your savings yield are taxed.",
        detail:
          "Gains and losses on sales and income from movable capital (interest, dividends and the saveback) are taxed in the savings base, on a scale of their own and apart from your salary. Each kind of income has its pool, and what one pool loses can offset the other only within your territory's limits; what is not offset carries forward to the following years. The scale, the limits and the periods depend on where you live: the tax view in Realised applies them and cites the rule for each.",
        topic: "tax",
        where: ["tax", "summary"],
      },
      {
        term: "Repurchase rule",
        short:
          "If you buy back what you sold at a loss shortly before or after the sale, that loss is deferred.",
        detail:
          "Selling at a loss and buying the same security, or a homogeneous one, within a period around the sale keeps that loss from being offset yet. It is not lost: it is deferred in proportion to what was bought back and stays on the units that acted as the repurchase, until they are sold with no new repurchase. The period and which assets it reaches depend on your territory and the kind of asset; the tax view in Realised applies the rule sale by sale and shows what is still pending.",
        topic: "tax",
        where: ["tax"],
      },
      {
        term: "Updating coefficient",
        short:
          "In Bizkaia, Gipuzkoa and Álava, the cost of what you sell is updated for the year you bought it.",
        detail:
          "Every year each Diputación approves a table that multiplies the acquisition cost (price plus purchase costs) by a coefficient for the year of purchase. What was bought years ago costs, for tax, somewhat more than you paid, and the gain shrinks; if the sale is at a loss, the loss grows. The tax view in Realised shows, for each sale, the cost before and after the update and each lot's coefficient. If Quoin has no table for the year of the sale, the cost is not updated and it says so. Navarre and the common regime have no coefficients. It has nothing to do with the nominal and real switch.",
        topic: "tax",
        where: ["tax"],
      },
    ] satisfies GlossaryEntry[],
  },
  periodReturn: {
    annual: (cumulative: string, since: string): string =>
      `annual · ${cumulative} cumulative since ${since}`,
    annualEquivalent: (period: string, since: string): string =>
      `annual · equivalent to ${period} over the period since ${since}`,
    period: (since: string): string => `for the period · since ${since}`,
    unavailable: "no solution",
  },
  range: {
    label: "Time range",
    m1: "1M",
    m6: "6M",
    y1: "1Y",
    all: "All",
    empty: "No data in this range.",
  },
  chart: {
    loading: "Loading chart",
    max: (value: string): string => `high ${value}`,
    min: (value: string): string => `low ${value}`,
  },
  basis: {
    label: "Calculation basis",
    about: "About the real basis",
    nominal: "Nominal",
    real: "Real",
    nominalHint: "Euros as they were, not adjusted for inflation",
    realHint: "Euros adjusted by the CPI",
    reference: (period: string): string => `in ${period} euros`,
    synced: (relative: string): string => `CPI updated ${relative}`,
    neverSynced: "CPI has no update date",
    perFlow:
      "Each contribution is adjusted by the CPI of its own month, not the total in one go.",
    lag: "Market value is today's: this month's CPI is not published yet, so the reference runs a few weeks behind.",
    maybeBehind:
      "The last stored CPI is several weeks old. INE may have published a month you do not have yet, and the app cannot know without asking again.",
    noIndex:
      "There is no CPI data stored, so nothing can be adjusted for inflation.",
    gaps: (periods: string): string =>
      `CPI data is missing for ${periods}. Nothing is adjusted: filling a gap by interpolation would invent a price level nobody measured.`,
    showingNominal: "Nominal amounts are shown.",
    sync: {
      action: "Sync CPI",
      loading: "Syncing CPI…",
      upToDate: "The CPI was already up to date.",
      added: (n: number): string =>
        n === 1 ? "1 month of CPI added" : `${n} months of CPI added`,
      error: "The CPI could not be synced.",
      unavailable: "INE is not responding. Try again later.",
      rebase: (series: string): string =>
        `${series}: INE has republished the CPI against a new base year. Quoin does not mix levels from two bases and cannot yet replace the series from the app, so this series is not updated: real mode keeps the months it already had.`,
    },
  },
  pagination: {
    size: "Rows per page",
    label: "Pagination",
    previous: "Previous page",
    next: "Next page",
    status: (page: number, count: number): string => `${page} / ${count}`,
    range: (from: number, to: number, total: number): string =>
      `${from}–${to} of ${total}`,
  },
  summary: {
    title: "Summary",
    status: {
      phoneSynced: (when: string): string => `Synced with the phone ${when}`,
      pricesCurrent: "Prices up to date",
      pricesOf: (day: string): string => `Prices of ${day}`,
    },
    moreViews: "More overview views",
    hero: {
      label: "Total portfolio value",
      rangeLabel: (range: string): string => `in ${range}`,
      allTimeLabel: "since inception",
      unpriced: (count: number, cost: string): string =>
        `${count} unpriced (${cost} cost)`,
      empty: "No priced positions yet.",
    },
    chart: {
      title: "Portfolio over time",
      value: "Value",
      invested: "Cost",
      building: "At least two points are needed to draw the series.",
      unpriced: (count: number): string =>
        count === 1
          ? "The chart leaves out 1 unpriced position"
          : `The chart leaves out ${count} unpriced positions`,
    },
    stats: {
      cost: {
        label: "Cost",
        sub: "Cost of what you hold: every open position, priced or not, fees included.",
      },
    },
    returns: {
      twr: "TWR",
      mwr: "MWR / IRR",
      twrAnnual: "Annual TWR",
      mwrAnnual: "Annual MWR / IRR",
      coverage: (priced: number, open: number): string =>
        `Over ${priced} of ${open} open positions`,
      nominal: "In nominal euros.",
    },
    realizedPill: "Realised and tax",
    realizedCard: {
      title: (year: number): string => `Realised ${year}`,
      base: "Savings base",
      gains: "Gains and losses",
      income: "Savings income",
      split: "Split of the base between gains and income",
      quota: "Estimated tax",
      noScale: (year: number): string => `No scale for ${year}`,
      empty: (year: number): string => `No sales or savings income in ${year}.`,
      detail: "See tax detail",
    },
    allocation: {
      title: "Allocation",
      link: "View allocation",
      empty: "No allocation data.",
    },
    top: {
      title: "Largest positions",
      count: (n: number): string => (n === 1 ? "1 position" : `${n} positions`),
      link: "View portfolio",
      empty: "No priced positions.",
    },
  },
  allocation: {
    byType: {
      title: "By type",
      hint: "What each class of instrument weighs by market value, without looking inside the funds. What has no price is left out.",
    },
    views: {
      label: "View",
      exposure: "Exposure",
      rebalance: "Rebalancing",
      currency: "Currency",
      overlap: "Overlap",
    },
    intro:
      "Your direct positions plus what you carry inside your ETFs, looking through to what each fund holds.",
    title: "Look-through exposure by value",
    legend: {
      direct: "Direct position",
      via: "Via ETFs",
      threshold: (pct: string): string => `Threshold ${pct}`,
    },
    thresholdEdit: "Change the threshold in Settings",
    stats: {
      total: "Total resolved",
      leaves: "Resolved leaves",
      unresolved: "Not broken down",
      tail: (count: number): string => `Tail (${count} leaves < 0.5%)`,
      negativeUnresolved:
        "«Not broken down» comes out negative because one of your funds carries negative cash: its holdings add up to more than 100%.",
    },
    kinds: {
      COMPANY: "company",
      COMMODITY: "commodity",
      CRYPTO: "crypto",
      UNRESOLVED: "not broken down",
    },
    splitBoth: (direct: string, via: string): string =>
      `${direct} direct · ${via} via ETFs`,
    splitDirect: "direct position",
    splitVia: "via ETFs",
    direct: "direct position",
    insideFund: (weight: string): string => `${weight} of the fund`,
    empty: "No exposure to show. Import trades and sync prices.",
    coverage: {
      title: "Breakdown coverage",
      resolved: "resolved",
      unresolved: "not broken down",
      share: (pct: string): string => `${pct} of the portfolio broken down`,
    },
    reading: {
      title: "Reading",
      lead: "Your largest concentration is ",
      isA: ": a ",
      breakdown: (direct: string, via: string): string =>
        ` of the portfolio: ${direct} held directly and ${via} through your ETFs.`,
      allDirect: " of the portfolio, all of it held directly.",
      allVia: " of the portfolio, all of it through your ETFs.",
      over: (threshold: string): string =>
        `It exceeds your ${threshold} threshold.`,
      viaNote:
        "The part that travels inside an index fund cannot be trimmed without leaving the index.",
      top3: "Three largest exposures",
      analysed: "Securities analysed",
      threshold: "Configured threshold",
      empty: "There is no resolved exposure to read yet.",
    },
  },
  currency: {
    title: "Currency exposure",
    intro:
      "Buying NVIDIA on Xetra paying euros does not give you euro exposure: that is the New York price in dollars, converted on the spot. What counts is the currency of each security's primary market, both what you hold directly and what travels inside your funds.",
    stats: {
      base: "In euros",
      foreign: "Outside the euro",
      unresolved: "Undetermined",
    },
    unresolvedLabel: "Undetermined",
    unresolvedTitle: "Why some value stays undetermined",
    unresolvedBody:
      "It is not spread across the known currencies: doing so would invent an exposure you do not have. This is where leaves with no resolved canonical identity land, along with share classes listed in more than one country (no single currency is the answer) and the part of your funds the issuer does not break down.",
    unresolvedFix:
      "Some identities were resolved before Quoin stored their primary market and still have none. Resolving them again cannot be done from the app yet, so their value stays here, undetermined.",
    hedged: (count: number): string =>
      count === 1
        ? "1 euro-hedged instrument counts as euro, not as the currency of its underlying."
        : `${count} euro-hedged instruments count as euro, not as the currency of their underlying.`,
    empty: "No currency exposure to show. Import trades and sync prices.",
  },
  overlap: {
    title: "Overlap between funds",
    intro:
      "How much of two funds is the same company: for every security both hold, the smaller of their two weights, summed. Two funds with very different names can be buying you the same thing.",
    note: "The weight is each company's weight inside its own fund, not inside your portfolio.",
    modes: {
      label: "View mode",
      list: "List",
      matrix: "Matrix",
    },
    header: (funds: number, pairs: number): string =>
      `${funds} funds · ${pairs} ${pairs === 1 ? "pair" : "pairs"}`,
    empty:
      "At least two funds with an imported composition and an open position are needed. Drop the holdings CSV onto the fund's row in Instruments. A fund with no composition is left out of the calculation, it does not count as 0%.",
    includeSold: "Include sold funds",
    includeSoldHint:
      "Funds with an imported composition but no open position today. Useful to see how much something you sold would overlap before buying it back.",
    shared: (count: number): string =>
      count === 1 ? "1 company in common" : `${count} companies in common`,
    none: "No company in common: real diversification between these two.",
    summary: (shared: string, top: string, weight: string): string =>
      `${shared} · Largest contributor: ${top} · ${weight}`,
  },
  rebalance: {
    title: "Rebalancing by contribution",
    intro:
      "Where to put the next contribution to get closer to the target without selling anything. Selling is taxed, contributing is not.",
    amount: "Next contribution",
    threshold: "Drift threshold",
    noTarget:
      "There is no target in force yet. Define your savings plan in Target and come back here.",
    goToTarget: "Go to Target",
    split: "Suggested split",
    points: (value: string): string => `${value} pts`,
    totalDrift: {
      title: "Total drift",
      now: "points now",
      after: "after this contribution",
    },
    hypothesis:
      "It is a suggestion, not an order: nothing is stored and no purchase is made.",
    columns: {
      instrument: "Instrument",
      amount: "Contribute",
      current: "Current value",
      drift: "Drift",
    },
    targetSuffix: (weight: string): string => `${weight} target`,
    total: "Total allocated",
    overThreshold: (drift: string, threshold: string): string =>
      `Your portfolio has accumulated ${drift} of drift, above your ${threshold} threshold.`,
    underThreshold: (drift: string, threshold: string): string =>
      `Your portfolio has accumulated ${drift} of drift, within your ${threshold} threshold.`,
    driftHint:
      "Percentage points between each line's current weight and its target: negative is below, positive above. The total adds up every distance. The threshold is informative: the split always fills whatever is below.",
    worsening: "Moves away from target",
    worseningHint:
      "This line receives a contribution and still drifts further from its target, because another position in the plan is overweight and is not being sold: the extra room it takes up cannot be filled with new money, only diluted. Larger contributions correct it, and selling it would be taxed.",
    unpriced: (names: string): string =>
      `No usable price, so these are left out of the split: ${names}. A missing price is not a value of zero. Give them a symbol in Instruments or, if they have one, press “Refresh prices” in Portfolio before trusting the split.`,
    offPlan: (count: number): string =>
      count === 1
        ? "1 position outside the plan"
        : `${count} positions outside the plan`,
    offPlanNote:
      "You hold these and your target does not name them. They receive no contribution: putting money there is changing the plan, and that is done in Target.",
    empty:
      "No target line can be allocated to yet. Import trades and sync prices.",
  },
  setup: {
    done: "Done",
    pending: "Pending",
    progress: (have: number, need: number): string => `${have} of ${need}`,
    steps: {
      trades: { label: "Trades imported" },
      prices: {
        label: "A price for what you hold",
        action: "Go to Instruments",
      },
      target: { label: "An active target", action: "Go to Target" },
      funds: {
        label: "Funds with their composition imported",
        action: "Go to Instruments",
      },
    },
    screens: {
      summary: {
        title: "Your trades are in",
        body: "What is missing is what your holdings are worth. Without a price, value, returns, allocation and top positions have nothing to show.",
      },
      exposure: {
        title: "Your real exposure shows up here",
        body: "It breaks down what you hold, fund by fund, into every company, metal or crypto underneath. For that it needs positions with a price.",
      },
      currency: {
        title: "Your currency exposure shows up here",
        body: "It groups what you hold by the currency of each security's primary market, inside your funds too. For that it needs positions with a price.",
      },
      overlap: {
        title: "Two funds are needed to compare",
        body: "How much of two funds is the same company. Drop each fund's composition CSV onto its row in Instruments. A fund with no composition is left out of the calculation, not counted as 0%.",
      },
      rebalance: {
        title: "How to split your contribution shows up here",
        body: "It splits what you are about to put in across the lines of your target, starting with the ones furthest from their weight. For that it needs your plan and what you already hold, with a price.",
      },
      projection: {
        title: "Your plan's projection shows up here",
        body: "It resamples the months your instruments have already lived through to estimate where the portfolio could end up if you keep contributing to your plan.",
      },
    },
  },
  ingest: {
    open: "Import trades",
    title: "Import trades",
    steps: {
      file: "File",
      mapping: "Symbols",
      prices: "Prices",
      done: "Summary",
    },
    stepOf: (current: number, total: number): string =>
      `Step ${current} of ${total}`,
    previous: "Back",
    next: "Next",
    finish: "Close",
    volatile:
      "The file does not survive a page refresh: reload now and you go back to the first step.",
    drop: "Drop your broker's CSV here",
    choose: "Choose a file",
    dropHint:
      "Trade Republic or Kraken, exactly as you download it. The broker is detected from the file's columns, there is nothing to choose.",
    unreadable: "The file could not be read.",
    unknownBroker:
      "I do not recognise this export. A Trade Republic CSV (with a transaction_id column) or a Kraken one (with a refid column) is expected.",
    failed: "The import failed.",
    invalidEncoding:
      "The file is not UTF-8: it has bytes that are not text. Download it again from the broker, without opening or saving it in another program. Nothing was imported.",
    unparseable:
      "It cannot be read as a comma-separated CSV: it has an unclosed quote or uses another separator, such as “;”. Download it again from the broker, without opening or saving it in another program. Nothing was imported.",
    missingColumn: (column: string): string =>
      `The file has no ${column} column. Nothing was imported.`,
    rowRejected: (row: string, reason: string): string =>
      `One row cannot be read (${row}: ${reason}), and Quoin needs every Kraken row to check the balances. Nothing was imported.`,
    invalidEvent: (date: string, type: string, currency: string): string =>
      `The ${type} of ${date} in ${currency} breaks the ledger's rules. This is a fault in how Quoin reads this export, not in the file: nothing was imported.`,
    krakenLegacyExport:
      "This is an old Kraken export, without the wallet column, and Quoin reads only the current format. Download a new one from Kraken and import it. Nothing was imported.",
    krakenBalanceMismatch: (
      asset: string,
      wallet: string,
      date: string,
    ): string =>
      `The ${asset} balance in “${wallet}” on ${date} does not follow from the rows before it. Quoin is not reading this file the way Kraken wrote it, so nothing was imported.`,
    analysing: "Analysing the file…",
    importing: "Importing…",
    retrying: "Valuing the rewards and swaps…",
    brokerLabel: (broker: string): string =>
      broker === "kraken" ? "Kraken" : "Trade Republic",
    detected: (broker: string): string => `${broker} detected`,
    change: "Change",
    summary: {
      total: "Trades in the file",
      imported: "New",
      completed: "Completed",
      sameOperation: "same operation",
      sameId: "another row with the same id",
      rowTypes: {
        interest: "Interest",
        deposit: "Deposit",
        withdrawal: "Withdrawal",
        transferIn: "Transfer in",
        transferOut: "Transfer out",
        transfer: "Transfer",
        directDebit: "Direct debit",
        saveback: "Saveback",
        cardPayment: "Card payment",
        cardPaymentAbroad: "International card payment",
        reward: "Reward",
        earn: "Earn",
        earnWithdrawal: "Earn withdrawal",
        spend: "Spend",
        receive: "Receive",
        trade: "Trade",
      },
      completedHelp: "Already imported, so only the missing part was added",
      corrected: "Corrected",
      correctedHelp:
        "Already imported, and this file brings something they were missing: the withholding on some interest, or that a purchase was paid in kind",
      duplicates: "Duplicates",
      instruments: "Instruments",
      discarded: "Discarded",
      errors: "With errors",
      errorsHelp:
        "These rows were not imported. Fix the file or download another and import it again: what is already recorded is not duplicated.",
      rowErrors: ROW_ERROR_LABELS,
      rowNumber: (position: number): string => `row ${position}`,
      none: "none",
      reasons: DISCARD_REASON_LABELS,
      reasonHelp: DISCARD_REASON_HELP,
      details: (count: number): string =>
        count === 1 ? "1 transaction" : `${count} transactions`,
      pendingPrice: "Rewards and swaps awaiting a price",
      pendingPriceNote:
        "They will be valued after the price step, by importing the file again.",
      positionWarning:
        "These change your balance of that asset and Quoin does not record them, so its position does not reflect them and may not match the broker's.",
      noticed: "Notices",
      notices: NOTICE_LABELS,
      noticeHelp: NOTICE_HELP,
      noInstrument: "No instrument",
    },
    nothingNew:
      "Nothing new to import: every trade in this file was already in the ledger.",
    nothingToSave:
      "Nothing to import: no trade in this file can be saved. The reasons are above.",
    confirmPending: "Continue to value the rewards and swaps",
    confirmCount: (count: number): string =>
      count === 1 ? "Import 1 trade" : `Import ${count} trades`,
    rateConflict: {
      title: (currencies: readonly string[]): string =>
        `The ECB now publishes another rate for days already stored for ${currencies.join(", ")}, so that series was not updated. Trades in that currency on a day with no stored rate are set aside with no exchange rate, and refreshing the rates will not help while the two differ.`,
    },
    appliesNow:
      "The trades are written to the ledger when you press. The following steps only add symbols and prices: closing the wizard afterwards does not undo the import.",
    closeConfirm: {
      body: (count: number): string =>
        count === 1
          ? "1 trade has already been imported and stays in the ledger even if you close now."
          : `${count} trades have already been imported and stay in the ledger even if you close now.`,
      hint: "Any missing symbols can be assigned later in the Symbol column of Instruments.",
      keep: "Carry on with the import",
      close: "Close anyway",
    },
    map: {
      title: "Quote symbols",
      intro:
        "These instruments have no symbol yet, so they cannot be valued. For a fund or a stock, map the euro-denominated Yahoo line of the right venue. For a crypto asset, its Kraken pair, such as BTC/EUR. Check the implied value before saving.",
      warning:
        "Several venues quote in euros and are still a different fund tracking the same index, or the same fund with a different entitlement per unit. Compare the implied value against what your broker says: currency alone does not catch this, magnitude does.",
      placeholder: "VWCE.DE, BTC/EUR…",
      verify: "Verify",
      verifying: "Verifying…",
      save: "Use this symbol",
      saving: "Saving…",
      saved: "Saved",
      invalid: "Invalid symbol.",
      noQuote: (symbol: string): string =>
        `Yahoo returns no price for ${symbol}. Try another venue (.DE, .MI, .PA, .AS).`,
      noQuoteCrypto: (symbol: string, code: string): string =>
        `There is no price for ${symbol}. For a crypto asset, use its Kraken pair, ${code}/EUR, or ${code}/USD where it has no euro line, valued at the ECB rate. Check the implied value before saving.`,
      price: "Price",
      impliedValue: "Implied value",
      quantity: "Units",
      stale:
        "The timestamp is old: almost always it means the wrong venue, or a very illiquid one.",
      trades: "Your latest trades against the symbol's close",
      tradeLine: (
        date: string,
        traded: string,
        close: string,
        deviation: string,
      ): string =>
        `${date}: you traded at ${traded}, the symbol closed at ${close} (${deviation})`,
      tradesOff:
        "Your trades and this symbol's closes do not match: it is almost always another venue or another class of the fund. Try another quote before saving.",
      noTrades:
        "This symbol has no closes on the dates of your trades, so they cannot be compared.",
      noDailyHistory:
        "Yahoo has no daily history for this symbol. Look for its ticker on a euro exchange (.DE, .AS…).",
      noDailyHistoryCrypto: (code: string): string =>
        `There is no daily history for this symbol. For a crypto asset, use its Kraken pair, ${code}/EUR, or ${code}/USD where it has no euro line, valued at the ECB rate. Check the implied value before saving.`,
      hasHistory:
        "This instrument already has stored prices. Change its symbol in the Symbol column of Instruments: the new history is downloaded there before the old one is removed.",
      pending: (count: number): string =>
        count === 1
          ? "1 instrument without a symbol"
          : `${count} instruments without a symbol`,
      none: "Every imported instrument already has a symbol.",
      mapped: (done: number, total: number): string =>
        `${done} of ${total} mapped`,
      canContinue:
        "You can continue without mapping them all: any missing ones can be assigned later in the Symbol column of Instruments, which also downloads their history.",
    },
    prices: {
      title: "Prices",
      intro:
        "The daily history is downloaded first, then today's quote. Both are needed: the most recent session arrives without a close in the history and only the live quote completes it.",
      range: "History",
      rangeHint:
        "The history feeds the projections: below 60 months the Projection screen shows no figure at all.",
      run: "Download prices",
      running: "Downloading prices…",
      invalid: "Invalid range.",
      nothing: "No new instrument with a symbol to update.",
    },
    done: {
      title: "Import summary",
      rewardsNeedMapping:
        "Some rewards or swaps are still unvalued because their asset has no symbol. Go back to the mapping step, give it one and carry on: the wizard will download its prices and import the file again.",
      recovered: (count: number): string =>
        count === 1
          ? "1 reward or swap recovered by valuing it with the downloaded prices"
          : `${count} rewards and swaps recovered by valuing them with the downloaded prices`,
      imported: (count: number): string =>
        count === 1 ? "1 trade imported" : `${count} trades imported`,
      corrected: (count: number): string =>
        count === 1
          ? "1 operation already imported, corrected"
          : `${count} operations already imported, corrected`,
      duplicates: (count: number): string =>
        count === 1 ? "1 duplicate skipped" : `${count} duplicates skipped`,
      discarded: (count: number): string =>
        count === 1 ? "1 operation discarded" : `${count} operations discarded`,
      candles: (count: number): string =>
        count === 1 ? "1 historical price" : `${count} historical prices`,
      synced: (count: number): string =>
        count === 1 ? "1 quote for today" : `${count} quotes for today`,
      unmapped: (count: number): string =>
        count === 1
          ? "1 instrument still has no symbol and cannot be valued."
          : `${count} instruments still have no symbol and cannot be valued.`,
      staleWarning: (count: number): string =>
        count === 1
          ? "1 symbol returned an old quote: check the venue."
          : `${count} symbols returned old quotes: check the venues.`,
      unavailable: (names: string): string =>
        `The price source could not be reached for ${names}. Try again with Refresh prices on Portfolio.`,
    },
  },
  holdings: {
    drop: "Drop the fund's holdings CSV or Excel here",
    dropHint:
      "The file works exactly as the issuer publishes it, CSV or .xlsx: there is no need to clean or convert it.",
    unreadable: "The file could not be read.",
    saveFailed: "The file was read correctly, but saving failed.",
    qualifier: (column: string): string =>
      `The same ticker can be two companies on different venues, so they are told apart by «${column}».`,
    leaves: "holdings detected",
    covered: "Covered",
    residual: "Residual",
    asOf: "Data as of:",
    asOfUnconfirmed:
      "No date in the file: today will be saved, unconfirmed. Pick a day to confirm it.",
    asOfAmbiguous: (text: string): string =>
      `The file says «${text}», which can be read two ways.`,
    identical: (date: string): string =>
      `The composition is identical to the stored one (date ${date}).`,
    identicalDateOnly: "If you save it, only the date changes.",
    identicalNothing: "If you save it, nothing changes.",
    futureDay: "The date cannot be later than today.",
    invalidDay: "The date is not valid.",
    folded: (count: number): string =>
      count === 1
        ? "1 row with no identity folds into the residual"
        : `${count} rows with no identity fold into the residual`,
    negativeResidual:
      "The residual is negative because the fund carries negative cash: its holdings add up to more than 100%. This is not an error.",
    columns: {
      identity: "Identity",
      name: "Name",
      weight: "Weight",
    },
    detected: "Detected",
    correct: "Not correct",
    showing: (shown: number, total: number): string =>
      `First ${shown} of ${total}, by weight`,
    showAll: (total: number): string => `View all ${total}`,
    showLess: "View fewer",
    filter: "Search by name or identity…",
    noMatches: "None match.",
    confirm: "Import",
    importing: "Importing…",
    cancel: "Cancel",
    replaces: "Replaces this fund's previous composition.",
    summary: (count: number, covered: string): string =>
      `${count} holdings · ${covered}`,
    none: "No composition",
    import: "Import composition",
    onlyEquityFunds: "Equity funds only.",
    notAFund: "This instrument is not an equity fund.",
  },
  instruments: {
    title: "Instruments",
    intro: "Symbol, category, TER and composition of each one.",
    why: "Why funds need classifying",
    whyBody:
      "Your broker does not say what each fund really is: Trade Republic labels both an equity ETF and a physical-gold ETC as FUND. Stocks and crypto resolve on their own from their type. ETCs and bond funds you classify here, once. This classification lives only in your local database and ingestion never overwrites it.",
    pending: {
      label: "Pending",
      noSymbol: { label: "No price symbol", sub: "Left out of the value" },
      noComposition: {
        label: "Fund without composition",
        sub: "Not in the real exposure",
      },
      noTer: { label: "Fund without TER", sub: "Not in the TER cost" },
      unclassified: {
        label: "Unclassified",
        sub: "Not in the allocation",
      },
    } satisfies Record<PendingKind | "label", unknown>,
    status: {
      complete: "Complete",
      closed: "Closed",
      noSymbol: "no symbol",
      noComposition: "no composition",
      noTer: "no TER",
      unclassified: "unclassified",
    } satisfies Record<PendingKind | "complete" | "closed", string>,
    filters: {
      label: "Filter",
      all: "All",
      pending: "Something pending",
      held: "Held",
      closed: "Closed",
      noThesis: "No thesis",
    },
    search: "Search",
    noMatch: "No instrument matches.",
    openRow: (name: string): string => `Edit ${name}`,
    rowHint:
      "Click an instrument to edit its symbol, category, TER, thesis and composition.",
    edit: {
      title: (name: string): string => `Edit ${name}`,
      category: "Category",
      categoryHint:
        "For the allocation and the real exposure. Stocks and crypto classify themselves.",
      leaf: "Leaf",
      ter: "TER",
      terHint: "The fund's yearly cost, from its factsheet.",
      thesis: "Thesis",
      hedged: "Hedged to euro",
      hedgedOn: "Yes",
      hedgedOff: "No",
      hedgedYes:
        "Counts in euros: the hedge neutralises the currency of what it holds.",
      hedgedNo: "Counts in the currency of what it holds.",
      composition: "Composition",
      replace: "Replace",
      openPage: "View page",
      cancel: "Cancel",
    },
    unmappedHint: (count: number): string =>
      count === 1
        ? "1 instrument still carries the default value and stays unresolved."
        : `${count} instruments still carry the default value and stay unresolved.`,
    columns: {
      instrument: "Instrument",
      exposure: "Exposure",
      leaf: "Leaf",
      resolvesTo: "Resolves as",
      composition: "Composition",
      symbol: "Symbol",
      ter: "TER %",
      hedged: "Currency",
      thesis: "Thesis",
      held: "Value",
      status: "Status",
    },
    hedgedShort: "Hedged",
    thesisHint:
      "The thesis says why you hold the instrument, not what it is: that is what the exposure says. It changes when your reasoning changes, so it lives here and not on the trade that bought it.",
    autoOption: (kind: string): string => `Auto: ${kind}`,
    leafPlaceholder: "XAU, BTC…",
    leafRequired: "This kind needs a leaf (e.g. XAU).",
    terInvalid:
      "The TER goes in annual per cent, between 0 and 5. A 0.22% is written 0.22.",
    invalid: "Invalid data.",
    save: "Save",
    saving: "…",
    saved: "Saved",
    closed: "Closed",
    noSymbol: "No symbol",
    noDailyHistory:
      "This symbol has no daily history. Download it again or change the symbol to its ticker on a euro exchange.",
    noDailyHistoryCrypto: (code: string): string =>
      `This symbol has no daily history. For a crypto asset, use its Kraken pair, ${code}/EUR, or ${code}/USD where it has no euro line, valued at the ECB rate. Check the implied value before saving.`,
    obsoleteVenues:
      "This composition was imported under obsolete country codes and does not merge with other funds. Drop its file on this row again.",
    resolves: RESOLVES_LABELS,
    history: {
      title: "Price symbol",
      source: (source: string, count: string, start: string | null): string =>
        start === null
          ? `${source} · no closes`
          : `${source} · ${count} closes since ${start}`,
      rebuildOne: "Rebuild history",
      assign: "Use this symbol",
      change: "Switch to this symbol",
      redownload: (symbol: string): string =>
        `Download the history of ${symbol} again`,
      range: "History",
      confirmReplace: (symbol: string): string =>
        `The daily history of ${symbol} and today's quote will be downloaded. If candles arrive, they replace the stored prices from the first one on. With the same symbol the older ones stay, and with a new one they are deleted. If none arrive, nothing is touched. Trades do not change.`,
      lost: (cutoff: string, earliest: string): string =>
        `This range starts on ${cutoff} and your current history on ${earliest}: prices before ${cutoff} will be lost.`,
      confirm: "Confirm",
      cancel: "Cancel",
      running: "Downloading…",
      done: (count: number, first: string): string =>
        count === 1
          ? `1 price downloaded from ${first}.`
          : `${count} prices downloaded from ${first}.`,
      total: (count: number, start: string): string =>
        `In all, ${count} from ${start}.`,
      noLive:
        "The source returned no quote for today: press “Refresh prices” in Portfolio later.",
      noHistory: (symbol: string): string =>
        `There is no daily history for ${symbol}. For a fund or a stock, look for its ticker on a euro exchange (.DE, .AS…). For a crypto asset, its Kraken pair, such as BTC/EUR. Nothing was changed.`,
      failed: "The download failed. Nothing was changed.",
      rebuild: "Rebuild all histories",
      rebuildConfirm: (count: number): string =>
        `The daily history of ${count === 1 ? "1 instrument" : `${count} instruments`} with a symbol will be downloaded again, one after another. Each one is replaced only if its source returns candles, whatever is older than the first candle stays, and trades are not touched. Leaving this screen stops it, but whatever was already rebuilt stays.`,
      rebuilding: (done: number, total: number): string =>
        `Rebuilding ${done} of ${total}…`,
      rebuilt: (done: number, total: number): string =>
        `${done} of ${total} histories rebuilt.`,
      rebuildFailed: "Could not rebuild:",
      coarse: (count: number, names: string): string =>
        count === 1
          ? `${names} has weekly or monthly candles from old downloads. Rebuild its history to get daily prices.`
          : `${count} instruments have weekly or monthly candles from old downloads: ${names}. Rebuild their histories to get daily prices.`,
    },
    empty: {
      title: "No instruments yet",
      body: "Each instrument shows up here once its trades are imported. Import your broker's CSV to get started.",
    },
    sync: {
      action: "Refresh prices",
      syncing: (done: number, total: number): string =>
        `Syncing prices… ${done} of ${total}`,
      nothing: "No instrument has a quote symbol yet.",
      done: (updated: number, total: number): string =>
        `${updated} of ${total} ${total === 1 ? "price updated" : "prices updated"}`,
      candles: (count: number): string =>
        count === 1
          ? "1 daily close recovered"
          : `${count} daily closes recovered`,
      failedList: "Could not update:",
      problem: {
        "no-quote": "no answer",
        stale: "stale quote",
        unavailable: "the price source could not be reached",
        error: "unexpected error",
      },
      unmappedOpen: (count: number): string =>
        count === 1
          ? "1 open position without a symbol"
          : `${count} open positions without a symbol`,
      unmappedClosed: (count: number): string =>
        count === 1
          ? "1 closed without a symbol"
          : `${count} closed without a symbol`,
      unmappedAction: "Assign one in the Symbol column.",
    },
  },
  target: {
    title: "Target",
    intro: "How much you want to put into each instrument every month.",
    versionsAbout: "How versions work",
    versionsBody:
      "The amounts are the fact and the weight is derived from them. A target is never edited: when the plan changes you store a new version with its effective date, so which target was in force on any given date stays answerable.",
    readNote: "Read the whole note",
    noteTitle: (name: string): string => `Note on “${name}”`,
    none: {
      title: "No target yet",
      body: "Write below how much you want to put into each instrument every month. It can name instruments you have not bought yet. The split of each contribution and the projection are both worked out from it.",
    },
    notYetActive: {
      title: "No target active today",
      body: "The stored versions take effect later on. They will show up here from their effective date.",
    },
    activeFrom: (date: string): string => `In force since ${date}`,
    columns: {
      instrument: "Instrument",
      amount: "Monthly amount",
      weight: "Target weight",
      realWeight: "Real weight",
    },
    realWeightHint:
      "What each line weighs today among the plan's lines, by market value. They add up to 100%; what you hold outside the plan does not count.",
    offPlanShare: (share: string, count: number): string =>
      `${share} of the portfolio is outside the plan (${count} ${count === 1 ? "position" : "positions"}).`,
    seeRebalance: "See the rebalance",
    total: "Monthly total",
    notHeld: "Not held yet",
    notImported: "Not imported yet",
    history: {
      title: "Versions",
      active: "In force",
      summary: (lines: number, total: string): string =>
        `${lines} ${lines === 1 ? "line" : "lines"} · ${total} a month`,
      delete: "Delete",
      deleting: "…",
      deleteTitle: "Delete version",
      confirmDelete: (name: string, day: string, active: boolean): string =>
        `“${name}”, in force from ${day}, will be deleted.${active ? " It is the version in force: the previous one, if any, takes over." : ""} This cannot be undone.`,
      cancel: "Cancel",
      empty: "No versions.",
      startFrom: "Start from this one",
    },
    form: {
      title: "New version",
      name: "Name",
      namePlaceholder: "Savings plan",
      activeFrom: "In force from",
      note: "Note",
      notePlaceholder: "Why the plan is changing",
      lines: "Lines",
      linesHint:
        "One per line: the instrument identifier and the monthly amount. You can include an instrument you do not hold yet.",
      linesPlaceholder: "IE00TEST0001 300\nIE00TEST0002 75",
      submit: "Save version",
      saving: "Saving…",
      invalid: "Invalid data.",
      idMismatch: (pairs: string): string =>
        `Nothing was saved. These identifiers do not match the imported ones: ${pairs}. A line joins its instrument by exact identifier, so they would never resolve.`,
      saveFailed: "The version could not be saved.",
      dayTaken: (name: string, day: string): string =>
        `Nothing was saved. "${name}" already takes over on ${day}, and a day takes one version only. Delete it first if this one replaces it.`,
    },
  },
  projection: {
    title: "Projection",
    intro:
      "If you keep contributing according to the plan in force, where the portfolio could end up.",
    noTarget:
      "There is no target in force to project. Define your savings plan in Target and come back here.",
    fromTarget: "Simulates your current plan",
    noHistory:
      "No line of your plan has price history, so there is nothing to resample. Give them a symbol in the Symbol column of Instruments: saving it downloads its history.",
    noWindow: `The lines of your plan share not a single month of history, so there is no common window to resample. Extend the shortest history in Instruments with “${REDOWNLOAD}” and a longer range.`,
    thinWindow: {
      title: "No figures yet: the window is too short",
      body: (months: number, minimum: number, instrument: string): string =>
        `Your lines share ${months} ${months === 1 ? "month" : "months"} of history and ${minimum} are needed. The window is cut short by ${instrument}, which has the least history.`,
      why: (months: number, years: number): string =>
        `This is not a warning you can skip: resampling ${months} months of one particular stretch of market and compounding them ${years * 12} months forward does not project your portfolio, it extrapolates that stretch. A figure like that reads as a forecast however many notes sit under it, and deciding how much to contribute on top of it would mean deciding on those ${months} months.`,
      fix: (instrument: string): string =>
        `In Instruments, open ${instrument} and use “${REDOWNLOAD}” with a longer range (the default is 5 years). As soon as the window reaches the minimum, the screen gives figures.`,
    },
    form: {
      title: "Parameters",
      horizon: "Horizon (years)",
      contribution: "Monthly contribution",
      goal: "Goal (optional)",
      goalPlaceholder: "1,000,000",
      submit: "Project",
      detail: "Show more detail",
      detailHint:
        "Adds the quartiles (25th and 75th percentiles) to the figures. It does not simulate again: they are two more reads of the same distribution already computed.",
    },
    figures: {
      median: (years: number): string =>
        `Median scenario in ${years === 1 ? "1 year" : `${years} years`}`,
      range: "Likely range (p10–p90)",
      quartiles: "Quartiles (p25–p75)",
      probability: "Chance of reaching the goal",
      medianHint:
        "50th percentile: half the simulations end above and half below. It is the median, not an average.",
      rangeHint:
        "Eight in ten simulations end inside this range: one in ten below it and one above. The high figure is the least firm: it is estimated from the fewest paths.",
      quartilesHint:
        "Half the simulations end inside this range. Nothing is simulated again: they are two more readings of the same distribution.",
      probabilityHint: (amount: string): string =>
        `Share of the simulated paths that end the horizon at ${amount} or more.`,
      real: (amount: string): string => `${amount} in today's euros`,
      realRange: (low: string, high: string): string =>
        `${low} – ${high} in today's euros`,
      noReal: `Without CPI data this cannot be expressed in today's euros. To get it, ${REFRESH_CPI}.`,
    },
    chart: {
      label: (low: string, median: string, high: string): string =>
        `Fan of scenarios: at the end of the horizon, between ${low} and ${high}, with the median at ${median}`,
      median: "Median",
      band: "p10–p90",
      contributed: "What you put in",
      goal: (amount: string): string => `Goal ${amount}`,
    },
    offPlan: {
      summary: (amount: string, count: number): string =>
        `${amount} in ${count} ${count === 1 ? "position" : "positions"} outside the plan`,
      show: "Show which",
    },
    how: {
      body: "Real months from your assets' history are drawn at random, with your plan's weights, thousands of times. Each path is one possible future, and the fan shows where most of them land.",
      contributed: "You will put in",
      contributedHint:
        "What you already hold simulated, plus every contribution over the horizon.",
      window: "History window used",
      paths: "Simulated paths",
      more: "More on the calculation",
    },
    method: {
      title: "How this was computed",
      resample:
        "It is not a forecast: it is a resample of the months your own instruments have already lived through. That is why it answers with a range and not a figure: a single line would pretend to know the future.",
      window: (months: number, instrument: string): string =>
        `${months} months of history are resampled, the window every line of the plan shares. It is cut short by ${instrument}, which has the least history: filling in its missing months would mean inventing them.`,
      drift: (annual: string, years: number): string =>
        `That window compounds to ${annual} a year, and that is the drift the resample extrapolates ${years} ${years === 1 ? "year" : "years"} forward. If it looks high for a long horizon, it is: look at that number before the headline.`,
      simulations: (count: number, seed: number): string =>
        `${count} simulations, seed ${seed}: the same data always gives the same result.`,
      tailNoise: (simulations: number, months: number): string =>
        `Of the three figures, the good scenario is the least firm: changing the seed alone moves it about four times as much as the other two. The window is not what limits it, because all three narrow at the same rate as simulations rise. What happens is that a tail is estimated from far fewer paths than the median. More simulations fix it, only it takes more than an order of magnitude over the ${simulations} used here, and that would make every answer to a goal more expensive. It would be reproducibility, not accuracy: what ${months} months of sample limit is the accuracy of all three figures at once, not the firmness of this one.`,
      inflation: (annual: string): string =>
        `The amount in today's euros discounts ${annual} a year, the historical average of the CPI. There is no future CPI, so inflation is assumed to resemble its own past too.`,
      fixedWeights:
        "The plan's weights stay fixed over the whole horizon and contributions arrive at the start of the month.",
      twoPots: (offPlan: string): string =>
        `The off-plan money that reaches the window (${offPlan}) is simulated separately, with its own returns and receiving no contributions, because lending the plan's variance to something else would be inventing its risk. Both pots advance on the same drawn month, so a bad month is bad for the whole portfolio at once.`,
      allOffPlanExcluded:
        "The off-plan pot comes out empty, and not because you hold nothing outside the plan: it is that none of what you hold there reaches the window, so all of it goes unsimulated.",
      noOffPlan:
        "Everything you hold is named by the plan, so there is nothing to simulate separately.",
    },
    excluded: (names: string, coverage: string): string =>
      `No price history, so these are left out of the simulation: ${names}. The remaining weights split 100% between them, so what is projected is ${coverage} of your plan, not the whole plan. Download its history in Instruments with “${REDOWNLOAD}” before trusting the range.`,
    unsimulated: (names: string, amount: string): string =>
      `${amount} in off-plan positions with less history than the window: ${names}. They are not in the figures above and are not added at the end. Freezing them at 0% for twenty years would be as false a claim as lending them the plan's return. The plan fixing the window is what stops a recent purchase from shrinking it for everything else.`,
    unpriced: (count: number): string =>
      count === 1
        ? "1 position with no usable price is left out of the starting value. A missing price is not a value of zero."
        : `${count} positions with no usable price are left out of the starting value. A missing price is not a value of zero.`,
    goal: {
      title: (amount: string): string => `To reach ${amount}`,
      contribution: (amount: string, years: number): string =>
        `Contributing ${amount} a month, the central scenario reaches the goal in ${years === 1 ? "1 year" : `${years} years`}.`,
      contributionUnreachable:
        "No monthly contribution takes the central scenario there within this horizon. Extend the term or lower the goal.",
      horizon: (amount: string, horizon: string): string =>
        `At ${amount} a month, the central scenario reaches the goal in ${horizon}.`,
      horizonNow:
        "You are already there: your portfolio is worth more than the goal.",
      horizonUnreachable:
        "At that contribution the central scenario does not reach the goal in a century.",
      caveat:
        "Both answers point at the median. The central scenario reaching it does not mean you will: half the simulations end below.",
    },
    horizonLabel: (months: number): string => {
      const years = Math.floor(months / 12);
      const rest = months % 12;
      const y = years === 1 ? "1 year" : `${years} years`;
      const m = rest === 1 ? "1 month" : `${rest} months`;
      if (years === 0) return m;
      if (rest === 0) return y;
      return `${y} and ${m}`;
    },
    hypothesis:
      "It is a simulation, not a promise: nothing is stored and no past return obliges the future.",
  },
  movements: {
    title: "Movements",
    summary: (count: number, net: string): string =>
      `${count} ${count === 1 ? "movement" : "movements"} · ${net} net flow`,
    columns: {
      date: "Date",
      type: "Type",
      instrument: "Instrument",
      quantity: "Units",
      price: "Price",
      costs: "Costs",
      amount: "Amount",
    },
    types: {
      BUY: "Buy",
      SELL: "Sell",
      DIVIDEND: "Dividend",
      DEPOSIT: "Deposit",
      WITHDRAWAL: "Withdrawal",
      INTEREST: "Interest",
    },
    inKindTypes: {
      BUY: "In-kind purchase",
      DIVIDEND: "Reward",
    },
    empty: "No movements.",
    emptyScreen: {
      title: "No movements yet",
      body: "Import your broker's CSV (Trade Republic or Kraken) to see the full ledger here.",
    },
    amountHint:
      "The amount is the real cash flow: fees included and withholdings deducted.",
    swapType: "Swap",
    swapAmountLabel: "No money moved: it is a swap",
    swapNote:
      "In a swap the amount is the market value of the units delivered or received. No money came in or went out, so it is not part of the net flow.",
    noRateLabel: "no rate",
    totals: {
      label: (year: number): string => `${year} totals`,
      contributed: (year: number): string => `Contributed in ${year}`,
      contributedHint:
        "The same as “Total contributed”, with only that year's purchases: what left the bank, fees included. What arrived in kind does not count.",
      withdrawn: (year: number): string => `Withdrawn in ${year}`,
      income: "Dividends and interest",
      fees: "Fees",
    },
    filters: {
      type: "Movement type",
      types: {
        all: "All",
        buys: "Buys",
        sells: "Sells",
        dividends: "Dividends",
        interest: "Interest",
        cash: "Deposits and withdrawals",
      },
      broker: "Broker",
      allBrokers: "Broker: all",
      year: "Year",
      allYears: "All years",
      instrument: (name: string): string => `Only ${name}`,
      clearInstrument: "Remove the instrument filter",
      noMatch: "No movement matches the filters.",
    },
    brokers: {
      "trade-republic": "Trade Republic",
      kraken: "Kraken",
    },
    monthNet: "Net for the month",
    export: "Export",
    exportHint:
      "“Export” downloads as CSV the movements shown with the current filters, with English headers, amounts in euros and a decimal point, so any spreadsheet reads it the same in any language.",
    noRate: (currency: string): string =>
      `This entry is in ${currency} and has no exchange rate to euros, so it could not be valued and counts in no figure.`,
  },
  portfolio: {
    title: "Portfolio",
    summary: (count: number, invested: string): string =>
      `${count} ${count === 1 ? "position" : "positions"} · ${invested} cost`,
    columns: {
      name: "Instrument",
      type: "Type",
      quantity: "Quantity",
      price: "Price",
      averageCost: "Average price",
      costBasis: "Cost",
      marketValue: "Value",
      unrealizedPnL: "Result",
      returnPct: "%",
      weight: "Weight",
    },
    returnPct: "Return",
    returnPctHint:
      "The unrealised result over the cost of what has a price. What has no price is left out of both figures.",
    groups: {
      equity: "Equities",
      bonds: "Fixed income",
      crypto: "Crypto",
      commodities: "Commodities",
      unclassified: "Unclassified",
    },
    groupCount: (count: number): string =>
      `${count} ${count === 1 ? "position" : "positions"}`,
    view: {
      category: "Category",
      allCategories: "All",
      grouping: "Group",
      byCategory: "By category",
      ungrouped: "Ungrouped",
      search: "Search",
      noMatch: "No position matches.",
    },
    detail: {
      isin: "ISIN",
      currency: "Currency",
      assetClass: "Asset class",
      realizedPnL: "Realised result",
      firstTrade: "First purchase",
      lastTrade: "Last trade",
      tradeCount: "Number of trades",
    },
    updatedAt: (relative: string): string => `Updated ${relative}`,
    noPrices:
      "No prices. Press “Refresh prices” or assign the missing symbols in Instruments.",
    value: (amount: string): string => `${amount} value`,
    empty: {
      title: "No positions yet",
      body: "Import your broker's CSV (Trade Republic or Kraken) to start tracking your portfolio.",
    },
    error: {
      title: "Positions could not be loaded",
      body: "Check the data source and try again.",
      retry: "Retry",
      sources: "Data sources",
      lastAttempt: (time: string): string =>
        `Last attempt at ${time} · no change to your portfolio`,
    },
    expandLabel: "View detail",
    sort: {
      by: (column: string): string => `Sort by ${column}`,
      asc: "ascending order",
      desc: "descending order",
    },
  },
  realized: {
    title: "Realised",
    about: "About the realised result",
    views: {
      label: "View",
      sales: "Sales",
      tax: (territory: string): string => `Tax (${territory})`,
    },
    intro:
      "Every closed sale, with the cost it consumed at the moment of selling. Purchase fees are already inside the cost and sale fees are subtracted from the gross.",
    avcoWarning:
      "AVCO calculation (weighted average cost), the same basis as the portfolio. It does not match the FIFO tax basis: on the tax return each sale is matched against the oldest purchases, so the result per trade will be different.",
    resultNoun: "Realised result",
    stats: {
      gains: "Gains",
      losses: "Losses",
      count: "Sales",
      winners: "At a gain",
    },
    columns: {
      date: "Date",
      name: "Instrument",
      quantity: "Units",
      price: "Price",
      grossAmount: "Gross",
      fees: "Fees",
      costBasis: "Cost",
      realizedPnL: "Result",
      returnPct: "%",
      holdingDays: "Days",
    },
    days: (count: number): string => `${count} d`,
    sales: (count: number): string =>
      `${count} ${count === 1 ? "sale" : "sales"}`,
    total: "Total",
    continued: "continued",
    empty: {
      title: "No sales yet",
      body: "When you sell something, the result of each trade will appear here.",
    },
    fiscal: {
      about: "About the tax basis",
      intro: {
        bizkaia:
          "The same sales, on a FIFO basis instead of AVCO, which is what the Bizkaia foral tax return (NF 13/2013) requires and not what the Sales tab uses. Each lot's acquisition cost is updated with the coefficients of art. 45.2 for its year of purchase, also when the result is a loss. A loss with a repurchase in the two months before or after is deferred under Art. 43 (letter g for homogeneous securities and, for transmissions from 1 January 2025, letter i for crypto assets of the same type), in the proportion repurchased, and computes when the repurchased units are transmitted. Offsetting against earlier years follows Art. 66. The repurchase arithmetic follows the DGT rulings V1403-21, V1117-21 and V3282-18 on the parallel state rule, which do not bind the Hacienda Foral.",
        gipuzkoa:
          "The same sales, on a FIFO basis instead of AVCO, which is what the Gipuzkoa foral tax return (NF 3/2014) requires and not what the Sales tab uses. Each lot's acquisition cost is updated with the coefficients of art. 45.2 for its year of purchase, also when the result is a loss. A loss with a repurchase in the two months before or after is deferred under Art. 43 (letter g for homogeneous securities and, for transmissions from 1 January 2025, letter i for crypto assets of the same type), in the proportion repurchased, and computes when the repurchased units are transmitted. Offsetting against earlier years follows Art. 66. The repurchase arithmetic is the one Quoin applies in the other territories, taken from DGT rulings on the parallel state rule, which do not bind the Hacienda Foral.",
        alava:
          "The same sales, on a FIFO basis instead of AVCO, which is what the Álava foral tax return (NF 33/2013) requires and not what the Sales tab uses. Each lot's acquisition cost is updated with the coefficients of art. 45.2 for its year of purchase, also when the result is a loss. A loss with a repurchase in the two months before or after is deferred under Art. 43 (letter g for homogeneous securities and, for transmissions from 1 January 2025, letter i for crypto assets of the same type), in the proportion repurchased, and computes when the repurchased units are transmitted. Offsetting against earlier years follows Art. 66. The repurchase arithmetic is the one Quoin applies in the other territories, taken from DGT rulings on the parallel state rule, which do not bind the Hacienda Foral.",
        navarra:
          "The same sales, on a FIFO basis instead of AVCO, which is what Navarre's income tax requires for homogeneous securities (DFLeg 4/2008, art. 43.2) and not what the Sales tab uses. A loss on a stock or ETF with a repurchase in the two months before or after does not compute under art. 39.6.f, in the proportion repurchased, and computes when the repurchased units are transmitted. Unlisted securities have one year (art. 39.6.g), and Quoin does not know which market each security trades on. Navarre's law does not mention crypto: Quoin applies FIFO per asset, and its loss counts in full because the repurchase rule speaks only of securities. Swaps are valued at the greater of the two values (art. 43.1.h). Navarre has no updating coefficients. Offsetting between the pools and against earlier years follows art. 54. The repurchase arithmetic is the one Quoin applies in the other territories, taken from DGT rulings on the parallel state rule.",
        comun:
          "The same sales, on a FIFO basis instead of AVCO, which is what income tax (Ley 35/2006) requires and not what the Sales tab uses. For crypto, it is FIFO per asset (DGT V1604-18 and V0975-22). A loss on a stock or ETF with a repurchase in the two months before or after does not compute under art. 33.5.f, in the proportion repurchased, and computes when the repurchased units are transmitted. That is the rule for securities admitted to trading on a regulated EEA market or an equivalent one (the US included, DGT V0778-25). Those not admitted have one year (art. 33.5.g), and Quoin does not know which market each security trades on. Crypto has no repurchase rule: its loss counts in full. Swaps are valued at the greater of the two values (art. 37.1.h, DGT V0999-18). Offsetting between the pools and against earlier years follows art. 49. The repurchase arithmetic follows the DGT rulings V1403-21, V1117-21 and V3282-18.",
      } satisfies Record<Territory, string>,
      yearLabel: "Tax year",
      noYears: "There are no sales or income recorded in any year yet.",
      summary: {
        netBase: "Taxable savings base",
        gainsBalance: "Capital gains and losses balance",
        incomeBalance: "Income from movable capital balance",
        pools: {
          bizkaia:
            "Income from movable capital and capital gains and losses compensate only within their own pool (Art. 66.1): the base is the sum of the positive balances.",
          gipuzkoa:
            "Income from movable capital and capital gains and losses compensate only within their own pool (Art. 66): the base is the sum of the positive balances.",
          alava:
            "Income from movable capital and capital gains and losses compensate only within their own pool (Art. 66): the base is the sum of the positive balances.",
          navarra:
            "Income from movable capital and capital gains and losses are each integrated in their own pool. One pool's negative balance offsets the other's positive one up to 25% of it, and so do earlier years' pending losses its own pool does not absorb, within the same 25% for the whole year (art. 54.2 and 54.3): the base is the sum of the positive balances.",
          comun:
            "Income from movable capital and capital gains and losses are each integrated in their own pool. One pool's negative balance offsets the other's positive one up to 25% of it, and so do earlier years' pending losses its own pool does not absorb, within the same 25% for the whole year (art. 49): the base is the sum of the positive balances.",
        } satisfies Record<Territory, string>,
        quota: "Resulting tax",
        withheld: "Recorded withholdings",
        withheldNote:
          "Withholdings are payments on account of the whole income tax, not only of the savings base, and are not subtracted from the tax. This adds up what was withheld this year on interest and dividends paid in cash and on Trade Republic's saveback, with no split between Spanish and foreign withholdings.",
        interestWithoutWithholding:
          "Some interest this year has no recorded withholding. Interest imported before this version may lack its withholding even if it had one: check it against the broker's statement.",
        scaleBar: "Savings scale · where your base falls",
        scaleCut: "Bracket cut short: not to scale",
        withheldTitle: "Withholdings",
        withheldShort:
          "Payments on account of the whole income tax: shown apart, never subtracted from the quota.",
        gainsTitle: "Gains and losses",
        gains: "Gains",
        losses: "Losses",
        consumed: "Offset with losses from earlier years",
        incomeTitle: "Savings income",
        exemptionUsed: (used: string, limit: string): string =>
          `Dividend exemption: ${used} of ${limit} used`,
        howTitle: "How it is calculated",
        how: {
          bizkaia:
            "FIFO per asset with updating coefficients (art. 45.2), a two-month repurchase rule (Art. 43) and two pools that never cross (Art. 66): an estimate, not your return.",
          gipuzkoa:
            "FIFO per asset with updating coefficients (art. 45.2), a two-month repurchase rule (Art. 43) and two pools that never cross (Art. 66): an estimate, not your return.",
          alava:
            "FIFO per asset with updating coefficients (art. 45.2), a two-month repurchase rule (Art. 43) and two pools that never cross (Art. 66): an estimate, not your return.",
          navarra:
            "FIFO per asset, a two-month repurchase rule (art. 39.6.f) and two pools that cross up to 25% (art. 54.2): an estimate, not your return.",
          comun:
            "FIFO per asset, a two-month repurchase rule (art. 33.5.f) and two pools that cross up to 25% (art. 49): an estimate, not your return.",
        } satisfies Record<Territory, string>,
        scale: (source: string): string => `Scale applied: ${source}.`,
        scaleInForce: (year: number, territory: string): string =>
          `The ${territory} scale in force since ${year} applies. If a new one is approved for this year, the tax will change.`,
        noScale:
          "No tax scale on file for this year. The tax cannot be computed.",
        costUpdate: (source: string): string =>
          `Acquisition cost updated with the coefficients of art. 45.2: ${source}.`,
        costUpdateMissing: (year: number): string =>
          `Quoin has no table of updating coefficients for sales in ${year}: the acquisition cost is not updated. If the Diputación has already published it, update Quoin.`,
      },
      net: {
        own: "Own result of the year's sales",
        nonComputable: (citation: string): string =>
          `Not computable for repurchase (${citation})`,
        integrated: "Deferred losses that compute this year",
        computable: "Computable net for the year",
        counts: (sales: number, affected: number): string =>
          `${sales} ${sales === 1 ? "sale" : "sales"}` +
          (affected > 0 ? `, ${affected} with a repurchase` : ""),
      },
      salesTitle: "Sales of the year, FIFO order",
      columns: {
        date: "Date",
        name: "Instrument",
        quantity: "Units",
        grossAmount: "Gross",
        fees: "Fees",
        costBasis: "Cost",
        realizedPnL: "Result",
      },
      washSaleBadge: "Repurchase",
      unlistedBadge: "Note",
      expand: "View detail",
      collapse: "Hide detail",
      lotsTitle: "FIFO lots consumed",
      lotsColumns: {
        acquiredAt: "Acquired",
        quantity: "Units",
        unitCost: "Unit cost",
        coefficient: "Coefficient",
      },
      historicalCost: "Cost not updated",
      updatedCost: "Updated cost",
      noCoefficient: "No table",
      washSaleReason: (
        source: string,
        repurchased: string,
        sold: string,
      ): string =>
        `${source}: ${repurchased} of the ${sold} units sold were repurchased.`,
      ownDeferredReason: (share: string, amount: string): string =>
        `${share} of the loss (${amount}) does not compute this year: it stays deferred on the repurchased units and computes when they are sold.`,
      minorDeferralReason: (share: string, cent: string): string =>
        `Purchases of the same asset fall inside the repurchase window (${share} of the units sold): the loss they defer is under ${cent} and changes no figure.`,
      carriedOverReason: (amount: string): string =>
        `The units sold carried deferred loss from earlier sales, and ${amount} moves on to the new repurchased units, even when this sale is at a gain. Its own gain is never held back.`,
      windowOpenReason: (date: string): string =>
        `Repurchase window open until ${date}: a purchase of the same asset up to that day can still defer this loss, so the year's figure may change.`,
      unlistedReason: {
        bizkaia: (date: string): string =>
          `Crypto sold before 2025: the repurchase rule for crypto assets (Art. 43.i) governs transmissions from 1 January 2025, so the loss counts in full. There is a new purchase on ${date}, and some doctrine would apply the one-year repurchase rule. This is unsettled and changes no figures.`,
        gipuzkoa: (date: string): string =>
          `Crypto sold before 2025: the repurchase rule for crypto assets (Art. 43.i) governs transmissions from 1 January 2025, so the loss counts in full. There is a new purchase on ${date}, and some doctrine would apply the one-year repurchase rule. This is unsettled and changes no figures.`,
        alava: (date: string): string =>
          `Crypto sold before 2025: the repurchase rule for crypto assets (Art. 43.i) governs transmissions from 1 January 2025, so the loss counts in full. There is a new purchase on ${date}, and some doctrine would apply the one-year repurchase rule. This is unsettled and changes no figures.`,
        navarra: (date: string): string =>
          `Crypto sold at a loss and bought again on ${date}. In Navarre the repurchase rule (art. 39.6) speaks only of securities, and no criterion for crypto assets has been published. Quoin does not defer the loss: it counts in full.`,
        comun: (date: string): string =>
          `Crypto sold at a loss and bought again on ${date}. The common regime has no specific repurchase rule for crypto assets. Art. 33.5.e (repurchase of the same asset within the following year) could apply, but the DGT has not settled it. Quoin does not defer the loss: it counts in full.`,
      } satisfies Record<Territory, (date: string) => string>,
      breakdown: {
        title: {
          "listed-security": "Repurchase of homogeneous securities",
          "fungible-crypto": "Repurchase of crypto assets of the same type",
          unclassified: "Repurchase",
        } satisfies Record<RepurchaseAssetClass, string>,
        before: (months: number): string =>
          `Acquired in the ${months} months before`,
        remainingAfter: "Position left after the sale",
        repurchaseBefore: "Count as repurchase (earlier, still held)",
        repurchaseAfter: (months: number): string =>
          `Acquired in the ${months} months after`,
        repurchased: "Units repurchased",
        share: "Non-computable share",
        nonComputable: "Non-computable loss",
        carriedOver: "Inherited deferred loss moved on",
        recipientsTitle: "Units receiving the deferred loss",
        recipientsColumns: {
          acquiredAt: "Acquired",
          quantity: "Units",
          deferredLoss: "Deferred loss",
        },
      },
      integrationsTitle: "Deferred losses that compute this year",
      integrationsBody: (citation: string): string =>
        `The repurchased units were sold with no new repurchase in their window, so the deferred loss computes now, as a line apart from the sale's own result (${citation}).`,
      integrationsColumns: {
        t: "Sale",
        name: "Instrument",
        origin: "Loss from the sale of",
        amount: "Amount",
      },
      pendingTitle: (year: number): string =>
        `Deferred losses pending at 31 December ${year}`,
      pendingBody: (citation: string): string =>
        `Still attached to units held. They count in no year until those units are sold with no new repurchase (${citation}).`,
      pendingGroupColumns: {
        saleDate: "Sale of",
        name: "Instrument",
        acquisitions: "Acquisitions",
        amount: "Amount",
      },
      pendingDetailColumns: {
        acquiredAt: "Units acquired",
        amount: "Amount",
      },
      belowCent: (cent: string): string => `< ${cent}`,
      acquisitionsCount: (count: number): string =>
        count === 1 ? "1 acquisition" : `${count} acquisitions`,
      empty: {
        title: "No sales in this year",
        body: "Pick another tax year from the dropdown.",
        incomeBody:
          "This year has no sales, but it has income: its figures are in the summary and below.",
      },
      savingsIncome: {
        title: "Income from movable capital",
        body: {
          bizkaia:
            "Interest and dividends paid in cash, and Trade Republic's saveback, which the broker declares as account income. Gross amounts. They compensate only among themselves, and a negative balance is carried to the following years (Art. 66.1.a).",
          gipuzkoa:
            "Interest and dividends paid in cash, and Trade Republic's saveback, which the broker declares as account income. Gross amounts. They compensate only among themselves, and a negative balance is carried to the following years (Art. 66).",
          alava:
            "Interest and dividends paid in cash, and Trade Republic's saveback, which the broker declares as account income. Gross amounts. They compensate only among themselves, and a negative balance is carried to the following years (Art. 66).",
          navarra:
            "Interest and dividends paid in cash, and Trade Republic's saveback, which the broker declares as account income. Gross amounts. A negative balance offsets capital gains up to 25% of their positive balance, and what is left is carried to the following years (art. 54.2 and 54.3).",
          comun:
            "Interest and dividends paid in cash, and Trade Republic's saveback, which the broker declares as account income. Gross amounts. A negative balance offsets capital gains up to 25% of their positive balance, and what is left is carried to the following years (art. 49.1.a).",
        } satisfies Record<Territory, string>,
        count: "Payments",
        gross: "Gross this year",
        byType: {
          interest: "Interest",
          saveback: "Saveback",
          dividends: "Dividends",
        },
        exempt: "Exempt dividends",
        decemberInterest:
          "December's interest is paid on 1 January and counts for this year.",
        exemptNote: (source: string, limit: string) =>
          `A stock's dividends are exempt up to ${limit} a year, but an ETF's or a fund's are not (${source}). They leave the balance, but their withholdings still count among those recorded. The two-month rule is not checked.`,
        finalNet: "Balance after carryforward",
      },
      inKind: {
        title: "Income received in kind",
        body: "Income received as units that does not enter the income pool (such as crypto rewards). Tax classification pending verification: none of it is added to any figure in this view.",
        count: "Receipts",
        gross: "Value on receipt",
        withheld: "Withheld",
      },
      carryforwardTitle: (years: number, citation: string) =>
        `Capital loss carryforward, last ${years} years (${citation})`,
      carryforwardColumns: {
        year: "Year",
        ownNet: "Own net",
        consumedFromCarryforward: "Consumed from carryforward",
        crossOffset: "Same-year cross with income",
        absorbedFromOther: "Pending income losses absorbed",
        crossedToOther: "Pending offset against income",
        finalNet: "Final net",
        pendingLossRemaining: "Pending loss",
      },
    },
  },
  opportunity: {
    title: "Opportunity cost",
    headlinePre: "Your portfolio against",
    headlinePost: "with the same purchases, dates and fees",
    about: "About opportunity cost",
    intro: (symbol: string): string =>
      `What would have happened if every purchase had gone into the index (${symbol}) instead of the asset you picked: same dates, same amounts and the same fees on both sides. Whatever is left over or missing is asset selection, not the cost of trading.`,
    taxWarning:
      "The counterfactual never sells, so it is never taxed: the gains your real sales did generate pay tax that is not deducted here. The figure is a reference for how the asset selection went, not a tax-perfect comparison.",
    nominal:
      "Every figure is nominal, not adjusted for inflation: the comparison is between two destinations for the same money, and the CPI affects both alike.",
    stats: {
      real: {
        label: "Real portfolio",
        sub: "Today's value plus what was sold",
      },
      benchmark: {
        label: "Counterfactual",
        sub: "All into the index, never selling",
      },
      difference: { label: "Difference", sub: "Real minus counterfactual" },
      realMwr: { label: "Real MWR", sub: "money-weighted" },
      benchmarkMwr: {
        label: "Counterfactual MWR",
        sub: "same money, another destination",
      },
      mwrDifference: {
        label: "MWR difference",
        sub: "Real minus counterfactual",
      },
      unavailable: "no solution",
    },
    proceeds: (amount: string): string =>
      `The real portfolio includes ${amount} of sales already cashed in: the counterfactual never sells, so leaving them out would gift it every euro you realised.`,
    table: {
      title: "By position",
      note: "Each line compares what that instrument is worth today (plus what you received on selling it) against what that same money would be worth in the index. The lines add up to the total difference.",
      noteTitle: "How to read this table",
      instrument: "Instrument",
      contributed: "Contributed",
      real: "Real",
      benchmark: "Counterfactual",
      difference: "Difference",
    },
    truncated: (n: ExcludedNotice): string => {
      const one = n.count === 1;
      return `${n.symbol}'s history starts on ${n.day}. ${n.count} ${one ? "earlier purchase" : "earlier purchases"} (${n.amount}) ${one ? "buys" : "buy"} nothing in the counterfactual: interpolating a price nobody published would be inventing it. ${one ? "It still counts" : "They still count"} in the real portfolio, so the difference favours it by that much. Open ${n.symbol} in ${n.instruments}, pick a range that reaches ${one ? "that purchase" : "those purchases"} and use “${n.redownload}”.`;
    },
    stale: (n: ExcludedNotice): string => {
      const one = n.count === 1;
      return `${n.symbol}'s last close is from ${n.day}. ${n.count} ${one ? "purchase" : "purchases"} made more than a week after that close (${n.amount}) ${one ? "buys" : "buy"} nothing in the counterfactual. ${one ? "It still counts" : "They still count"} in the real portfolio, so the difference favours it by that much. Use “${n.refresh}” in ${n.portfolio}. If you don't see the button, open ${n.symbol} in ${n.instruments} and use “${n.redownload}”.`;
    },
    gaps: (n: Omit<ExcludedNotice, "day">): string => {
      const one = n.count === 1;
      return `${n.count} ${one ? "purchase falls" : "purchases fall"} in a gap of more than a week with no ${n.symbol} close (${n.amount}). ${one ? "It buys" : "They buy"} nothing in the counterfactual. ${one ? "It still counts" : "They still count"} in the real portfolio, so the difference favours it by that much. Open ${n.symbol} in ${n.instruments} and use “${n.redownload}”. If the gap remains, the source has no data for those sessions.`;
    },
    unpriced: (names: string): string =>
      `No usable price: ${names}. They are excluded from both sides, because counting their cost without their value would invent a loss.`,
    unmapped: (symbol: string): string =>
      `No instrument is mapped to ${symbol}, so there is no index to compare against. Pick one of your instruments with price history in Settings.`,
    noHistory: (symbol: string): string =>
      `${symbol} has no price history that can be valued in euros. In Instruments, use “${REDOWNLOAD}” on its row with the longest range.`,
    chooseBenchmark: "Choose another index in Settings",
    empty: {
      title: "No purchases yet",
      body: "Import your movements so they can be replayed against the index.",
    },
  },
  ter: {
    title: "TER cost",
    about: "About the TER cost",
    intro:
      "What managing your funds costs you a year, and how much that cost adds up to projected forward. You enter the TER yourself on the instruments screen: it comes on no statement, and an instrument without one stays out of the weighted average rather than counting as free.",
    weighted: {
      label: "Weighted TER",
      sub: (coverage: string): string =>
        `Over the ${coverage} of your value with a known TER`,
    },
    annual: { label: "Annual cost", sub: "At today's pace, one year" },
    coverageOf: "of",
    coverageSuffix: "have a TER on file",
    unknown: (names: string): string =>
      `No TER on file, out of the weighted average and of the accumulated cost, which is a floor: ${names}.`,
    none: {
      title: "No instrument has a TER",
      body: "Note the TER of your funds on the instruments screen and this screen will start saying something.",
    },
    projected: {
      title: (years: number): string =>
        `Accumulated cost over ${years} ${years === 1 ? "year" : "years"}`,
      note: "A fund's price already comes net of its TER: that is how a fund works. So nothing is subtracted here — the twin that charged no fee is simulated and compared path by path, drawn month by drawn month. The difference is the fee, not sampling noise.",
      noteTitle: "How this cost is computed",
      p10: { label: "Bad scenario", sub: "10th percentile" },
      p50: { label: "Central scenario", sub: "median" },
      p90: { label: "Good scenario", sub: "90th percentile" },
      horizonPre: (years: number): string =>
        `${years} ${years === 1 ? "year" : "years"} contributing`,
      horizonPost: "a month, on top of what you already hold.",
    },
    unavailable: {
      "no-target":
        "With no target in force there is no plan to project, so the accumulated cost cannot be computed. The annual figure above still holds.",
      "no-window":
        "The plan's instruments share not a single month of history, so there is nothing to resample.",
      "thin-window": (months: number, name: string): string =>
        `The common history is ${months} months and 60 are needed. The one setting the limit is ${name}: extend it in Instruments with “${REDOWNLOAD}”.`,
    },
    table: {
      title: "By position",
      only: "Only instruments with a TER on file",
      instrument: "Instrument",
      value: "Value",
      ter: "TER",
      costShare: "Share of the cost",
      annualCost: "Annual cost",
      unknown: "No data",
    },
    link: "View TER cost",
  },
  instrument: {
    viewFallback: "Asset",
    units: (n: string): string => `${n} units`,
    value: "Value",
    unrealizedPnL: "Unrealised result",
    kpis: {
      twr: "TWR",
      mwr: "MWR / IRR",
      openCost: {
        label: "Cost of what you hold",
        sub: "average cost of what is left",
      },
      totalInvested: {
        label: "Total contributed",
        sub: "what you put in, including what was sold, excluding rewards",
      },
      buyCount: { label: "Contributions", sub: "purchases made" },
      avgBuyAmount: { label: "Average amount", sub: "per contribution" },
      ter: {
        label: "TER",
        sub: "The fund's yearly cost, from its factsheet. It is entered in Instruments.",
        value: (ter: string): string => `${ter} a year`,
        none: "No TER on file",
      },
      composition: {
        label: "Composition",
        value: (count: string, day: string | null): string =>
          day === null
            ? `${count} holdings`
            : `${count} holdings · as of ${day}`,
        none: "No composition imported",
      },
    },
    priceChart: {
      title: "Price and trades",
      price: "Price",
      avgCost: "Average cost",
      avgCostAt: (value: string): string => `Your average cost · ${value}`,
      buy: "Buy",
      sell: "Sell",
      empty: "No trades recorded.",
      noPrice:
        "No price history yet. In Instruments, give it a symbol or download its history again.",
    },
    ivvChart: {
      title: "Cost against value",
      invested: "Cost",
      value: "Value",
      building: "The value line draws itself as the price history accumulates.",
    },
    position: "Your position",
    chartView: { label: "Chart", price: "Price", position: "Your position" },
    movements: {
      title: "Movements for this asset",
      seeAll: "See all",
    },
    notFound: {
      title: "Instrument not found",
      body: "There is no instrument with that identifier.",
      back: "Back to the portfolio",
    },
  },
  meta: {
    summary: {
      title: "Summary · Quoin",
      description: "Your portfolio's value and how it has moved",
    },
    portfolio: {
      title: "Portfolio · Quoin",
      description: "Your current positions",
    },
    allocation: {
      title: "Allocation · Quoin",
      description: "Look-through exposure",
    },
    movements: {
      title: "Movements · Quoin",
      description: "Your full trade ledger",
    },
    realized: {
      title: "Realised · Quoin",
      description: "The result of your closed sales",
    },
    opportunity: {
      title: "Opportunity cost · Quoin",
      description: "Your real flows, bought in the index",
    },
    ter: {
      title: "TER cost · Quoin",
      description: "What managing your funds costs",
    },
    target: {
      title: "Target · Quoin",
      description: "Monthly savings target",
    },
    projection: {
      title: "Projection · Quoin",
      description: "Where your plan could go",
    },
    instruments: {
      title: "Instruments · Quoin",
      description: "Instrument classification",
    },
    instrument: { title: "Asset detail · Quoin", description: "" },
    settings: {
      title: "Settings · Quoin",
      description: "How Quoin looks on this device",
    },
  },
  a11y: {
    mainNav: "Main",
  },
  labels: {
    thesis: THESIS_LABELS,
    thesisDescription: THESIS_DESCRIPTIONS,
    thesisNone: "No thesis",
    thesisNoneDescription: "You have not decided yet why you hold it.",
    instrumentType: TYPE_LABELS,
    exposureKind: EXPOSURE_KIND_LABELS,
    exposureKindFallback: "Unclassified",
    residence: {
      bizkaia: "Bizkaia",
      gipuzkoa: "Gipuzkoa",
      alava: "Álava",
      navarra: "Navarre",
      comun: "Common regime",
      canarias: "Common regime · Canary Islands",
    } satisfies Record<Residence, string>,
    residenceInline: {
      bizkaia: "Bizkaia",
      gipuzkoa: "Gipuzkoa",
      alava: "Álava",
      navarra: "Navarre",
      comun: "common regime",
      canarias: "common regime · Canary Islands",
    } satisfies Record<Residence, string>,
  },
};
