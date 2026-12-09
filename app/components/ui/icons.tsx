import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import Alert02 from "@hugeicons/core-free-icons/Alert02Icon";
import ArrowDown01 from "@hugeicons/core-free-icons/ArrowDown01Icon";
import ArrowDownRight01 from "@hugeicons/core-free-icons/ArrowDownRight01Icon";
import ArrowLeft01 from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowReloadHorizontal from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon";
import ArrowRight01 from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowUpRight01 from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import BalanceScale from "@hugeicons/core-free-icons/BalanceScaleIcon";
import Bank from "@hugeicons/core-free-icons/BankIcon";
import BookOpen01 from "@hugeicons/core-free-icons/BookOpen01Icon";
import Calendar03 from "@hugeicons/core-free-icons/Calendar03Icon";
import Cancel01 from "@hugeicons/core-free-icons/Cancel01Icon";
import Certificate01 from "@hugeicons/core-free-icons/Certificate01Icon";
import ChartIncrease from "@hugeicons/core-free-icons/ChartIncreaseIcon";
import ChartLineData01 from "@hugeicons/core-free-icons/ChartLineData01Icon";
import CheckmarkCircle02 from "@hugeicons/core-free-icons/CheckmarkCircle02Icon";
import Computer from "@hugeicons/core-free-icons/ComputerIcon";
import Csv01 from "@hugeicons/core-free-icons/Csv01Icon";
import DashboardSpeed01 from "@hugeicons/core-free-icons/DashboardSpeed01Icon";
import Delete02 from "@hugeicons/core-free-icons/Delete02Icon";
import Download04 from "@hugeicons/core-free-icons/Download04Icon";
import Euro from "@hugeicons/core-free-icons/EuroIcon";
import Globe from "@hugeicons/core-free-icons/GlobeIcon";
import GoldIngots from "@hugeicons/core-free-icons/GoldIngotsIcon";
import History from "@hugeicons/core-free-icons/HistoryIcon";
import Home01 from "@hugeicons/core-free-icons/Home01Icon";
import InformationCircle from "@hugeicons/core-free-icons/InformationCircleIcon";
import Layers01 from "@hugeicons/core-free-icons/Layers01Icon";
import Loading03 from "@hugeicons/core-free-icons/Loading03Icon";
import Location01 from "@hugeicons/core-free-icons/Location01Icon";
import MinusSign from "@hugeicons/core-free-icons/MinusSignIcon";
import Moon02 from "@hugeicons/core-free-icons/Moon02Icon";
import PercentCircle from "@hugeicons/core-free-icons/PercentCircleIcon";
import PieChart from "@hugeicons/core-free-icons/PieChartIcon";
import PlusSign from "@hugeicons/core-free-icons/PlusSignIcon";
import QrCode from "@hugeicons/core-free-icons/QrCodeIcon";
import ReceiptDollar from "@hugeicons/core-free-icons/ReceiptDollarIcon";
import Search01 from "@hugeicons/core-free-icons/Search01Icon";
import SearchRemove from "@hugeicons/core-free-icons/SearchRemoveIcon";
import Settings01 from "@hugeicons/core-free-icons/Settings01Icon";
import SidebarLeft from "@hugeicons/core-free-icons/SidebarLeftIcon";
import SmartphoneWifi from "@hugeicons/core-free-icons/SmartphoneWifiIcon";
import Tag01 from "@hugeicons/core-free-icons/Tag01Icon";
import Target02 from "@hugeicons/core-free-icons/Target02Icon";
import Tick02 from "@hugeicons/core-free-icons/Tick02Icon";
import Unlink01 from "@hugeicons/core-free-icons/Unlink01Icon";
import Upload04 from "@hugeicons/core-free-icons/Upload04Icon";
import Wallet01 from "@hugeicons/core-free-icons/Wallet01Icon";
import Wifi01 from "@hugeicons/core-free-icons/Wifi01Icon";
import type { ComponentType } from "react";

export interface IconProps {
  size?: number;
  strokeWidth?: number;
  className?: string;
}

export type IconComponent = ComponentType<IconProps>;

