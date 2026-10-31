import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, AlertTriangle, ChevronDown, CircleCheck, FilePlus2, Play, Plus, TerminalSquare, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ActionDock } from "@/components/noethara/ActionDock";
import { DepthTab, spring } from "@/components/noethara/DepthTabs";
import { Editor } from "@/components/noethara/Editor";
import { FileTree } from "@/components/noethara/FileTree";
import { FileIcon } from "@/components/noethara/icons";
import { useWorkspace, type LogLine } from "@/components/noethara/workspace";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Studio — Noethara Lua Workspace" },
      { name: "description", content: "Edit and organize Lua scripts in Noethara Studio." },
    ],
  }),
  component: Studio,
});

type LevelFilter = "all" | LogLine["kind"];
function Studio() {
  const ws = useWorkspace();
  const reduce = useReducedMotion();
  const [attached, setAttached] = useState(false);
  const [running, setRunning] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(true);
  const [level, setLevel] = useState<LevelFilter>("all");
  const [client, setClient] = useState("all");
  const [cursor, setCursor] = useState({ line: 1, col: 1 });
  const editorBounds = useRef<HTMLDivElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const logEnd = useRef<HTMLDivElement>(null);
  const active = ws.nodes.find((node) => node.id === ws.activeId && node.type === "file");
  const visibleLogs = ws.logs.filter((line) => level === "all" || line.kind === level);
  const errorCount = ws.logs.filter((line) => line.kind === "error").length;
  const warnCount = ws.logs.filter((line) => line.kind === "warn").length;

  const run = async () => {
    if (!active || running) return;
    setConsoleOpen(true);
    if (!attached) {
      ws.log("Use Attach to connect to your local Luau runtime first.", "warn");
      return;
    }
    if (!isTauri()) {
      ws.log("Native Luau execution requires the Windows desktop app.", "error");
      return;
    }
    setRunning(true);
    ws.log("Executing " + active.name + " in local sandboxed Luau", "info");
    try {
      const result = await invoke<{ status: number; output: string }>("aether_execute", { script: active.content ?? "" });
      if (result.output.trim()) {
        for (const line of result.output.trimEnd().split(/\r?\n/)) {
          ws.log(line, result.status === 0 ? "out" : "error");
        }
      }
      ws.log(result.status === 0 ? "Local Luau execution completed" : "Luau exited with code " + result.status, result.status === 0 ? "info" : "error");
    } catch (error) {
      ws.log("Native runtime error: " + String(error), "error");
      setAttached(false);
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        run();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: "nearest", behavior: reduce ? "instant" : "smooth" });
  }, [ws.logs.length, reduce, consoleOpen, level]);

  const toggleAttach = async () => {
    setConsoleOpen(true);
    if (attached) {
      setAttached(false);
      ws.log("Disconnected from local Luau VM; no game process was attached.", "info");
      return;
    }
    if (!isTauri()) {
      ws.log("Native DLL connection requires the Windows desktop app.", "error");
      return;
    }
    try {
      const status = await invoke<{ ready: boolean; detail: string }>("aether_status");
      setAttached(status.ready);
      ws.log(status.detail, status.ready ? "info" : "error");
    } catch (error) {
      ws.log("DLL check failed: " + String(error), "error");
    }
  };

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > 2 * 1024 * 1024) {
        ws.log("Import failed: file exceeds 2 MB", "error");
        return;
      }
      const text = await file.text();
      const name = file.name.replace(/[^\w.() -]/g, "_");
      ws.create("file", null, name, text);
      ws.log("Imported " + name + " into workspace", "info");
    } catch {
      ws.log("Could not open the selected file", "error");
    } finally {
      event.target.value = "";
    }
  };

  const saveActive = () => {
    if (!active) return;
    const url = URL.createObjectURL(new Blob([active.content ?? ""], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = active.name.endsWith(".lua") || active.name.endsWith(".luau") ? active.name : active.name + ".lua";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    ws.log("Saved " + active.name + " to Downloads", "info");
  };

  const clearActive = () => {
    if (!active) return;
    if (!window.confirm("Clear all code in " + active.name + "? This cannot be undone.")) return;
    ws.update(active.id, "");
    setCursor({ line: 1, col: 1 });
    ws.log("Cleared editor for " + active.name, "info");
  };

  return (
    <div className="nd-workbench flex min-h-0 flex-1 gap-3 overflow-hidden px-3 pb-3 pt-2">
      <div className="nd-sidebar-frame nd-panel-shadow flex w-[232px] shrink-0 min-h-0">
        <aside className="nd-sidebar flex h-full min-h-0 w-full flex-col overflow-hidden border border-border/70 bg-panel">
          <FileTree />
        </aside>
      </div>

      <div className="nd-right flex min-h-0 min-w-0 flex-1 flex-col gap-3">
        <div className="nd-editor-frame nd-panel-shadow flex min-h-0 min-w-0 flex-1">
          <section className="nd-editor-shell flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden border border-border/70 bg-panel-deep">
          <div className="nd-editor-header flex h-[48px] shrink-0 items-center justify-between border-b border-border/70 bg-panel px-3">
            <div role="tablist" aria-label="Open files" className="nd-file-tabs flex min-w-0 flex-1 items-end gap-1 overflow-x-auto pt-1">
              <AnimatePresence initial={false}>
                {ws.openTabs.map((id) => {
                  const node = ws.nodes.find((file) => file.id === id);
                  if (!node) return null;
                  return (
                    <motion.div
                      key={id}
                      layout={!reduce}
                      initial={{ opacity: 0, x: -7 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, scale: 0.96 }}
                      transition={spring}
                      className="shrink-0"
                    >
                      <DepthTab
                        layoutId="file-tab-active"
                        active={id === ws.activeId}
                        label={node.name}
                        onClick={() => { ws.setActiveId(id); setCursor({ line: 1, col: 1 }); }}
                        className="cut-tab h-[38px] gap-1.5 rounded-none pl-4 pr-3 text-[12px]"
                        trailing={
                          <button
                            type="button"
                            aria-label={"Close " + node.name}
                            onClick={(event) => { event.stopPropagation(); ws.closeTab(id); }}
                            className="grid h-5 w-5 place-items-center rounded-md text-muted-foreground/70 hover:bg-accent hover:text-foreground"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        }
                      >
                        <FileIcon active={id === ws.activeId} size={14} />
                        <span className="max-w-[135px] truncate">{node.name}</span>
                      </DepthTab>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              <button
                type="button"
                aria-label="Create script"
                onClick={() => ws.create("file", null, "script" + (ws.nodes.length + 1) + ".lua", "-- New Lua script\nprint(\"Hello from Noethara\")")}
                className="mb-1 grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-primary"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <div className="nd-editor-meta ml-2 flex shrink-0 items-center gap-3 pl-3 font-mono text-[11px] text-muted-foreground">
              <span aria-label="Caret position">Ln {cursor.line}, Col {cursor.col}</span>
              <span className="h-4 w-px bg-border" />
              <span className={"nd-attachment-status flex items-center gap-1.5 rounded-md px-2.5 py-1 font-sans text-[11px] font-medium " + (attached ? "is-attached" : "")}>
                <span className={"h-1.5 w-1.5 rounded-full " + (attached ? "bg-success" : "bg-muted-foreground/40")} />
                {attached ? "Local VM ready" : "Local VM offline"}
                <ChevronDown className="h-3 w-3 opacity-60" />
              </span>
            </div>
          </div>
          <div className="nd-editor-stage relative flex min-h-0 flex-1" ref={editorBounds}>
            {active ? (
              <Editor
                value={active.content ?? ""}
                onChange={(text) => ws.update(active.id, text)}
                onCursorChange={(line, col) => setCursor({ line, col })}
              />
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
                <FilePlus2 className="h-8 w-8 text-primary/60" />
                <span className="text-sm">Select a script to start editing</span>
              </div>
            )}
            <ActionDock
              boundsRef={editorBounds}
              attached={attached}
              running={running}
              canEdit={!!active}
              onRun={run}
              onAttach={toggleAttach}
              onImport={() => importInput.current?.click()}
              onSave={saveActive}
              onClear={clearActive}
            />
            <input ref={importInput} hidden type="file" accept=".lua,.luau,.txt,text/plain" aria-label="Select script to import" onChange={importFile} />
          </div>
          </section>
        </div>

        <div className="nd-console-frame nd-panel-shadow flex h-[210px] min-h-[165px] shrink-0">
          <section className="nd-console-shell flex h-full w-full flex-col overflow-hidden border border-border/70 bg-panel">
          <div className="nd-console-header flex min-h-[48px] shrink-0 items-center justify-between gap-3 border-b border-border/70 px-4">
            <button
              type="button"
              onClick={() => setConsoleOpen((isOpen) => !isOpen)}
              aria-label={consoleOpen ? "Collapse console" : "Expand console"}
              className="flex items-center gap-2 text-[12px] font-semibold text-foreground"
            >
              <TerminalSquare className="h-4 w-4 text-primary" />
              Console
              <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground">{ws.logs.length} lines</span>
              <motion.span animate={{ rotate: consoleOpen ? 0 : -90 }}>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </motion.span>
            </button>
            <div className="nd-console-tools flex items-center gap-2">
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground" title="Errors"><AlertCircle className="h-3.5 w-3.5 text-destructive" />{errorCount}</span>
              <span className="mr-2 flex items-center gap-1 text-[11px] text-muted-foreground" title="Warnings"><AlertTriangle className="h-3.5 w-3.5 text-amber-400" />{warnCount}</span>
              <label className="nd-select-wrap">
                <span className="sr-only">Client filter</span>
                <select aria-label="Console client" value={client} onChange={(event) => setClient(event.target.value)}>
                  <option value="all">All clients</option>
                  <option value="local">Local Luau VM</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5" />
              </label>
              <label className="nd-select-wrap">
                <span className="sr-only">Log level filter</span>
                <select aria-label="Console log level" value={level} onChange={(event) => setLevel(event.target.value as LevelFilter)}>
                  <option value="all">All levels</option>
                  <option value="info">Info</option>
                  <option value="out">Output</option>
                  <option value="warn">Warnings</option>
                  <option value="error">Errors</option>
                </select>
                <ChevronDown className="h-3.5 w-3.5" />
              </label>
              <button type="button" aria-label="Clear console" onClick={ws.clearLogs} className="nd-console-clear grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
          {consoleOpen && (
            <div className="nd-console-output min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[11.5px] leading-6">
              {visibleLogs.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center gap-1 text-muted-foreground">
                  <TerminalSquare className="mb-1 h-5 w-5 text-primary/50" />
                  <span>{ws.logs.length ? "No log entries match this filter" : "Console ready"}</span>
                  <span className="text-[10px] opacity-65">Attach to the local runtime, then Execute to run Luau.</span>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {visibleLogs.map((line) => (
                    <motion.div key={line.id} initial={reduce ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="flex gap-4">
                      <span className="shrink-0 text-muted-foreground/50">{line.time}</span>
                      <span className={cn(
                        "flex min-w-0 gap-2 break-words",
                        line.kind === "error" ? "text-destructive" : line.kind === "warn" ? "text-amber-400" : line.kind === "info" ? "text-primary" : "text-foreground/85"
                      )}>
                        {line.kind === "info" && <CircleCheck className="mt-1 h-3 w-3 shrink-0" />}
                        {line.text}
                      </span>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
              <div ref={logEnd} />
            </div>
          )}
          <div className="nd-console-status flex h-[25px] shrink-0 items-center justify-between border-t border-border/60 px-4 font-mono text-[10px] text-muted-foreground/70">
            <span><span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-success" />Console online · local Luau VM</span>
            <span>Lua / Luau</span>
          </div>
          </section>
        </div>
      </div>
    </div>
  );
}
