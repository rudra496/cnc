// Pure deterministic 3-axis CNC G-code parser, safety auditor, and feeds/speeds engine.
// Safe in both browser (including hidden bridge iframe) and Node.js tests — zero DOM usage.

export const CncData = {
  ENVELOPE: { xMin: -200, xMax: 200, yMin: -150, yMax: 150, zMin: -60, zMax: 100 },
  DEFAULT_STOCK: { widthMm: 100, depthMm: 80, heightMm: 20, shopRateUsdHr: 65, setupFeeUsd: 12 },
  MATERIALS: {
    aluminum_6061: { label: "6061-T6 Aluminum", vcCarbide: 220, vcHss: 75, fzPerMmDia: 0.008, kcMPa: 750, maxRpm: 18000 },
    mild_steel_1018: { label: "1018 Mild Steel", vcCarbide: 110, vcHss: 30, fzPerMmDia: 0.005, kcMPa: 2100, maxRpm: 12000 },
    stainless_304: { label: "304 Stainless Steel", vcCarbide: 70, vcHss: 18, fzPerMmDia: 0.004, kcMPa: 2600, maxRpm: 9000 },
    brass_360: { label: "360 Free-Machining Brass", vcCarbide: 180, vcHss: 60, fzPerMmDia: 0.007, kcMPa: 850, maxRpm: 16000 },
    delrin_pom: { label: "Delrin (POM Acetal)", vcCarbide: 260, vcHss: 120, fzPerMmDia: 0.011, kcMPa: 280, maxRpm: 18000 },
    acrylic_pmma: { label: "Acrylic (PMMA)", vcCarbide: 200, vcHss: 90, fzPerMmDia: 0.009, kcMPa: 260, maxRpm: 16000 },
    hardwood_oak: { label: "Hardwood (Oak)", vcCarbide: 280, vcHss: 110, fzPerMmDia: 0.013, kcMPa: 180, maxRpm: 20000 },
  },
  PRESETS: {
    alu_pocket: {
      id: "alu_pocket",
      name: "6061 Aluminum Rectangular Pocket",
      material: "aluminum_6061",
      toolDiameterMm: 6,
      gcode: [
        "(6061-T6 Aluminum Pocket - 6mm 3-flute Carbide)",
        "G21 G90 G17",
        "T1 M06",
        "M03 S11600",
        "G00 Z10.0",
        "G00 X-30.0 Y-20.0",
        "G01 Z-2.0 F300",
        "G01 X30.0 Y-20.0 F1100",
        "G01 X30.0 Y20.0",
        "G01 X-30.0 Y20.0",
        "G01 X-30.0 Y-20.0",
        "G01 Z-4.0 F300",
        "G01 X22.0 Y-12.0 F1100",
        "G01 X22.0 Y12.0",
        "G01 X-22.0 Y12.0",
        "G01 X-22.0 Y-12.0",
        "G01 X-12.0 Y-4.0",
        "G01 X12.0 Y-4.0",
        "G01 X12.0 Y4.0",
        "G01 X-12.0 Y4.0",
        "G00 Z15.0",
        "M05",
        "G00 X0.0 Y0.0",
        "M30",
      ].join("\n"),
    },
    contour_bracket: {
      id: "contour_bracket",
      name: "Mounting Bracket Outer Contour",
      material: "mild_steel_1018",
      toolDiameterMm: 8,
      gcode: [
        "(Mounting Bracket Contour - 8mm Carbide)",
        "G21 G90 G17",
        "T2 M06",
        "M03 S4400",
        "G00 Z12.0",
        "G00 X-42.0 Y-30.0",
        "G01 Z-1.5 F180",
        "G01 X42.0 Y-30.0 F420",
        "G01 X42.0 Y30.0",
        "G01 X10.0 Y30.0",
        "G01 X0.0 Y18.0",
        "G01 X-10.0 Y30.0",
        "G01 X-42.0 Y30.0",
        "G01 X-42.0 Y-30.0",
        "G01 Z-3.0 F180",
        "G01 X42.0 Y-30.0 F420",
        "G01 X42.0 Y30.0",
        "G01 X-42.0 Y30.0",
        "G01 X-42.0 Y-30.0",
        "G00 Z20.0",
        "M05",
        "M30",
      ].join("\n"),
    },
    drill_grid: {
      id: "drill_grid",
      name: "6-Hole Bearing Plate Drill Cycle",
      material: "brass_360",
      toolDiameterMm: 5,
      gcode: [
        "(6-Hole Drill Pattern - 5mm Drill)",
        "G21 G90",
        "T3 M06",
        "M03 S3800",
        "G00 Z10.0",
        "G00 X-30.0 Y-18.0",
        "G01 Z-8.0 F160",
        "G00 Z5.0",
        "G00 X0.0 Y-18.0",
        "G01 Z-8.0 F160",
        "G00 Z5.0",
        "G00 X30.0 Y-18.0",
        "G01 Z-8.0 F160",
        "G00 Z5.0",
        "G00 X30.0 Y18.0",
        "G01 Z-8.0 F160",
        "G00 Z5.0",
        "G00 X0.0 Y18.0",
        "G01 Z-8.0 F160",
        "G00 Z5.0",
        "G00 X-30.0 Y18.0",
        "G01 Z-8.0 F160",
        "G00 Z20.0",
        "M05",
        "M30",
      ].join("\n"),
    },
    circle_boss: {
      id: "circle_boss",
      name: "Octagonal Sensor Boss Roughing",
      material: "delrin_pom",
      toolDiameterMm: 6,
      gcode: [
        "(Octagonal Boss - Delrin POM)",
        "G21 G90 G17",
        "T1 M06",
        "M03 S13800",
        "G00 Z10.0",
        "G00 X28.0 Y0.0",
        "G01 Z-3.0 F600",
        "G01 X19.8 Y19.8 F1600",
        "G01 X0.0 Y28.0",
        "G01 X-19.8 Y19.8",
        "G01 X-28.0 Y0.0",
        "G01 X-19.8 Y-19.8",
        "G01 X0.0 Y-28.0",
        "G01 X19.8 Y-19.8",
        "G01 X28.0 Y0.0",
        "G00 Z18.0",
        "M05",
        "M30",
      ].join("\n"),
    },
    crash_demo: {
      id: "crash_demo",
      name: "⚠ Faulty Program (Crash Audit Demo)",
      material: "aluminum_6061",
      toolDiameterMm: 6,
      gcode: [
        "(DELIBERATE CRASH DEMO: missing M03, rapid into stock, envelope breach)",
        "G21 G90",
        "T1 M06",
        "G00 X0.0 Y0.0 Z-8.0",
        "G01 X240.0 Y0.0",
        "G01 X240.0 Y40.0 F900",
        "G00 Z10.0",
        "M30",
      ].join("\n"),
    },
  },
};

