"use client";

import { useEffect } from "react";
import { useSimStore } from "@/lib/cnc/store";
import { CNC_EXAMPLES } from "@/lib/cnc/examples";
import { MACHINE_CATALOG, type MachineType } from "@/lib/cnc/machines";
import { MATERIAL_LIBRARY } from "@/lib/cnc/materials";
import { TOOL_LIBRARY } from "@/lib/cnc/tools";
import { calculateFeeds } from "@/lib/cnc/feeds";
import { parseGCode, estimateCycleTime } from "@/lib/cnc/parser";

function auditGcodeText(code: string, shopRateUsdHr = 65) {
  if (typeof code !== "string" || code.trim().length < 3) {
    return { ok: false, reason: "G-code text is empty or too short." };
  }
  const parsed = parseGCode(code);
  const warnings: Array<{ line: number; severity: string; message: string }> = [];

  for (const err of parsed.errors) {
    warnings.push({ line: err.line, severity: "CRITICAL", message: err.message });
  }
  for (const warn of parsed.warnings) {
    warnings.push({ line: warn.line, severity: "HIGH", message: warn.message });
  }

  let cutDistanceMm = 0;
  let rapidDistanceMm = 0;
  const toolsUsed = new Set<number>();

  for (const m of parsed.moves) {
    if (m.tool > 0) toolsUsed.add(m.tool);
    if (m.type === "rapid") {
      rapidDistanceMm += m.length;
      if (m.to.z < 0 && m.from.z > m.to.z) {
        warnings.push({
          line: m.line,
          severity: "CRITICAL",
          message: `G00 rapid plunge below Z=0 (to Z=${m.to.z.toFixed(2)} mm) — risk of tool crash!`,
        });
      }
    } else if (m.type === "linear" || m.type === "arc_cw" || m.type === "arc_ccw") {
      cutDistanceMm += m.length;
      if (!m.spindleOn && m.to.z <= 0) {
        warnings.push({
          line: m.line,
          severity: "CRITICAL",
          message: `Cutting move (${m.type}) below Z=0 with spindle OFF (missing M03/M04).`,
        });
      }
      if (m.feed <= 0) {
        warnings.push({
          line: m.line,
          severity: "HIGH",
          message: `Cutting move (${m.type}) with zero/unset feedrate (F).`,
        });
      }
    }
  }

  const cycleSec = estimateCycleTime(parsed.moves);
  const safeRate = Math.min(500, Math.max(10, Number(shopRateUsdHr) || 65));
  const setupFeeUsd = 12;
  const machiningUsd = (cycleSec / 3600) * safeRate;
  const hasCritical = warnings.some((w) => w.severity === "CRITICAL");
  const riskVerdict = hasCritical
    ? "FAIL_CRASH_RISK"
    : warnings.length > 0
      ? "PASS_WITH_NOTES"
      : "SAFE_TO_SIMULATE";

  return {
    ok: true,
    riskVerdict,
    moveCount: parsed.moves.length,
    cutDistanceMm: Number(cutDistanceMm.toFixed(2)),
    rapidDistanceMm: Number(rapidDistanceMm.toFixed(2)),
    estimatedCycleSeconds: Number(cycleSec.toFixed(1)),
    estimatedCycleMinutes: Number((cycleSec / 60).toFixed(2)),
    costEstimateUsd: {
      shopRateUsdHr: safeRate,
      setupFeeUsd,
      machiningUsd: Number(machiningUsd.toFixed(2)),
      totalUsd: Number((setupFeeUsd + machiningUsd).toFixed(2)),
    },
    boundsMm: parsed.bounds,
    toolsUsed: [...toolsUsed].sort((a, b) => a - b),
    warningCount: warnings.length,
    warnings: warnings.slice(0, 25),
  };
}

