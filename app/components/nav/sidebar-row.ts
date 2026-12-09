export const FOLD = "duration-[250ms] ease-[cubic-bezier(0.2,0.8,0.2,1)]";

export type RowState = "active" | "parent" | "idle";

const STATE: Record<RowState, string> = {
  active: "bg-accent font-medium text-on-accent",
  parent: "font-medium text-text ring-1 ring-inset ring-border",
  idle: "text-body hover:bg-border-subtle hover:text-text",
};

export function sidebarRow(
  collapsed: boolean,
  state: RowState = "idle",
): string {
  return [
    "relative flex h-11.5 shrink-0 items-center gap-3 whitespace-nowrap rounded-full text-[14px] transition-colors",
    collapsed ? "w-11.5 justify-center self-center" : "w-full px-4",
    collapsed && state === "idle" ? "ring-1 ring-inset ring-border" : "",
    STATE[state],
  ].join(" ");
}
