"use client";

import { useEffect } from "react";
import dynamic from "next/dynamic";
import { Cpu, GitBranch, BookOpen, Terminal, GraduationCap, Wrench, Bot } from "lucide-react";
import { useSimStore } from "@/lib/cnc/store";
import { CNC_EXAMPLES } from "@/lib/cnc/examples";
import { Badge } from "@/components/ui/badge";
import CncAgentBridge from "@/components/cnc/CncAgentBridge";

const CncLayout = dynamic(() => import("@/components/cnc/CncLayout"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center bg-[#0b0d10] text-slate-500">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-cyan-500/30 border-t-cyan-400" />
        <span className="text-xs font-mono">Booting CNC Simulator Pro…</span>
      </div>
    </div>
  ),
});

export default function Home() {
  const loadExample = useSimStore((s) => s.loadExample);

  // initial parse of default example
  useEffect(() => {
    loadExample(CNC_EXAMPLES[0].id);
  }, [loadExample]);

  return (
    <div className="min-h-screen bg-[#0b0d10] text-slate-100">
      <div className="flex h-screen flex-col overflow-hidden">
      {/* Header */}
      <header className="z-20 flex shrink-0 items-center gap-3 border-b border-white/10 bg-gradient-to-r from-[#15181d] to-[#0d0f13] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <div className="relative flex h-8 w-8 items-center justify-center rounded-md bg-gradient-to-br from-cyan-500 to-orange-500 shadow-[0_0_14px_rgba(34,211,238,0.4)]">
            <Cpu className="h-4.5 w-4.5 text-white" />
          </div>
          <div className="flex flex-col leading-tight">
            <h1 className="flex items-center gap-2 text-sm font-bold tracking-tight text-white">
              CNC SIMULATOR <span className="text-cyan-400">PRO</span>
            </h1>
            <span className="text-[10px] text-slate-500">
              3-Axis Milling · G-code · Real-time Machining · Open Agentic Web
            </span>
          </div>
        </div>

        <div className="ml-3 hidden items-center gap-1.5 md:flex">
          <Badge
            variant="outline"
            className="border-emerald-500/30 bg-emerald-500/10 text-[10px] text-emerald-300"
          >
            <span className="mr-1 h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            ONLINE
          </Badge>
          <Badge
            variant="outline"
            className="border-white/10 bg-white/5 text-[10px] text-slate-400"
          >
            v2.5-agentic
          </Badge>
        </div>

        <div className="ml-auto hidden items-center gap-3 text-[10px] text-slate-500 lg:flex">
          <span className="flex items-center gap-1">
            <Terminal className="h-3 w-3" /> Fanuc-style
          </span>
          <span className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" /> {CNC_EXAMPLES.length} samples
          </span>
          <span className="flex items-center gap-1">
            <Wrench className="h-3 w-3" /> 15+ tools
          </span>
          <span className="flex items-center gap-1">
            <GraduationCap className="h-3 w-3" /> Learn mode
          </span>
        </div>
        <a
          href="#assistant"
          className="ml-auto flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-600/20 px-2.5 py-1 text-[10px] font-semibold text-sky-300 transition-colors hover:bg-sky-600/35 hover:text-white lg:ml-2"
        >
          <Bot className="h-3 w-3" /> AI Copilot
        </a>
        <a
          href="https://github.com/rudra496/cnc"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-400 transition-colors hover:bg-white/10 hover:text-slate-200"
        >
          <GitBranch className="h-3 w-3" /> Source Code
        </a>
      </header>

      {/* Main resizable layout */}
      <CncLayout />

      {/* Footer */}
      <footer className="flex shrink-0 items-center justify-between border-t border-white/10 bg-[#0d0f13] px-4 py-1 text-[10px] text-slate-600">
        <span>
          CNC Simulator Pro — drag the 3D view to orbit ·{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1 font-mono text-slate-400">
            Space
          </kbd>{" "}
          play ·{" "}
          <kbd className="rounded border border-white/10 bg-white/5 px-1 font-mono text-slate-400">
            ← →
          </kbd>{" "}
          step
        </span>
        <span className="hidden sm:inline">
          Powered by Next.js · react-three-fiber · Open Agentic Web (nsdeploy)
        </span>
      </footer>
      </div>

      {/* Always-mounted Open Agentic Web Assistant section */}
      <section id="assistant" className="oaw-assistant" aria-labelledby="assistant-heading">
        <div className="oaw-assistant-card">
          <div className="oaw-assistant-head">
            <h2 id="assistant-heading">Ask CNC Simulator Pro AI Copilot</h2>
            <p>
              Drive the live 3D Three.js simulator via natural language: browse all {CNC_EXAMPLES.length} example
              programs, audit custom G-code for rapid plunges and spindle-off cuts, calculate deterministic feeds &amp;
              speeds, and switch machine architectures.
            </p>
            <p className="oaw-assistant-note">
              Your messages and this page&apos;s data go to the LLM provider you choose in the settings below. You confirm
              anything that cannot be undone before it happens. Peer sites can call 3 read-only actions via{" "}
              <code>bridge/action-bridge.html</code>.
            </p>
            <p id="assistant-status" role="status" suppressHydrationWarning>
              Connecting the assistant&hellip; If this message stays, the assistant could not load. You can still use
              the 3D simulator directly.
            </p>
          </div>
          <div id="agent-app" suppressHydrationWarning>
            <div data-ns-slot="header" suppressHydrationWarning></div>
            <div className="assistant-panels" suppressHydrationWarning>
              <div data-ns-slot="chat" suppressHydrationWarning></div>
              <div data-ns-slot="agents" suppressHydrationWarning></div>
            </div>
            <div data-ns-slot="settings" suppressHydrationWarning></div>
          </div>
        </div>
      </section>

      <CncAgentBridge />
    </div>
  );
}