function stripGcodeComments(line) {
  let code = "";
  let depth = 0;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (depth > 0) {
      if (char === "(") depth++;
      else if (char === ")") depth--;
    } else if (char === "(") {
      depth = 1;
    } else if (char === ";") {
      break;
    } else {
      code += char;
    }
  }
  return code.trim().toUpperCase();
}

function arcSweep(start, end, clockwise) {
  let sweep = clockwise ? start - end : end - start;
  while (sweep < 0) sweep += 2 * Math.PI;
  return sweep < 1e-10 ? 2 * Math.PI : sweep;
}

function arcGeometry(from, to, plane, offsets, radiusWord, clockwise) {
  const axes = plane === 18 ? ["x", "z", "y", "i", "k"]
    : plane === 19 ? ["y", "z", "x", "j", "k"]
      : ["x", "y", "z", "i", "j"];
  const [uAxis, vAxis, wAxis, uOffset, vOffset] = axes;
  const startU = from[uAxis], startV = from[vAxis];
  const endU = to[uAxis], endV = to[vAxis];
  const du = endU - startU, dv = endV - startV;
  const chord = Math.hypot(du, dv);
  let centerU, centerV;
  if (offsets[uOffset] !== undefined || offsets[vOffset] !== undefined) {
    centerU = startU + (offsets[uOffset] ?? 0);
    centerV = startV + (offsets[vOffset] ?? 0);
  } else if (radiusWord !== undefined && chord > 1e-9) {
    const radius = Math.abs(radiusWord);
    if (radius < chord / 2 - 1e-7) return null;
    const midU = (startU + endU) / 2;
    const midV = (startV + endV) / 2;
    const height = Math.sqrt(Math.max(0, radius * radius - (chord / 2) ** 2));
    const perpU = -dv / chord, perpV = du / chord;
    const candidates = [
      [midU + height * perpU, midV + height * perpV],
      [midU - height * perpU, midV - height * perpV],
    ].map(([u, v]) => {
      const start = Math.atan2(startV - v, startU - u);
      const end = Math.atan2(endV - v, endU - u);
      return { u, v, start, sweep: arcSweep(start, end, clockwise) };
    });
    const wantsShort = radiusWord >= 0;
    const selected = candidates.find((candidate) => wantsShort
      ? candidate.sweep <= Math.PI + 1e-7
      : candidate.sweep >= Math.PI - 1e-7) ?? candidates[0];
    centerU = selected.u;
    centerV = selected.v;
  } else {
    return null;
  }

  const radius = Math.hypot(startU - centerU, startV - centerV);
  if (!Number.isFinite(radius) || radius <= 0) return null;
  const startAngle = Math.atan2(startV - centerV, startU - centerU);
  const endAngle = Math.atan2(endV - centerV, endU - centerU);
  const sweep = chord < 1e-7 && (offsets[uOffset] !== undefined || offsets[vOffset] !== undefined)
    ? 2 * Math.PI
    : arcSweep(startAngle, endAngle, clockwise);
  const points = [from, to];
  for (const angle of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const traversed = clockwise
      ? (startAngle - angle + 2 * Math.PI) % (2 * Math.PI)
      : (angle - startAngle + 2 * Math.PI) % (2 * Math.PI);
    if (traversed > sweep + 1e-8) continue;
    const point = { ...from };
    point[uAxis] = centerU + radius * Math.cos(angle);
    point[vAxis] = centerV + radius * Math.sin(angle);
    point[wAxis] = from[wAxis] + (to[wAxis] - from[wAxis]) * (traversed / sweep);
    points.push(point);
  }
  return { length: Math.hypot(radius * sweep, to[wAxis] - from[wAxis]), points };
}

