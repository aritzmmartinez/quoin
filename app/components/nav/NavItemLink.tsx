import { NavLink } from "react-router";

import type { NavItem } from "./nav-items";

import { sidebarRow } from "./sidebar-row";
import { useParentNavItem } from "./use-parent-nav-item";

type Variant = "sidebar" | "bottom";

export function NavItemLink({
  item,
  variant,
  collapsed = false,
}: {
  item: NavItem;
  variant: Variant;
  collapsed?: boolean;
}) {
  const Icon = item.icon;
  const inSection = useParentNavItem()?.to === item.to;

  if (item.to === null) return null;

  if (variant === "bottom") {
    return (
      <NavLink
        to={item.to}
        end={item.end}
        className={({ isActive }) =>
          `flex min-w-0 flex-1 flex-col items-center gap-1 py-2 text-[11px] transition-colors ${
            isActive || inSection ? "text-text" : "text-muted"
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                isActive || inSection ? "bg-accent text-on-accent" : ""
              }`}
            >
              <Icon size={20} />
            </span>
            <span className="max-w-full truncate">{item.label}</span>
          </>
        )}
      </NavLink>
    );
  }

  return (
    <NavLink
      to={item.to}
      end={item.end}
      aria-label={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        sidebarRow(
          collapsed,
          isActive ? "active" : inSection ? "parent" : "idle",
        )
      }
    >
      <Icon size={20} className="shrink-0" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </NavLink>
  );
}
