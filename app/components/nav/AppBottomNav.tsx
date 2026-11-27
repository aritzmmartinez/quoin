import { useCopy } from "~/lib";

import { NavItemLink } from "./NavItemLink";
import { navItems } from "./nav-items";

export function AppBottomNav() {
  const t = useCopy();

  return (
    <nav
      aria-label={t.a11y.mainNav}
      className="fixed inset-x-2 bottom-2 z-10 flex rounded-panel border border-border-subtle bg-panel px-1 shadow-panel md:hidden"
    >
      {navItems(t).map((item) => (
        <NavItemLink key={item.label} item={item} variant="bottom" />
      ))}
    </nav>
  );
}