export class CncEngine {
  static presetIds() {
    return Object.keys(CncData.PRESETS);
  }

  static materialIds() {
    return Object.keys(CncData.MATERIALS);
  }

  /**
   * Parse and deterministically audit a 3-axis G-code program.
   * Returns moves for 3D simulation + safety warnings + cycle time + shop cost.
   */
  static inspectGcode(gcodeText, options = {}) {
    if (typeof gcodeText !== "string" || gcodeText.trim().length === 0) {
      return { ok: false, reason: "G-code program cannot be empty." };
    }
    if (gcodeText.length > 1_000_000) return { ok: false, reason: "G-code program exceeds the 1,000,000 character limit." };
    const config = options && typeof options === "object" && !Array.isArray(options) ? options : {};
    const normalized = gcodeText.replace(/\r\n?/g, "\n");
    const allLines = normalized.split("\n");
    if (allLines.length > 200_000) return { ok: false, reason: "G-code program exceeds the 200,000 line limit." };
    const maxLines = 1200;
    const rawLines = allLines.slice(0, maxLines);
    const totalLineCount = allLines.length;
    const truncated = totalLineCount > maxLines;
    const env = CncData.ENVELOPE;
    const suppliedRate = Number(config.shopRateUsdHr);
    const shopRate = Number.isFinite(suppliedRate)
      ? Math.min(500, Math.max(10, suppliedRate))
      : CncData.DEFAULT_STOCK.shopRateUsdHr;
    const suppliedSetup = Number(config.setupFeeUsd);
    const setupFee = Number.isFinite(suppliedSetup)
      ? Math.max(0, suppliedSetup)
      : CncData.DEFAULT_STOCK.setupFeeUsd;

    let position = { x: 0, y: 0, z: 25 };
    let absMode = true;
    let unitsScale = 1;
    let motionMode = 0;
    let plane = 17;
    let cannedCycle = null;
    let cannedR = null;
    let cannedDepth = null;
    let feed = 0;
    let spindleOn = false;
    let rpm = 0;
    let activeTool = null;
    const toolsUsed = [];
    const moves = [];
    const warnings = [];
    let rapidDistMm = 0;
    let cutDistMm = 0;
    let cycleTimeSec = 0;
    const rapidFeedMmMin = 6000;
    const bounds = { xMin: Infinity, xMax: -Infinity, yMin: Infinity, yMax: -Infinity, zMin: Infinity, zMax: -Infinity };
    let hasProgramEnd = false;
    let moveLimitReached = false;
    const warn = (severity, line, code, message) => warnings.push({ severity, line, code, message });
    if (truncated) {
      warn("HIGH", maxLines + 1, "PROGRAM_TRUNCATED", `Only the first ${maxLines} lines were audited; the program has ${totalLineCount} lines.`);
    }

    const recordMove = (from, to, type, line, pathPoints = [from, to], cycleMove = false, dwell = 0) => {
      if (moves.length >= 200_000) {
        moveLimitReached = true;
        warn("CRITICAL", line, "MOVE_LIMIT", "G-code exceeds the 200,000 move audit limit.");
        return false;
      }
      const length = type === "dwell" ? 0 : (pathPoints._length ?? Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z));
      if (![from.x, from.y, from.z, to.x, to.y, to.z, length, dwell].every(Number.isFinite)) {
        moveLimitReached = true;
        warn("CRITICAL", line, "NON_FINITE_MOVE", "G-code generated a non-finite move value.");
        return false;
      }
      if (type === "dwell") {
        cycleTimeSec += Math.max(0, dwell);
        bounds.xMin = Math.min(bounds.xMin, from.x); bounds.xMax = Math.max(bounds.xMax, from.x);
        bounds.yMin = Math.min(bounds.yMin, from.y); bounds.yMax = Math.max(bounds.yMax, from.y);
        bounds.zMin = Math.min(bounds.zMin, from.z); bounds.zMax = Math.max(bounds.zMax, from.z);
        moves.push({ line, type, x1: from.x, y1: from.y, z1: from.z, x2: to.x, y2: to.y, z2: to.z, feed: Math.round(feed), rpm: Math.round(rpm), dwell: Math.max(0, dwell) });
        return true;
      }
      if (length <= 0.0001) return true;
      if (type === "rapid") {
        rapidDistMm += length;
        cycleTimeSec += (length / rapidFeedMmMin) * 60;
        if (!cycleMove && to.z < 0 && (to.z < from.z || to.x !== from.x || to.y !== from.y)) {
          const code = from.z >= 0 && to.z < from.z ? "RAPID_PLUNGE" : "RAPID_IN_STOCK";
          warn("CRITICAL", line, code, `G00 rapid motion below Z=0 (to Z=${to.z.toFixed(1)} mm).`);
        }
      } else {
        cutDistMm += length;
        if (!spindleOn) warn("CRITICAL", line, "SPINDLE_OFF", `Cutting move G0${motionMode} with spindle OFF (missing M03/M04).`);
        if (feed <= 0) warn("HIGH", line, "MISSING_FEED", `Cutting move G0${motionMode} before any feedrate (F) was set.`);
        cycleTimeSec += (length / (feed > 0 ? feed : 500)) * 60;
      }
      const pathOutside = pathPoints.some((point) => point.x < env.xMin || point.x > env.xMax || point.y < env.yMin || point.y > env.yMax || point.z < env.zMin || point.z > env.zMax);
      if (pathOutside) {
        warn("CRITICAL", line, "ENVELOPE_BREACH", `Move (${to.x.toFixed(1)}, ${to.y.toFixed(1)}, ${to.z.toFixed(1)}) exceeds machine envelope.`);
      }
      for (const point of pathPoints) {
        bounds.xMin = Math.min(bounds.xMin, point.x); bounds.xMax = Math.max(bounds.xMax, point.x);
        bounds.yMin = Math.min(bounds.yMin, point.y); bounds.yMax = Math.max(bounds.yMax, point.y);
        bounds.zMin = Math.min(bounds.zMin, point.z); bounds.zMax = Math.max(bounds.zMax, point.z);
      }
      moves.push({
        line,
        type: type === "rapid" ? "rapid" : "cut",
        x1: Number(from.x.toFixed(2)), y1: Number(from.y.toFixed(2)), z1: Number(from.z.toFixed(2)),
        x2: Number(to.x.toFixed(2)), y2: Number(to.y.toFixed(2)), z2: Number(to.z.toFixed(2)),
        feed: type === "rapid" ? rapidFeedMmMin : Math.round(feed),
        rpm: Math.round(rpm),
      });
      return true;
    };

