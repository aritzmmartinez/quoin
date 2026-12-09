import { Link, useSearchParams } from "react-router";

import {
  PAGE_SIZE_COOKIE,
  PAGE_SIZES,
  pageHref,
  type PageInfo,
  pageSizeHref,
  useCopy,
  writePreferenceCookie,
} from "~/lib";

import { Icon } from "./icons";
import { SegmentedLinks } from "./Segmented";

export function Pagination({ info }: { info: PageInfo }) {
  const t = useCopy();
  const [params] = useSearchParams();
  const copy = t.pagination;

  if (info.total <= PAGE_SIZES[0]) return null;

  return (
    <nav
      aria-label={copy.label}
      className="flex flex-wrap items-center justify-between gap-3 pt-4"
    >
      <span className="flex flex-wrap items-center gap-4">
        <span className="font-mono text-[12px] text-muted">
          {copy.range(info.from, info.to, info.total)}
        </span>
        <SegmentedLinks
          label={copy.size}
          value={String(info.size)}
          preventScrollReset
          segments={PAGE_SIZES.map((size) => ({
            key: String(size),
            label: String(size),
            href: pageSizeHref(params, size),
            onClick: () =>
              writePreferenceCookie(PAGE_SIZE_COOKIE, String(size)),
          }))}
        />
      </span>

      {info.pageCount > 1 && (
        <div className="flex items-center gap-1">
          <PageLink
            to={pageHref(params, info.page - 1)}
            label={copy.previous}
            disabled={info.page <= 1}
          >
            <Icon.chevronLeft size={16} />
          </PageLink>

          <span
            aria-live="polite"
            className="px-2 font-mono text-[12px] text-muted"
          >
            {copy.status(info.page, info.pageCount)}
          </span>

          <PageLink
            to={pageHref(params, info.page + 1)}
            label={copy.next}
            disabled={info.page >= info.pageCount}
          >
            <Icon.chevronRight size={16} />
          </PageLink>
        </div>
      )}
    </nav>
  );
}

function PageLink({
  to,
  label,
  disabled,
  children,
}: {
  to: string;
  label: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const base =
    "inline-flex size-9 items-center justify-center rounded-full border border-border transition-colors";

  if (disabled) {
    return (
      <span
        aria-disabled="true"
        aria-label={label}
        className={`${base} cursor-default text-muted opacity-40`}
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      to={to}
      preventScrollReset
      aria-label={label}
      className={`${base} text-body hover:bg-surface-2 hover:text-text`}
    >
      {children}
    </Link>
  );
}
