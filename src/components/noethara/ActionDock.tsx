import { motion, useDragControls } from "motion/react";
import { FolderOpen, Grip, Link2, Save, Trash2 } from "lucide-react";
import type { RefObject } from "react";

type ActionDockProps = {
  boundsRef: RefObject<HTMLDivElement | null>;
  attached: boolean;
  running: boolean;
  canEdit: boolean;
  onRun: () => void;
  onAttach: () => void;
  onImport: () => void;
  onSave: () => void;
  onClear: () => void;
};

/** This is a movable UI dock. Connection and execution are simulated, not remote injection. */
export function ActionDock({ boundsRef, attached, running, canEdit, onRun, onAttach, onImport, onSave, onClear }: ActionDockProps) {
  const dragControls = useDragControls();

  return (
    <motion.div
      role="toolbar"
      aria-label="Movable editor action dock"
      drag
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={boundsRef}
      dragMomentum={false}
      dragElastic={0}
      whileDrag={{ scale: 1.015, zIndex: 70 }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className="nd-dock absolute bottom-5 right-5 z-30 flex max-w-[calc(100%-20px)] items-center gap-1.5 p-1.5"
    >
      <button
        type="button"
        aria-label="Drag floating dock"
        title="Drag to move dock"
        onPointerDown={(event) => dragControls.start(event)}
        onKeyDown={(event) => event.preventDefault()}
        className="nd-dock-handle grid h-10 w-8 shrink-0 touch-none place-items-center text-muted-foreground hover:bg-accent/60 hover:text-primary"
      >
        <Grip className="h-[18px] w-[18px]" />
      </button>
      <span aria-hidden className="nd-dock-divider" />
      <button
        type="button"
        aria-label="Execute demo script"
        title="Execute demo preview (Ctrl+Enter)"
        onClick={onRun}
        disabled={!canEdit || running}
        className="nd-dock-run nd-cut-button flex h-10 shrink-0 items-center justify-center px-[21px] text-[12px] font-semibold tracking-[0.035em] disabled:cursor-not-allowed disabled:opacity-55"
      >
        Execute
      </button>
      <button
        type="button"
        aria-label={attached ? "Detach demo client" : "Attach demo client"}
        title={attached ? "Disconnect demo session" : "Connect demo session"}
        aria-pressed={attached}
        onClick={onAttach}
        className={"nd-dock-action nd-attach nd-cut-button flex h-10 shrink-0 items-center justify-center gap-2 px-[15px] text-[12px] font-medium tracking-[0.02em] " + (attached ? "is-attached" : "")}
      >
        <Link2 className="h-[14px] w-[14px]" />
        <span>Attach</span>
        <span aria-hidden="true" className={"nd-attach-dot " + (attached ? "bg-success" : "bg-muted-foreground/50")} />
      </button>
      <span aria-hidden className="nd-dock-divider" />
      <DockIcon label="Import Lua script" title="Open Lua script from disk" onClick={onImport}>
        <FolderOpen className="h-[17px] w-[17px]" />
      </DockIcon>
      <DockIcon label="Save Lua script" title="Save Lua script to disk" onClick={onSave} disabled={!canEdit}>
        <Save className="h-[17px] w-[17px]" />
      </DockIcon>
      <span aria-hidden className="nd-dock-divider" />
      <DockIcon label="Clear editor" title="Clear code with confirmation" onClick={onClear} disabled={!canEdit} danger>
        <Trash2 className="h-[17px] w-[17px]" />
      </DockIcon>
    </motion.div>
  );
}

function DockIcon({ label, title, onClick, disabled, danger, children }: {
  label: string;
  title: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={"nd-dock-action nd-cut-icon grid h-10 w-10 shrink-0 place-items-center disabled:opacity-35 " + (danger ? "nd-dock-danger" : "")}
    >
      {children}
    </button>
  );
}
