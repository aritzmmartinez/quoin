import { Icon, type IconComponent } from "../ui/icons";

import type { Copy } from "~/lib";

export interface NavItem {
  label: string;
  icon: IconComponent;
  to: string | null;
  end?: boolean;
}

export function navItems(t: Copy): readonly NavItem[] {
  return [
    { label: t.nav.overview, icon: Icon.home, to: "/", end: true },
    { label: t.nav.portfolio, icon: Icon.portfolio, to: "/portfolio" },
    { label: t.nav.allocation, icon: Icon.allocation, to: "/allocation" },
    { label: t.nav.movements, icon: Icon.movements, to: "/movements" },
    { label: t.target.title, icon: Icon.target, to: "/target" },
    { label: t.projection.title, icon: Icon.projection, to: "/projection" },
    { label: t.nav.instruments, icon: Icon.instruments, to: "/instruments" },
  ];
}

export function navItemFor(
  t: Copy,
  parent: string | undefined,
): NavItem | undefined {
  return navItems(t).find((item) => item.to === parent);
}

export function systemItems(t: Copy): readonly NavItem[] {
  return [{ label: t.settings.title, icon: Icon.settings, to: "/settings" }];
}

export interface NavGroup {
  title: string;
  items: readonly NavItem[];
}

export function navGroups(t: Copy): readonly NavGroup[] {
  const items = navItems(t);
  return [
    { title: t.nav.groups.portfolio, items: items.slice(0, 4) },
    { title: t.nav.groups.analysis, items: items.slice(4) },
  ];
}

export function showsSummarySubviews(parent: string | undefined): boolean {
  return parent === "/";
}

export interface SubView {
  label: string;
  to: string;
  icon: IconComponent;
}

export function summarySubviews(t: Copy): readonly SubView[] {
  return [
    { label: t.realized.title, to: "/realized", icon: Icon.realized },
    {
      label: t.opportunity.title,
      to: "/opportunity-cost",
      icon: Icon.opportunityCost,
    },
    { label: t.ter.title, to: "/ter-cost", icon: Icon.ter },
  ];
}
