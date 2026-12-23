// Registers CNC Simulator Pro live Three.js/Zustand operations with the Open Agentic Web runtime.
import { CncEngine } from "./cnc-static-engine.js";

function waitForBridge(timeoutMs = 6000) {
  if (typeof window !== "undefined" && window.__CNC_PRO_API__) {
    return Promise.resolve(window.__CNC_PRO_API__);
  }
  return new Promise((resolve) => {
    const start = Date.now();
    const tick = () => {
      if (typeof window !== "undefined" && window.__CNC_PRO_API__) {
        resolve(window.__CNC_PRO_API__);
      } else if (Date.now() - start >= timeoutMs) {
        resolve(null);
      } else {
        setTimeout(tick, 100);
      }
    };
    tick();
  });
}

export function registerActions(actions) {
  actions.register({
    name: "get_cnc_state",
    description: "Read the active 3D CNC Simulator Pro state: loaded program, machine architecture, material, workpiece dimensions, live X/Y/Z/RPM/FEED DRO, parse errors, catalog counts (28 examples, 4 machines, 16 materials), and unsupported features.",
    effect: "read",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async () => {
      const api = await waitForBridge();
      if (api) return api.getState();
      return { ok: false, reason: "3D simulator bridge not mounted yet. Wait a second and retry." };
    },
  });

  actions.register({
    name: "list_example_programs",
    description: "List or search the 28 built-in CNC G-code example programs (pockets, drilling cycles G81/G83, cutter comp G41, cam lobe, gear pocket, spiral, etc.).",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        query: { type: "string", description: "Optional search keyword such as 'gear', 'drill', 'pocket', 'spiral'." },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (api) return api.listExamples(args?.query);
      return { ok: false, reason: "3D simulator bridge not mounted yet." };
    },
  });

  actions.register({
    name: "inspect_gcode_program",
    description: "Deterministically parse and safety-audit any G-code program (or the currently loaded program if omitted). Returns bounds, rapid plunges, spindle-off cuts, missing feeds, cycle time, and USD machining quote.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        gcode: { type: "string", description: "Optional raw G-code text. Omit to audit the currently loaded program." },
        shopRateUsdHr: { type: "number", minimum: 10, maximum: 500, description: "Optional hourly shop rate in USD (default 65)." },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (api) return api.inspectGcode(args?.gcode, args?.shopRateUsdHr);
      if (args?.gcode) {
        const result = CncEngine.inspectGcode(args.gcode, { shopRateUsdHr: args.shopRateUsdHr });
        if (!result.ok) return result;
        const { moves, ...summary } = result;
        return summary;
      }
      return { ok: false, reason: "3D simulator bridge not mounted yet." };
    },
  });

  actions.register({
    name: "calculate_feeds_and_speeds",
    description: "Calculate deterministic CNC milling RPM, feedrate (mm/min), chip load, MRR (cm3/min), spindle power (kW), DOC/WOC, and safety warnings using CNC Simulator Pro's real material & tool catalogs.",
    effect: "read",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["materialId", "toolNumber"],
      properties: {
        materialId: { type: "string", description: "Material ID from website_get_cnc_state (e.g. 'aluminum-6061', 'steel-mild', 'titanium-grade5')." },
        toolNumber: { type: "integer", minimum: 1, maximum: 50, description: "Catalog tool number (e.g. 1 = Ø6 3-flute carbide end mill, 2 = Ø10 rougher)." },
        axialOverride: { type: "number", minimum: 10, maximum: 100, description: "Optional % of max axial DOC (default 100)." },
        radialOverridePct: { type: "number", minimum: 10, maximum: 100, description: "Optional % of max radial WOC (default 100)." },
        feedOverridePct: { type: "number", minimum: 50, maximum: 150, description: "Optional % of nominal feed (default 100)." },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (api) return api.calculateFeedsAndSpeeds(args);
      return { ok: false, reason: "3D simulator bridge not mounted yet." };
    },
  });

  actions.register({
    name: "load_example_program",
    description: "Load one of the 28 built-in example G-code programs directly into the live 3D Three.js material-removal simulator and return its safety audit.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["exampleId"],
      properties: {
        exampleId: { type: "string", description: "Example ID from website_list_example_programs." },
        autoPlay: { type: "boolean", description: "Whether to start animating immediately (default true)." },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (!api) return { ok: false, reason: "3D simulator bridge not mounted yet." };
      return api.loadExample(args?.exampleId, args?.autoPlay !== false);
    },
  });

  actions.register({
    name: "load_custom_gcode",
    description: "Load custom G-code directly into the live 3D Three.js simulator and immediately audit it. Reversible: visitor can switch back to any example at any time.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      required: ["gcode"],
      properties: {
        gcode: { type: "string", minLength: 5, description: "G-code program text." },
        autoPlay: { type: "boolean", description: "Whether to start animating immediately (default true)." },
        shopRateUsdHr: { type: "number", minimum: 10, maximum: 500 },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (!api) return { ok: false, reason: "3D simulator bridge not mounted yet." };
      return api.loadGcode(args?.gcode, { autoPlay: args?.autoPlay !== false, shopRateUsdHr: args?.shopRateUsdHr });
    },
  });

  actions.register({
    name: "control_simulator",
    description: "Control playback (play, pause, reset, step_forward, step_backward) or switch the active machine architecture (vmc_3axis, lathe_cnc, hmc_4axis, gantry_router) or workpiece material in the live 3D simulator.",
    effect: "write",
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        action: { type: "string", enum: ["play", "pause", "reset", "step_forward", "step_backward"] },
        machineId: { type: "string", enum: ["vmc_3axis", "lathe_cnc", "hmc_4axis", "gantry_router"] },
        materialId: { type: "string" },
      },
    },
    execute: async (args) => {
      const api = await waitForBridge();
      if (!api) return { ok: false, reason: "3D simulator bridge not mounted yet." };
      return api.controlSimulator(args || {});
    },
  });
}