export default function CncAgentBridge() {
  useEffect(() => {
    const api = {
      getState() {
        const s = useSimStore.getState();
        const machine = MACHINE_CATALOG.find((m) => m.id === s.machineId) ?? MACHINE_CATALOG[0];
        const material = MATERIAL_LIBRARY.find((m) => m.id === s.materialId) ?? MATERIAL_LIBRARY[0];
        return {
          programName: s.programName,
          exampleId: s.exampleId,
          machine: { id: machine.id, name: machine.name, maxTravelMm: machine.maxTravel, maxRpm: machine.spindleMaxRpm },
          material: { id: material.id, name: material.name },
          workpieceMm: s.workpiece,
          originDatum: s.originDatum,
          playing: s.playing,
          machineMode: s.machineMode,
          dro: {
            x: Number(s.position.x.toFixed(3)),
            y: Number(s.position.y.toFixed(3)),
            z: Number(s.position.z.toFixed(3)),
            rpm: s.spindleRpm,
            feed: s.feed,
            tool: s.tool,
            coolant: s.coolant,
          },
          moveCount: s.parseResult?.moves.length ?? 0,
          cycleTimeSec: Number(s.cycleTimeSec.toFixed(1)),
          parseErrorCount: s.parseErrors.length,
          parseWarningCount: s.parseWarnings.length,
          availableCounts: {
            examples: CNC_EXAMPLES.length,
            machines: MACHINE_CATALOG.length,
            materials: MATERIAL_LIBRARY.length,
            tools: TOOL_LIBRARY.length,
          },
          machines: MACHINE_CATALOG.map((m) => ({ id: m.id, name: m.shortName })),
          materials: MATERIAL_LIBRARY.map((m) => ({ id: m.id, name: m.name })),
          notSupported: [
            "Direct serial/USB streaming to physical GRBL/Fanuc/LinuxCNC machines",
            "Automated CAD/STEP/STL CAM toolpath generation",
            "5-axis simultaneous kinematics and fixture collision mesh checks",
            "Payment processing or live machine-shop booking",
          ],
        };
      },

      listExamples(query?: string) {
        const q = (query ?? "").trim().toLowerCase();
        const items = CNC_EXAMPLES.filter((ex) => {
          if (!q) return true;
          return `${ex.id} ${ex.name} ${ex.description ?? ""} ${(ex as { category?: string }).category ?? ""}`
            .toLowerCase()
            .includes(q);
        });
        return {
          total: items.length,
          examples: items.map((ex) => ({
            id: ex.id,
            name: ex.name,
            workpieceMm: ex.workpiece,
            description: ex.description ?? "",
          })),
        };
      },

      inspectGcode(gcode?: string, shopRateUsdHr?: number) {
        const s = useSimStore.getState();
        const code = typeof gcode === "string" && gcode.trim().length > 0 ? gcode : s.source;
        return auditGcodeText(code, shopRateUsdHr);
      },

      calculateFeedsAndSpeeds(args: {
        materialId: string;
        toolNumber: number;
        axialOverride?: number;
        radialOverridePct?: number;
        feedOverridePct?: number;
      }) {
        const material = MATERIAL_LIBRARY.find((m) => m.id === args.materialId);
        if (!material) {
          return {
            ok: false,
            reason: `Unknown materialId "${args.materialId}". Valid IDs: ${MATERIAL_LIBRARY.map((m) => m.id).join(", ")}`,
          };
        }
        const tool = TOOL_LIBRARY.find((t) => t.number === Number(args.toolNumber));
        if (!tool) {
          return {
            ok: false,
            reason: `Unknown toolNumber "${args.toolNumber}". Valid tool numbers: ${TOOL_LIBRARY.map((t) => t.number).join(", ")}`,
          };
        }
        const res = calculateFeeds(tool, material, {
          axialOverride: args.axialOverride,
          radialOverridePct: args.radialOverridePct,
          feedOverridePct: args.feedOverridePct,
        });
        return {
          ok: true,
          tool: { number: tool.number, name: tool.name, diameterMm: tool.diameter, flutes: tool.flutes },
          material: { id: material.id, name: material.name },
          ...res,
        };
      },

      loadExample(exampleId: string, autoPlay = true) {
        const ex = CNC_EXAMPLES.find((e) => e.id === exampleId);
        if (!ex) {
          return { ok: false, reason: `Unknown exampleId "${exampleId}". Call website_list_example_programs first.` };
        }
        const store = useSimStore.getState();
        store.loadExample(ex.id);
        if (autoPlay) store.play();
        const audit = auditGcodeText(ex.code);
        return { ok: true, loadedExample: { id: ex.id, name: ex.name }, playing: autoPlay, audit };
      },

      loadGcode(gcode: string, opts?: { autoPlay?: boolean; shopRateUsdHr?: number }) {
        const audit = auditGcodeText(gcode, opts?.shopRateUsdHr);
        if (!audit.ok) return audit;
        const store = useSimStore.getState();
        store.setSource(gcode);
        if (opts?.autoPlay !== false) store.play();
        return { ok: true, playing: opts?.autoPlay !== false, audit };
      },

      controlSimulator(args: {
        action?: "play" | "pause" | "reset" | "step_forward" | "step_backward";
        machineId?: MachineType;
        materialId?: string;
      }) {
        const store = useSimStore.getState();
        const applied: string[] = [];
        if (args.machineId) {
          if (!MACHINE_CATALOG.some((m) => m.id === args.machineId)) {
            return { ok: false, reason: `Unknown machineId "${args.machineId}". Valid: ${MACHINE_CATALOG.map((m) => m.id).join(", ")}` };
          }
          store.setMachineId(args.machineId);
          applied.push(`machine=${args.machineId}`);
        }
        if (args.materialId) {
          if (!MATERIAL_LIBRARY.some((m) => m.id === args.materialId)) {
            return { ok: false, reason: `Unknown materialId "${args.materialId}".` };
          }
          store.setMaterial(args.materialId);
          applied.push(`material=${args.materialId}`);
        }
        if (args.action === "play") { store.play(); applied.push("play"); }
        else if (args.action === "pause") { store.pause(); applied.push("pause"); }
        else if (args.action === "reset") { store.reset(); applied.push("reset"); }
        else if (args.action === "step_forward") { store.stepForward(); applied.push("step_forward"); }
        else if (args.action === "step_backward") { store.stepBackward(); applied.push("step_backward"); }
        return { ok: true, applied, state: api.getState() };
      },
    };

    (window as unknown as Record<string, unknown>).__CNC_PRO_API__ = api;

    // site.js is loaded early from layout.tsx <head>; guard against missing tag only.
    if (!document.querySelector('script[src="./site.js"], #oaw-site-module')) {
      const s = document.createElement("script");
      s.id = "oaw-site-module";
      s.type = "module";
      s.src = "./site.js";
      document.body.appendChild(s);
    }

    return () => {
      delete (window as unknown as Record<string, unknown>).__CNC_PRO_API__;
    };
  }, []);

  return null;
}
