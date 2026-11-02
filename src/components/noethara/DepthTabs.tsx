import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export const spring = { type: "spring", stiffness: 420, damping: 32, mass: 0.8 } as const;

/** Navigation tabs use plain DOM instead of shared-layout animation measurements.
 *  This avoids expensive transitions and stuck pointer interactions on low-RAM GPUs.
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
      role="tab"
      aria-selected={active}
      aria-label={label}
      title={label}
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onClick?.();
        }
      }}
      className={cn(
        "group relative flex cursor-pointer select-none items-center gap-2 outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-[background-color,color,box-shadow] duration-150",
        isFileTab ? "rounded-t-lg rounded-b-sm" : "rounded-xl",
        active ? (isFileTab ? "font-medium text-foreground" : "text-primary-foreground") : "text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      {active && (
        <span
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0", isFileTab ? "editor-tab-surface rounded-t-lg rounded-b-sm" : "rounded-xl")}
          style={isFileTab ? undefined : { background: "var(--gradient-primary)", boxShadow: "var(--glow), var(--shadow-lift)" }}
        />
      )}
      {!active && (
        <span aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-active:opacity-100", isFileTab ? "rounded-lg" : "rounded-xl")}
          style={{ background: "color-mix(in oklab, var(--foreground) 4%, transparent)" }}
        />
      )}
      <span className="relative z-10 flex items-center gap-2">{children}</span>
      {trailing && <span className="relative z-10">{trailing}</span>}
    </div>
  );
}
