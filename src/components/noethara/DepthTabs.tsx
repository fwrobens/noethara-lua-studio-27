import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export const spring = { type: "spring", stiffness: 420, damping: 32, mass: 0.8 } as const;

/** Native tab button with a separate close-button sibling.
 * Never nest the close action inside the selection hit target.
 */
export function DepthTab({
  active, layoutId, onClick, label, children, className, trailing,
}: {
  active: boolean;
  layoutId: string;
  onClick?: () => void;
  label: string;
  children: ReactNode;
  className?: string;
  trailing?: ReactNode;
}) {
  const isFileTab = layoutId === "file-tab-active";
  return (
    <div
      className={cn(
        "group relative flex shrink-0 select-none items-center gap-1 transition-[background-color,color,box-shadow] duration-150",
        isFileTab ? "rounded-none" : "rounded-xl",
        active ? (isFileTab ? "font-medium text-foreground" : "text-primary-foreground") : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {active ? (
        <span aria-hidden className={cn("pointer-events-none absolute inset-0", isFileTab ? "editor-tab-surface" : "rounded-xl")}
          style={isFileTab ? undefined : { background: "var(--gradient-primary)", boxShadow: "var(--glow), var(--shadow-lift)" }} />
      ) : (
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100", isFileTab ? "rounded-none" : "rounded-xl")}
          style={{ background: "color-mix(in oklab, var(--foreground) 4%, transparent)" }} />
      )}
      <button
        type="button"
        role="tab"
        aria-selected={active}
        aria-label={label}
        title={label}
        onClick={onClick}
        className={cn("relative z-10 flex h-full min-w-0 flex-1 items-center justify-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/50", isFileTab ? "rounded-none" : "rounded-xl")}
      >
        {children}
      </button>
      {trailing && <span className="relative z-10 flex shrink-0 items-center">{trailing}</span>}
    </div>
  );
}