const STROKE = {
  stroke: "currentColor",
  strokeWidth: "1.5",
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const RING = [
  "circle",
  { ...STROKE, cx: "12", cy: "12", r: "9.25", key: "0" },
] as const;

const GLOBE: IconSvgElement = [
  RING,
  [
    "path",
    {
      ...STROKE,
      key: "1",
      d: "M7.6 3.7C6.6 4.6 5.8 5.2 6.4 6.2C7 7.2 6.6 8 7.2 8.8C7.6 9.4 7.4 10 8.2 10.4C9 10.8 9.6 11.2 10.2 11.8C10.6 12.2 10.4 12.8 10.8 13.4C11.4 14.4 11.6 15.6 12 16.8C12.4 17.8 12.8 18.8 13.4 19.6C14.2 18.6 14.6 17.4 15.6 16.6C16.6 15.8 17.2 14.6 17.6 13.4C17.8 12.6 17.2 12 16.2 11.8C15.2 11.6 14.4 11.4 13.6 11C12.8 10.6 12 10.8 11.6 10.2C11.4 9.6 11.8 9 12.6 9C13.4 9 13.8 8.4 14.6 7.8C15.4 7.2 16.4 7 17 6.2C17.4 5.6 17.8 5.4 18.4 5.3",
    },
  ],
  [
    "path",
    {
      ...STROKE,
      key: "2",
      d: "M20.6 8.5C19.6 9 19 10 19.4 11.2C19.7 12 20.4 12.6 21.1 13.4",
    },
  ],
  [
    "path",
    {
      ...STROKE,
      key: "3",
      d: "M3 10C4 10.2 4.8 11 5 12C5.2 13 4.6 14 3.6 15.8",
    },
  ],
];

const COIN: IconSvgElement = [
  RING,
  [
    "path",
    {
      ...STROKE,
      key: "1",
      d: "M8.64 12H13.34M8.64 12V8.97C8.64 8.44 8.64 8.18 8.8 8.02C8.97 7.85 9.23 7.85 9.76 7.85H13.34C14.46 7.85 15.36 8.78 15.36 9.93C15.36 11.07 14.46 12 13.34 12M8.64 12V15.03C8.64 15.56 8.64 15.82 8.8 15.98C8.97 16.15 9.23 16.15 9.76 16.15H13.34C14.46 16.15 15.36 15.22 15.36 14.07C15.36 12.93 14.46 12 13.34 12M10.31 7.85V6.4M10.31 17.6V16.15M13.01 7.85V6.4M13.01 17.6V16.15",
    },
  ],
];

function icon(data: IconSvgElement, name: string): IconComponent {
  function QuoinIcon({ size = 20, strokeWidth = 1.5, className }: IconProps) {
    return (
      <HugeiconsIcon
        icon={data}
        size={size}
        strokeWidth={strokeWidth}
        className={className}
        aria-hidden
        focusable={false}
      />
    );
  }
  QuoinIcon.displayName = `Icon.${name}`;
  return QuoinIcon;
}

export const Icon = {
  home: icon(Home01, "home"),
  portfolio: icon(Wallet01, "portfolio"),
  allocation: icon(PieChart, "allocation"),
  movements: icon(History, "movements"),
  target: icon(Target02, "target"),
  projection: icon(ChartIncrease, "projection"),
  instruments: icon(Layers01, "instruments"),
  settings: icon(Settings01, "settings"),
  glossary: icon(BookOpen01, "glossary"),
  sidebar: icon(SidebarLeft, "sidebar"),

  realized: icon(ReceiptDollar, "realized"),
  opportunityCost: icon(BalanceScale, "opportunityCost"),
  ter: icon(Tag01, "ter"),

  equityFund: icon(GLOBE, "equityFund"),
  bondFund: icon(Certificate01, "bondFund"),
  commodityFund: icon(GoldIngots, "commodityFund"),
  crypto: icon(COIN, "crypto"),
  fund: icon(PieChart, "fund"),

  upload: icon(Upload04, "upload"),
  download: icon(Download04, "download"),
  csvFile: icon(Csv01, "csvFile"),
  recognized: icon(CheckmarkCircle02, "recognized"),
  alert: icon(Alert02, "alert"),
  loading: icon(Loading03, "loading"),
  sync: icon(ArrowReloadHorizontal, "sync"),

  computer: icon(Computer, "computer"),
  phone: icon(SmartphoneWifi, "phone"),
  network: icon(Wifi01, "network"),
  pair: icon(QrCode, "pair"),
  unpair: icon(Unlink01, "unpair"),

  theme: icon(Moon02, "theme"),
  language: icon(Globe, "language"),
  residence: icon(Location01, "residence"),
  concentration: icon(DashboardSpeed01, "concentration"),
  benchmark: icon(ChartLineData01, "benchmark"),
  currency: icon(Euro, "currency"),
  rates: icon(PercentCircle, "rates"),
  bank: icon(Bank, "bank"),
  calendar: icon(Calendar03, "calendar"),

  chevronDown: icon(ArrowDown01, "chevronDown"),
  chevronRight: icon(ArrowRight01, "chevronRight"),
  chevronLeft: icon(ArrowLeft01, "chevronLeft"),
  back: icon(ArrowLeft01, "back"),
  open: icon(ArrowUpRight01, "open"),
  up: icon(ArrowUpRight01, "up"),
  down: icon(ArrowDownRight01, "down"),
  info: icon(InformationCircle, "info"),
  check: icon(Tick02, "check"),
  close: icon(Cancel01, "close"),
  search: icon(Search01, "search"),
  notFound: icon(SearchRemove, "notFound"),
  add: icon(PlusSign, "add"),
  remove: icon(MinusSign, "remove"),
  delete: icon(Delete02, "delete"),
} satisfies Record<string, IconComponent>;