    const resolveAxis = (current, value) => value === undefined
      ? current
      : absMode ? value * unitsScale : current + value * unitsScale;

    for (let index = 0; index < rawLines.length && !moveLimitReached; index++) {
      const lineNo = index + 1;
      const clean = stripGcodeComments(rawLines[index]);
      if (!clean) continue;
      const tokens = clean.match(/[A-Z]\s*[-+]?(?:\d+\.?\d*|\.\d+)/g) || [];
      const words = tokens.map((token) => {
        const match = token.match(/^([A-Z])\s*([-+]?(?:\d+\.?\d*|\.\d+))$/);
        return match ? { letter: match[1], value: Number(match[2]) } : null;
      }).filter(Boolean);
      if (words.some((word) => !Number.isFinite(word.value))) {
        return { ok: false, reason: `Line ${lineNo} contains a non-finite numeric value.` };
      }
      const values = new Map();
      for (const word of words) values.set(word.letter, word.value);
      const get = (letter) => values.has(letter) ? values.get(letter) : undefined;
      let dwellLine = false;
      for (const word of words) {
        if (word.letter === "G") {
          if (!Number.isInteger(word.value)) continue;
          const code = word.value;
          if (code === 0 || code === 1 || code === 2 || code === 3) {
            motionMode = code;
            cannedCycle = null;
          } else if (code === 4) {
            dwellLine = true;
          } else if (code === 17 || code === 18 || code === 19) {
            plane = code;
          } else if (code === 20) {
            unitsScale = 25.4;
          } else if (code === 21) {
            unitsScale = 1;
          } else if (code === 80) {
            cannedCycle = null;
          } else if (code === 81 || code === 82 || code === 83) {
            cannedCycle = code;
            motionMode = 1;
          } else if (code === 90) {
            absMode = true;
          } else if (code === 91) {
            absMode = false;
          }
        } else if (word.letter === "M") {
          if (word.value === 3 || word.value === 4) spindleOn = true;
          else if (word.value === 5) spindleOn = false;
          else if (word.value === 30 || word.value === 2) hasProgramEnd = true;
        }
      }
      if (get("S") !== undefined) rpm = Math.abs(get("S"));
      if (get("F") !== undefined) feed = get("F") * unitsScale;
      if (get("T") !== undefined) {
        activeTool = `T${Math.round(get("T"))}`;
        if (!toolsUsed.includes(activeTool)) toolsUsed.push(activeTool);
      }

      const xWord = get("X"), yWord = get("Y"), zWord = get("Z");
      const hasAxis = xWord !== undefined || yWord !== undefined || zWord !== undefined;
      const target = { x: resolveAxis(position.x, xWord), y: resolveAxis(position.y, yWord), z: resolveAxis(position.z, zWord) };
      if (!Object.values(target).every(Number.isFinite)) return { ok: false, reason: `Line ${lineNo} resolves to a non-finite coordinate.` };

      if (dwellLine) {
        const seconds = Math.max(0, get("P") ?? get("X") ?? 0);
        recordMove(position, position, "dwell", lineNo, [position], false, seconds);
        continue;
      }

      if (cannedCycle !== null && hasAxis) {
        const rPlane = get("R") !== undefined ? get("R") * unitsScale : cannedR ?? 5;
        const depth = zWord !== undefined ? target.z : cannedDepth ?? position.z;
        cannedR = rPlane;
        cannedDepth = depth;
        const retract = { x: target.x, y: target.y, z: rPlane };
        recordMove(position, retract, "rapid", lineNo, [position, retract], true);
        if (cannedCycle === 83) {
          const peck = get("Q") !== undefined && get("Q") > 0 ? get("Q") * unitsScale : 5;
          let currentZ = rPlane;
          let cyclePosition = retract;
          while (currentZ > depth && !moveLimitReached) {
            const nextZ = Math.max(depth, currentZ - peck);
            const cut = { x: target.x, y: target.y, z: nextZ };
            recordMove(cyclePosition, cut, "cut", lineNo);
            currentZ = nextZ;
            recordMove(cut, retract, "rapid", lineNo, [cut, retract], true);
            cyclePosition = retract;
            if (currentZ > depth) {
              const reentry = { x: target.x, y: target.y, z: Math.min(rPlane, currentZ + 1) };
              recordMove(retract, reentry, "rapid", lineNo, [retract, reentry], true);
              cyclePosition = reentry;
            }
          }
        } else {
          const cut = { x: target.x, y: target.y, z: depth };
          recordMove(retract, cut, "cut", lineNo);
          if (cannedCycle === 82) recordMove(cut, cut, "dwell", lineNo, [cut], true, Math.max(0, get("P") ?? 0));
          recordMove(cut, retract, "rapid", lineNo, [cut, retract], true);
        }
        position = retract;
        continue;
      }

      const iWord = get("I"), jWord = get("J"), kWord = get("K");
      const hasArcOffset = iWord !== undefined || jWord !== undefined || kWord !== undefined;
      const isArc = motionMode === 2 || motionMode === 3;
      if (isArc && (hasAxis || hasArcOffset || get("R") !== undefined)) {
        const offsets = { i: iWord === undefined ? undefined : iWord * unitsScale,
          j: jWord === undefined ? undefined : jWord * unitsScale,
          k: kWord === undefined ? undefined : kWord * unitsScale };
        const geometry = arcGeometry(position, target, plane, offsets,
          get("R") === undefined ? undefined : get("R") * unitsScale, motionMode === 2);
        if (!geometry) {
          warn("HIGH", lineNo, "INVALID_ARC", "Arc has inconsistent or degenerate center/radius data and was not simulated.");
          continue;
        }
        geometry.points._length = geometry.length;
        recordMove(position, target, "cut", lineNo, geometry.points);
        position = target;
        continue;
      }

      if (hasAxis) {
        const type = motionMode === 0 ? "rapid" : "cut";
        recordMove(position, target, type, lineNo);
        position = target;
      }
    }

