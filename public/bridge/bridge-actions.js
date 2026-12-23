// Pure cross-site peer bridge actions (no DOM or React dependency — runs cleanly in hidden iframe).
import { CncData, CncEngine } from "../cnc-static-engine.js";

class BridgeActions {
  static EVERY_SITE = ["*"];

  static registerActions(actions) {
    actions.register({
      name: "get_cnc_state",
      description: "Read CNC Simulator Pro's public machine envelope, preset examples, supported materials, and limitations.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => ({
        machineEnvelopeMm: CncData.ENVELOPE,
        defaultStock: CncData.DEFAULT_STOCK,
        availablePresets: Object.values(CncData.PRESETS).map((p) => ({ id: p.id, name: p.name, material: p.material })),
        availableMaterials: Object.entries(CncData.MATERIALS).map(([id, m]) => ({ id, label: m.label })),
        notSupported: [
          "Direct USB/serial machine control",
          "5-axis kinematics or STL CAM generation",
        ],
      }),
    });

    actions.register({
      name: "inspect_gcode_program",
      description: "Audit a 3-axis G-code program for rapid plunges, spindle-off cuts, envelope breaches, cycle time, and USD cost quote.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["gcode"],
        properties: {
          gcode: { type: "string", minLength: 5 },
          shopRateUsdHr: { type: "number", minimum: 10, maximum: 500 },
        },
      },
      execute: (args) => {
        if (!args || typeof args !== "object" || Array.isArray(args)) {
          return { ok: false, reason: "Inspection arguments must be an object." };
        }
        const res = CncEngine.inspectGcode(args.gcode, { shopRateUsdHr: args.shopRateUsdHr });
        if (!res.ok) return res;
        const { moves, ...summary } = res;
        return summary;
      },
    });

    actions.register({
      name: "calculate_feeds_and_speeds",
      description: "Calculate deterministic milling RPM, feedrate (mm/min), chip load, MRR, and spindle power (kW).",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["material", "toolDiameterMm", "flutes", "depthOfCutMm"],
        properties: {
          material: { type: "string", enum: CncEngine.materialIds() },
          toolType: { type: "string", enum: ["carbide", "hss"] },
          toolDiameterMm: { type: "number", minimum: 0.1, maximum: 50 },
          flutes: { type: "integer", minimum: 1, maximum: 12 },
          depthOfCutMm: { type: "number", minimum: 0.1, maximum: 100 },
        },
      },
      execute: (args) => CncEngine.calculateFeedsSpeeds(args),
    });
  }
}

export const registerActions = BridgeActions.registerActions;
