import { Fragment, useState } from "react";
import { Link, NavLink } from "react-router";

import { Glossary } from "../ui/Glossary";
import { Icon } from "../ui/icons";

import { CollapsedTip } from "./CollapsedTip";
import { Logo } from "./Logo";
import { NavItemLink } from "./NavItemLink";
import {
  navGroups,
  showsSummarySubviews,
  summarySubviews,
  systemItems,
} from "./nav-items";
import { FOLD, sidebarRow } from "./sidebar-row";
import { useParentNavItem } from "./use-parent-nav-item";

import { useCopy } from "~/lib";

function SubViews({ collapsed }: { collapsed: boolean }) {
  const t = useCopy();

  if (collapsed) {
    return (
      <div className="flex flex-col items-center gap-0.5 py-0.5">
        {summarySubviews(t).map((sub) => (
          <CollapsedTip key={sub.to} label={sub.label} enabled>
            <NavLink
              to={sub.to}
              aria-label={sub.label}
              className="flex h-7 w-11 items-center justify-center rounded-full"
            >
              {({ isActive }) => (
                <span
                  aria-hidden
                  className={`block size-1.5 rounded-full ${isActive ? "bg-accent" : "bg-border"}`}
                />
              )}
            </NavLink>
          </CollapsedTip>
        ))}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col gap-0.5 pb-1.5 pl-7.5 pt-1">
      <span
        aria-hidden
        className="absolute bottom-2 left-6.25 top-1.5 w-px bg-border"
      />
      {summarySubviews(t).map((sub) => (
        <NavLink
          key={sub.to}
          to={sub.to}
          className={({ isActive }) =>
            `flex h-8.5 items-center truncate rounded-full px-3 text-[13px] transition-colors hover:bg-border-subtle hover:text-text ${
              isActive ? "bg-border-subtle font-medium text-text" : "text-muted"
            }`
          }
        >
          {sub.label}
        </NavLink>
      ))}
    </div>
  );
}

function GroupTitle({
  title,
  collapsed,
}: {
  title: string;
  collapsed: boolean;
}) {
  if (collapsed) {
    return <span aria-hidden className="mx-2.5 my-2 h-px bg-border" />;
  }
  return (
    <span className="px-3.5 pb-1.5 pt-3.5 text-[12px] text-muted">{title}</span>
  );
}

export function AppSidebar({ version }: { version: string }) {
  const t = useCopy();
  const [collapsed, setCollapsed] = useState(false);
  const inSubView = showsSummarySubviews(useParentNavItem()?.to ?? undefined);
  const toggleLabel = collapsed ? t.nav.expand : t.nav.collapse;

  return (
    <aside
      className={`sticky top-4 m-4 mr-0 hidden h-[calc(100dvh-2rem)] min-h-160 shrink-0 self-start rounded-panel border border-border-subtle bg-panel shadow-panel transition-[width] md:flex md:flex-col ${FOLD} ${
        collapsed ? "w-20 px-4" : "w-62 px-3.5"
      } py-4.5`}
    >
      <div
        className={`mb-4.5 flex items-center justify-between gap-2 ${
          collapsed ? "flex-col gap-3.5" : "pl-1 pr-0.5"
        }`}
      >
        <Link
          to="/"
          aria-label={t.nav.home}
          className="flex min-w-0 items-center gap-3"
        >
          <Logo className="size-10 shrink-0" />
          {!collapsed && (
            <span className="truncate text-[17px] font-semibold tracking-tight">
              {t.nav.brand}
            </span>
          )}
        </Link>
        <CollapsedTip label={toggleLabel} enabled={collapsed}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:bg-border-subtle hover:text-text"
          >
            <Icon.sidebar size={18} />
          </button>
        </CollapsedTip>
      </div>

      <nav
        aria-label={t.a11y.mainNav}
        className={`flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden ${
          collapsed ? "gap-2" : "gap-1"
        }`}
      >
        {navGroups(t).map((group) => (
          <Fragment key={group.title}>
            <GroupTitle collapsed={collapsed} title={group.title} />
            {group.items.map((item) => (
              <Fragment key={item.label}>
                <CollapsedTip label={item.label} enabled={collapsed}>
                  <NavItemLink
                    item={item}
                    variant="sidebar"
                    collapsed={collapsed}
                  />
                </CollapsedTip>
                {item.to === "/" && inSubView && (
                  <SubViews collapsed={collapsed} />
                )}
              </Fragment>
            ))}
          </Fragment>
        ))}

        <span aria-hidden className="min-h-6 flex-1" />

        <GroupTitle collapsed={collapsed} title={t.nav.groups.system} />
        {systemItems(t).map((item) => (
          <CollapsedTip key={item.label} label={item.label} enabled={collapsed}>
            <NavItemLink item={item} variant="sidebar" collapsed={collapsed} />
          </CollapsedTip>
        ))}
        <CollapsedTip label={t.glossary.title} enabled={collapsed}>
          <Glossary
            variant="nav"
            className={`${sidebarRow(collapsed)} ${collapsed ? "[&>span]:sr-only" : ""}`}
          />
        </CollapsedTip>

        {!collapsed && (
          <span className="px-3.5 pt-3 font-mono text-[11px] text-muted">
            {t.nav.version(version)}
          </span>
        )}
      </nav>
    </aside>
  );
}
