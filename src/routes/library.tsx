import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Palette, Sliders, Code2, Play, Terminal, User, Info, Bookmark, RotateCcw, Moon, Sun, Check } from "lucide-react";
import { AnimatePresence } from "motion/react";
import { Button } from "@/components/ui/button";
import { themes, useTheme, type ThemeId } from "@/components/noethara/theme";
import { useSaved } from "@/components/noethara/saved";
import { TemplateCard } from "@/components/noethara/TemplateCard";
import { templates } from "@/components/noethara/templates";
import { useWorkspace } from "@/components/noethara/workspace";

export const Route = createFileRoute("/library")({ component: LibraryPage });
type Tab = "appearance" | "general" | "editor" | "execution" | "console" | "account" | "about" | "saved";
const categories = [
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "general", label: "General", icon: Sliders },
  { id: "editor", label: "Editor", icon: Code2 },
  { id: "execution", label: "Execution", icon: Play },
  { id: "console", label: "Console", icon: Terminal },
  { id: "account", label: "Account", icon: User },
  { id: "about", label: "About", icon: Info },
  { id: "saved", label: "Saved Scripts", icon: Bookmark },
] as const;
const palette: Record<ThemeId, [string,string,string]> = {
 charcoal:["#28262a","#312f34","#c084fc"],midnight:["#221c35","#2b2344","#a855f7"],
 obsidian:["#151418","#1c1b22","#c084fc"],graphite:["#2a2a2a","#383838","#38bdf8"],
 fjord:["#1f2a33","#283744","#2dd4bf"],ember:["#2f221e","#3c2b25","#fb923c"],
 moss:["#202b23","#2a392e","#34d399"],paper:["#f8f9fc","#edf0f7","#8b5cf6"],
 sakura:["#fdf2f8","#fce7f3","#ec4899"]
};
function LibraryPage() {
 const [tab,setTab]=useState<Tab>("appearance");
 const [theme,setTheme]=useTheme();
 const [filter,setFilter]=useState<"All"|"Dark"|"Light">("All");
 const [settings,setSettings]=useState<Record<string,boolean>>({ "Discord Rich Presence":false,"Topmost Window Pin":false,"Lua Autocompletions":true,"Bracket Pair Colorization":true,"Auto-clear on Execute":false,"Show Timestamps in Logs":true });
 const [font,setFont]=useState("13.5px"); const [indent,setIndent]=useState("4");
 const {saved,toggle}=useSaved(); const ws=useWorkspace(); const navigate=useNavigate();
 const savedTemplates=templates.filter(t=>saved.has(t.id));
 const options:Partial<Record<Tab,string[]>>={general:["Discord Rich Presence","Topmost Window Pin"],editor:["Lua Autocompletions","Bracket Pair Colorization"],console:["Auto-clear on Execute","Show Timestamps in Logs"]};
 return <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background"><div className="hub-layout flex-1">
 <aside className="hub-rail flex flex-col justify-between"><div><h2 className="mb-4 flex items-center gap-2 text-sm font-semibold"><Sliders className="h-4 w-4 text-primary"/>Settings Hub</h2><div className="rail-items space-y-1">{categories.map(c=><Button key={c.id} variant={tab===c.id?"secondary":"ghost"} className={"h-10 w-full justify-start gap-2.5 px-3 text-xs "+(tab===c.id?"text-primary":"text-muted-foreground")} onClick={()=>setTab(c.id)}><c.icon className="h-4 w-4"/>{c.label}{c.id==="saved"&&saved.size>0&&<span className="ml-auto">{saved.size}</span>}</Button>)}</div></div><p className="border-t border-border pt-4 text-xs text-muted-foreground">Noethara Studio</p></aside>
 <main className="hub-content flex-1">
 {tab==="appearance"&&<div className="space-y-6"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4"><div><h1 className="text-2xl font-bold">Appearance & Themes</h1><p className="mt-1 text-xs text-muted-foreground">Choose a palette for your workspace.</p></div><div className="flex gap-2">{(["All","Dark","Light"] as const).map(f=><Button key={f} size="sm" variant={filter===f?"secondary":"ghost"} onClick={()=>setFilter(f)}>{f==="Dark"?<Moon className="mr-1 h-3 w-3"/>:f==="Light"?<Sun className="mr-1 h-3 w-3"/>:null}{f}</Button>)}<Button size="sm" variant="outline" onClick={()=>setTheme("charcoal")}><RotateCcw className="mr-1 h-3 w-3"/>Reset</Button></div></div>
 <div className="theme-grid">{themes.filter(t=>filter==="All"||t.mode===filter).map(t=>{const p=palette[t.id];return <button type="button" key={t.id} onClick={()=>setTheme(t.id)} aria-pressed={theme===t.id} className={"overflow-hidden rounded-xl border text-left transition-all "+(theme===t.id?"border-primary ring-2 ring-primary/40":"border-border hover:border-primary/50")}><div className="theme-preview" style={{background:p[0]}}><div className="mini-rail" style={{background:p[1]}}><i style={{background:p[2],width:"80%"}}/><i style={{width:"60%"}}/><i style={{width:"70%"}}/></div><div className="mini-code" style={{background:p[0]}}><i style={{background:p[2],width:"65%"}}/><i style={{width:"85%"}}/><i style={{background:p[2],width:"45%"}}/></div></div><div className="flex items-center justify-between bg-card p-3.5"><div><div className="text-sm font-semibold">{t.label}</div><p className="text-xs text-muted-foreground">{t.mode} workspace palette</p></div>{theme===t.id&&<Check className="h-5 w-5 text-primary"/>}</div></button>})}</div></div>}
 {tab==="saved"&&<div className="space-y-5"><h1 className="text-2xl font-bold">Saved Scripts & Templates</h1><p className="text-xs text-muted-foreground">{savedTemplates.length} saved</p><div className="grid auto-rows-[200px] grid-cols-1 gap-4 lg:grid-cols-2"><AnimatePresence mode="popLayout">{savedTemplates.map((t,i)=><TemplateCard key={t.id} t={t} index={i} saved onSave={()=>toggle(t.id)} onUse={()=>{ws.create("file",null,`${t.title.toLowerCase().replace(/[^a-z]+/g,"-")}.lua`,t.code);navigate({to:"/"});}}/>)}</AnimatePresence></div>{savedTemplates.length===0&&<p>Nothing saved yet. Bookmark templates from <Link to="/discover" className="text-primary underline">Discover</Link>.</p>}</div>}
 {tab==="editor"&&<div className="mb-4 space-y-4"><h1 className="text-2xl font-bold">Editor Preferences</h1><div className="flex items-center justify-between rounded-lg border border-border bg-panel p-4"><span>Font Size</span><select className="rounded bg-secondary p-2" value={font} onChange={e=>setFont(e.target.value)}>{["12px","13.5px","15px","16px"].map(v=><option key={v}>{v}</option>)}</select></div><div className="flex items-center justify-between rounded-lg border border-border bg-panel p-4"><span>Tab Size</span><select className="rounded bg-secondary p-2" value={indent} onChange={e=>setIndent(e.target.value)}><option value="2">2 spaces</option><option value="4">4 spaces</option></select></div></div>}
 {(options[tab]||[]).map(name=><div key={name} className="mb-3 flex items-center justify-between rounded-lg border border-border bg-panel p-4"><span className="text-sm">{name}</span><Button size="sm" variant={settings[name]?"default":"outline"} onClick={()=>setSettings(v=>({...v,[name]:!v[name]}))}>{settings[name]?"On":"Off"}</Button></div>)}
 {tab==="execution"&&<div className="space-y-3"><h1 className="text-2xl font-bold">Execution Settings</h1><p className="text-sm text-muted-foreground">Execution controls are not connected to a runtime. Configure and test scripts in an authorized development environment.</p></div>}
 {tab==="account"&&<div className="space-y-3"><h1 className="text-2xl font-bold">Account</h1><p className="text-sm text-muted-foreground">Account and license details will appear when an authentication provider is connected.</p></div>}
 {tab==="about"&&<div className="space-y-3"><h1 className="text-2xl font-bold">About Noethara</h1><p className="text-sm text-muted-foreground">Lucid & Aether design system · Lua/Luau editor workspace</p></div>}
 </main></div></div>;
}