    if (!hasProgramEnd) warn("LOW", rawLines.length, "MISSING_M30", "No M30/M02 program-end command detected.");
    if (moveLimitReached) return { ok: false, reason: "G-code exceeds the audit move limit." };
    if (moves.length === 0) return { ok: false, reason: "No motion commands (G00/G01 with X/Y/Z) were found in the G-code." };

    if (![rapidDistMm, cutDistMm, cycleTimeSec, feed, rpm].every(Number.isFinite)) {
      return { ok: false, reason: "G-code generated non-finite audit totals." };
    }
    const cycleSec = Number(cycleTimeSec.toFixed(1));
    const machineCostUsd = Number(((cycleTimeSec / 3600) * shopRate).toFixed(2));
    const totalQuoteUsd = Number((setupFee + machineCostUsd).toFixed(2));
    const criticalCount = warnings.filter((warning) => warning.severity === "CRITICAL").length;
    const riskVerdict = criticalCount > 0 ? "FAIL_CRASH_RISK" : warnings.length > 0 ? "PASS_WITH_NOTES" : "SAFE_TO_SIMULATE";
    return {
      ok: true,
      lineCount: rawLines.length,
      totalLineCount,
      truncated,
      moveCount: moves.length,
      toolsUsed,
      finalRpm: Math.round(rpm),
      finalFeedMmMin: Math.round(feed),
      rapidDistanceMm: Number(rapidDistMm.toFixed(2)),
      cutDistanceMm: Number(cutDistMm.toFixed(2)),
      boundsMm: {
        xMin: Number(bounds.xMin.toFixed(2)), xMax: Number(bounds.xMax.toFixed(2)),
        yMin: Number(bounds.yMin.toFixed(2)), yMax: Number(bounds.yMax.toFixed(2)),
        zMin: Number(bounds.zMin.toFixed(2)), zMax: Number(bounds.zMax.toFixed(2)),
      },
      estimatedCycleSeconds: cycleSec,
      estimatedCycleMinutes: Number((cycleSec / 60).toFixed(2)),
      costEstimateUsd: { setupFeeUsd: setupFee, machiningUsd: machineCostUsd, totalUsd: totalQuoteUsd, shopRateUsdHr: shopRate },
      riskVerdict,
      warningCount: warnings.length,
      criticalCount,
      warnings: warnings.slice(0, 15),
      moves,
    };
  }

  /**
   * Compute deterministic milling feeds, speeds, MRR, and spindle power.
   */
  static calculateFeedsSpeeds(args = {}) {
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      return { ok: false, reason: "Feeds and speeds arguments must be an object." };
    }
    const {
      material = "aluminum_6061",
      toolType = "carbide",
      toolDiameterMm = 6,
      flutes = 3,
      depthOfCutMm = 2,
      maxMachineRpm = 18000,
    } = args;
    if (typeof material !== "string" || !Object.hasOwn(CncData.MATERIALS, material)) {
      return { ok: false, reason: `Unknown material "${material}". Valid: ${Object.keys(CncData.MATERIALS).join(", ")}.` };
    }
    const mat = CncData.MATERIALS[material];
    if (toolType !== "carbide" && toolType !== "hss") return { ok: false, reason: "toolType must be carbide or hss." };
    if (!Number.isFinite(toolDiameterMm) || toolDiameterMm < 0.1 || toolDiameterMm > 50) {
      return { ok: false, reason: "toolDiameterMm must be between 0.1 and 50 mm." };
    }
    if (!Number.isInteger(flutes) || flutes < 1 || flutes > 12) {
      return { ok: false, reason: "flutes must be an integer between 1 and 12." };
    }
    if (!Number.isFinite(depthOfCutMm) || depthOfCutMm <= 0 || depthOfCutMm > toolDiameterMm * 3) {
      return { ok: false, reason: "depthOfCutMm must be positive and at most 3× tool diameter." };
    }
    if (!Number.isFinite(maxMachineRpm) || maxMachineRpm <= 0) {
      return { ok: false, reason: "maxMachineRpm must be a positive finite number." };
    }

    const vc = toolType === "hss" ? mat.vcHss : mat.vcCarbide;
    const idealRpm = (1000 * vc) / (Math.PI * toolDiameterMm);
    const rpm = Math.round(Math.min(idealRpm, mat.maxRpm, maxMachineRpm));
    const chipLoadMm = Number((mat.fzPerMmDia * toolDiameterMm).toFixed(4));
    const feedMmMin = Math.round(rpm * flutes * chipLoadMm);
    const widthOfCutMm = toolDiameterMm * 0.5; // 50% stepover assumption
    const mrrCm3Min = Number(((depthOfCutMm * widthOfCutMm * feedMmMin) / 1000).toFixed(2));
    const powerKw = Number(((mrrCm3Min * mat.kcMPa) / 60000).toFixed(3));
    const notes = [];
    if (idealRpm > Math.min(mat.maxRpm, maxMachineRpm)) {
      notes.push(`RPM capped from ${Math.round(idealRpm)} to ${rpm} (spindle limit); feed scaled accordingly.`);
    }
    notes.push("Assumes 50% radial stepover (ae = 0.5×D) and rigid workholding.");

    return {
      ok: true,
      material: mat.label,
      toolType: toolType === "hss" ? "HSS" : "Solid Carbide",
      toolDiameterMm,
      flutes,
      depthOfCutMm,
      surfaceSpeedMMin: vc,
      recommendedRpm: rpm,
      chipLoadMmPerTooth: chipLoadMm,
      recommendedFeedMmMin: feedMmMin,
      plungeFeedMmMin: Math.round(feedMmMin * 0.25),
      mrrCm3Min,
      estimatedSpindlePowerKw: powerKw,
      notes,
    };
  }
}
