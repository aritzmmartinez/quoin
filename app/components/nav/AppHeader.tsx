import type { ComponentType } from "react";
import { Link, useMatches } from "react-router";

import { type Copy, type Format, useCopy, useFormat } from "~/lib";

import { BasisReference } from "../ui/BasisReference";
import { BasisToggle } from "../ui/BasisToggle";
import { Glossary } from "../ui/Glossary";
import { Icon } from "../ui/icons";

import { Logo } from "./Logo";
import { useParentNavItem } from "./use-parent-nav-item";

export interface RouteHandle {
  title?: (t: Copy, data: unknown) => string;
  subtitle?: (t: Copy, data: unknown, f: Format) => string | null;
  actions?: ComponentType<{ data: unknown }>;
  header?: ComponentType<{ data: unknown }>;
  basis?: boolean;
  parent?: string;
}

interface Leaf {
  handle: RouteHandle;
  data: unknown;
}

function useLeaf(): Leaf | undefined {
  const matches = useMatches();
  for (let i = matches.length - 1; i >= 0; i--) {
    const match = matches[i];
    const handle = (match?.handle ?? {}) as RouteHandle;
    if (handle.title) return { handle, data: match?.loaderData };
  }
  return undefined;
}

interface BasisRouteData {
  real?: {
    active?: boolean;
    reference?: string | null;
    syncedAt?: string | null;
  };
}

function MobileBar() {
  const t = useCopy();
  return (
    <div className="flex items-center justify-between gap-3 md:hidden">
      <Link
        to="/"
        aria-label={t.nav.home}
        className="flex items-center gap-2.5"
      >
        <Logo className="size-8" />
        <span className="text-[16px] font-semibold tracking-tight">
          {t.nav.brand}
        </span>
      </Link>
      <span className="flex items-center gap-1">
        <Glossary />
        <Link
          to="/settings"
          aria-label={t.settings.title}
          className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-text"
        >
          <Icon.settings size={20} />
        </Link>
      </span>
    </div>
  );
}

export function AppHeader() {
  const t = useCopy();
  const format = useFormat();
  const parent = useParentNavItem();
  const leaf = useLeaf();
  const handle = leaf?.handle ?? {};
  const title = handle.title?.(t, leaf?.data) ?? "";
  const subtitle = handle.subtitle?.(t, leaf?.data, format) ?? null;
  const Actions = handle.actions;
  const Header = handle.header;
  const real = handle.basis
    ? (leaf?.data as BasisRouteData | undefined)?.real
    : undefined;

  return (
    <header className="flex flex-col gap-6">
      <MobileBar />
      <div className="flex flex-col gap-3">
        {parent?.to && (
          <Link
            to={parent.to}
            className="flex w-fit items-center gap-1.5 text-[13px] text-muted transition-colors hover:text-text"
          >
            <Icon.back size={16} />
            {parent.label}
          </Link>
        )}
        {Header ? (
          <Header data={leaf?.data} />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-[28px] font-normal leading-tight tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[13px] text-muted first-letter:uppercase">
                  {subtitle}
                </p>
              )}
            </div>
            {(Actions || handle.basis) && (
              <div className="flex flex-wrap items-center gap-2.5">
                {handle.basis && (
                  <>
                    <BasisReference
                      active={real?.active ?? false}
                      reference={real?.reference ?? null}
                      syncedAt={real?.syncedAt ?? null}
                    />
                    <BasisToggle />
                  </>
                )}
                {Actions && <Actions data={leaf?.data} />}
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
