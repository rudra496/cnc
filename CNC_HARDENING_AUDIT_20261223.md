# CNC Hardening Audit — 2026-12-23

## Scope and conformance

- Working branch: `junie/hardening-20261223`; local only, no push.
- Stage 1 Open Agentic Web conformance remains intact. No changes were made to `public/runtime/`, `public/agent-manifest.json`, `public/cnc_copilot.network.json`, `public/links.json`, or `public/bridge/agent-manifest.json`.
- The site action names and input schemas remain unchanged (registered schema SHA-256: `529d1a502213c0c0b0b335cf3a5c48b4c554a58f4cc80a96f1c5161fb30c10c9`). Peer bridge action schemas remain unchanged (SHA-256: `4a3bc28dc9522f62f8111a66982a1f9d094a90d363e86b7c84663a1c3b1332ad`).
- The audit exercised the static engine, TS parser/feeds, `CncAgentBridge`, and both action registries; examples were taken from the actual 28-entry `CNC_EXAMPLES` catalog.

## Severity-ranked findings

| Severity | Finding and evidence (`file:line`) | Impact | Disposition |
|---|---|---|---|
| **HIGH** | G83 accepted arbitrarily small positive pecks and deep depths; the parser expanded moves without a ceiling (`src/lib/cnc/parser.ts:171-185, 428-443`). A 34-character cycle input was observed exhausting a 4 GB heap. | Attacker-controlled G-code could exhaust browser memory or stall the simulator. | Fixed with a 200,000-move cap, a single parse error, and immediate loop exit (`src/lib/cnc/parser.ts:171-185, 433-443`). The bridge also rejects inputs above 1,000,000 characters (`src/components/cnc/CncAgentBridge.tsx:46-55`). |
| **HIGH** | The TS bridge audit did not check machine travel limits; only rapid-Z and spindle/feed conditions were checked (`src/components/cnc/CncAgentBridge.tsx:77-105`). The TS parser has bounds, but the audit did not compare them with the machine envelope. | A program outside ±X/±Y/±Z travel can be presented without an envelope warning by the TS audit. | **Residual / not patched** per the surgical scope; the static engine checks its configured envelope (`public/cnc-static-engine.js:336-344`). |
| **HIGH** | Static parsing previously classified canned-cycle retract/re-entry rapid moves as crash risks (`public/cnc-static-engine.js:424-453`); the TS bridge similarly lost modal G83 context on following `X/Y`-only lines (`src/components/cnc/CncAgentBridge.tsx:19-43, 77-86`). | Safe peck cycles produced false `FAIL_CRASH_RISK` results. | Fixed by explicit static canned-cycle expansion and modal cycle-line tracking in the bridge; all 28 examples now avoid false crash verdicts. |
| **HIGH** | Static arc length used the endpoint chord and omitted full circles; this undercounted path distance and time (former implementation in `public/cnc-static-engine.js:198-289`). TS arc length omitted the helical-axis delta (`src/lib/cnc/parser.ts:187-195`, former implementation). | Cycle time and USD estimates could be materially understated; the prior full-circle example was underquoted by up to 27×. | Fixed: static G02/G03 now accounts for I/J/K and R arcs, full circles, helical distance, swept bounds, and G17/G18/G19 extrema (`public/cnc-static-engine.js:182-239, 459-475`); TS length includes orthogonal-axis travel (`src/lib/cnc/parser.ts:187-195`). |
| **HIGH** | The TS bridge audit returned `SAFE_TO_SIMULATE` for non-motion text such as `%%%` because it accepted an empty move list (`src/components/cnc/CncAgentBridge.tsx:53-61`, former behavior). | Malformed input could receive a positive safety verdict. | Fixed: the audit now requires at least one finite, non-dwell motion (`src/components/cnc/CncAgentBridge.tsx:53-62`). |
| **MEDIUM** | Both parsers previously used comment regexes with quadratic behavior on repeated unmatched opening parentheses (former paths at `public/cnc-static-engine.js:198-203` and `src/lib/cnc/parser.ts:29-72`). Baseline timing for 40,000 open parentheses was approximately 650 ms static and 1,289 ms TS. | Large comments could consume disproportionate CPU. | Replaced with linear character scans (`public/cnc-static-engine.js:157-174`; `src/lib/cnc/parser.ts:29-60`). The regression suite checks the same 40,000-character shape under a 600 ms bound. |
| **MEDIUM** | Static parsing silently ignored lines after 1,200 (`public/cnc-static-engine.js:174-175`); static material access used inherited object keys and could produce successful NaN results (`public/cnc-static-engine.js:332-347`, former implementation). | Hidden program tail and prototype-key inputs could bypass reliable audit or return invalid feeds/speeds. | Fixed with explicit `truncated`/`totalLineCount` and `PROGRAM_TRUNCATED`, payload/line/move caps (`public/cnc-static-engine.js:255-267, 301-303, 488-504`) and own-property lookup plus finite/range validation (`public/cnc-static-engine.js:530-558`). |
| **MEDIUM** | Static quote inputs previously allowed negative/unbounded rates and setup fees (`public/cnc-static-engine.js:177-178`, former implementation). TS rate handling treated finite zero as the default `$65/hr` (`src/components/cnc/CncAgentBridge.tsx:105-114`, former behavior). | Negative quotes or inconsistent shop-rate behavior. | Fixed: both engines clamp finite rates to `$10–$500/hr`; setup fee is non-negative; static quote arithmetic uses unrounded cycle time (`public/cnc-static-engine.js:269-276, 492-497`; `src/components/cnc/CncAgentBridge.tsx:108-114`). |
| **MEDIUM** | TS G-code parsing rounded decimal G codes, so `G91.1` could become incremental `G91`; a separate `G28` detector also rounded (`src/lib/cnc/parser.ts:303-384, 396-402`, former behavior). R-format arcs with identical start/end could divide by zero (`src/lib/cnc/parser.ts:90-124`, former behavior). Negative dwell was accepted (`src/lib/cnc/parser.ts:387-393`). | Wrong modal state, non-finite arc output, and negative cycle-time contribution. | Fixed by ignoring non-integer modal codes and matching `G28` exactly (`src/lib/cnc/parser.ts:306-308, 396-402`), rejecting degenerate R arcs (`src/lib/cnc/parser.ts:481-484`), and clamping dwell to zero (`src/lib/cnc/parser.ts:387-393, 447-450`). |
| **MEDIUM** | TS unit power multiplied `MRR` in cm³/min directly by Kp (`src/lib/cnc/feeds.ts:107-112`, former calculation). | Power was overstated by 60× (example: 17.901 kW instead of 0.298 kW). | Fixed to `(MRR / 60) * Kp` with units corrected (`src/lib/cnc/feeds.ts:28-31, 107-112`). |
| **MEDIUM** | Null arguments dereferenced in peer inspection and site load actions (`public/bridge/bridge-actions.js:42-49`; `public/site-actions.js:115-119, 136-140`, former behavior). The site fallback returned the static move array (`public/site-actions.js:66-75`, former behavior). | Malformed action calls could throw; large fallback receipts exceeded the runtime’s 64 KB receipt limit. | Fixed with object/null guards and optional argument access; fallback strips `moves` (`public/bridge/bridge-actions.js:42-49`; `public/site-actions.js:69-74, 115-119, 136-140`). Schemas were not changed. |
| **MEDIUM** | The 16-entry TS material library has 8 Kp dictionary entries, but only 7 keys match; 9 materials therefore use the generic `1.0` fallback, while `wood-oak` is not a catalog material (`src/lib/cnc/materials.ts:24-24, 27-288`; `src/lib/cnc/feeds.ts:34-47`). | Power estimates for those nine materials lack calibrated material-specific Kp data. | **Residual / not patched**: coefficient changes are speculative without validated machining data. |

## Cross-engine drift table

| Area | `public/cnc-static-engine.js` / peer bridge | TS library / `CncAgentBridge` | Audit result |
|---|---|---|---|
| Envelope | Static `CncData.ENVELOPE`: X ±200 mm, Y ±150 mm, Z −60..100 mm; checks endpoints and sampled arc extrema. | Bridge checks Z rapid plunges, spindle-off cuts, and feed, but not machine travel bounds. | **Residual divergence:** the TS audit can miss X/Y/Z travel breaches. |
| Catalog | 7 static materials with `vcCarbide`, `vcHss`, `fzPerMmDia`, `kcMPa`, and per-material `maxRpm`. | 16 materials, 4 machines, 24 tools; material/tool surface speeds and chip loads are combined. | Catalog sizes and parameter models intentionally differ; static F&S is not a mirror of the ISO/tool library. Example: static 6061 is 220 m/min carbide, 75 m/min HSS, and `fzPerMmDia=0.008`; TS 6061 material is 250 m/min and 0.05 mm/tooth before the tool/material minimum. |
| Unit power | Static uses `mrrCm3Min * kcMPa / 60000`. | TS uses per-material Kp, with 9/16 materials falling back to `1.0`; calculation now converts MRR to cm³/s. | The 60× unit error is fixed; missing material Kp calibration remains. |
| RPM/feed clamps | Static RPM uses material max and `maxMachineRpm` (default 18,000); feed derives from `fzPerMmDia * diameter * flutes`. | TS global spindle ceiling is 24,000; bridge feed derives from tool/material chip loads and clamps overrides to axial/radial 10–100%, feed 50–150%. Active machine RPM is not passed into TS F&S. | **Residual numerical drift:** caps and formulas differ by design; invalid machine RPM and override bounds are now guarded. |
| Modal G20/G21/G90/G91 | Static tracks inch/mm and absolute/incremental state; decimal G codes are ignored. | TS tracks the same four modes; decimal codes are no longer rounded (`G91.1` remains a no-op). | No tested drift for these modes after fixes. |
| G02/G03 arcs | Static computes I/J/K and R arc sweeps, full circles, helical lengths, bounds, and envelope extents on G17/G18/G19. | TS parses the three planes and R/IJK arcs; R arcs with identical endpoints now error, and helical path length is included. | Tests cover CW/CCW full circles in all three planes, R quarter arcs, helical distance, and swept envelope. No cut-distance delta was observed across the 28 examples. G18/G19 orientation semantics still merit controller-specific validation. |
| G81/G82/G83 cycles | Static expands cycles, pecks, dwell, retract, and cancellation; bounded to 200,000 moves. | TS parser expands cycles and is bounded to 200,000 moves; bridge tracks modal cycle lines to avoid false crash warnings. | All built-in examples audit without CRITICAL warnings in either engine; G83 abuse is bounded. |
| Cycle time | Static rapid feed is 6,000 mm/min and the initial Z is 25 mm. | TS rapid feed is 5,000 mm/min and parser starts at Z=0; TS parser defaults feed to 100 mm/min while static warns when F is unset. | Across 28 examples: cut-distance difference >0.02 mm = **0/28**; returned cycle-time difference >0.1 s = **9/28**, maximum absolute delta **1.2 s**. Different rapid rates/start states explain the remaining timing drift. |
| USD quote | Default `$65/hr` and `$12` setup; finite rates clamp to `$10–$500`; quote uses raw cycle time. Setup fee can be supplied and clamps at zero. | Default `$65/hr` and `$12` setup; finite rates clamp to `$10–$500`; quote uses raw TS cycle time. Setup fee is fixed at `$12`. | Quote formula/clamps align for the default; machining quote difference >$0.01 = **4/28**, maximum **$0.02**, due to remaining cycle-time drift. |
| Action surface | Peer wrappers call the static engine and remove `moves` from successful receipts. | Site actions call the TS bridge; fallback static receipt now also removes `moves`. | Names/schemas are preserved; null and oversized inputs fail with controlled results. |

## Patches applied

- Reworked static G-code parsing/auditing for bounded linear comment/token scans, spaced words, correct modal units, signed S-to-absolute RPM, full arcs, canned cycles/dwell, safe rapid plunge checks, swept envelope/bounds, truncation reporting, non-finite totals, and bounded size/move counts.
- Hardened static F&S arguments, prototype-key material lookup, RPM/tool validation, and quote clamps.
- Hardened the TS parser against comment-scan DoS, non-finite coordinates, excessive G83 expansion, rounded decimal G codes, degenerate R arcs, negative dwell, and helical arc undercount.
- Corrected TS power unit conversion and hardened bridge input sizes, no-motion audits, rate/override clamping, and modal canned-cycle crash classification.
- Guarded null action arguments and stripped large move arrays from site fallback receipts; all action names and schemas remain unchanged.
- Added `tests/cnc-engine.test.mjs`: 118 test cases, 1,673 counted assertions, 168 deterministic valid F&S parameter combinations (7 materials × 2 tools × 3 diameters × 2 flute counts × 2 DOCs), invalid/prototype/Unicode/injection/huge-input cases, 100 seeded inputs across three engines, and 28-example audits.

## Verification results

| Command | Result |
|---|---|
| `node --test tests/cnc-engine.test.mjs` | **PASS** — 118 passed, 0 failed, 0 skipped; 1,673 counted assertions. Both engines audit all 28 examples without throwing or CRITICAL crash verdicts. |
| `npx tsc --noEmit` | **BLOCKED** — `npx` reports “This is not the tsc command you are looking for”; no local `tsc` executable is available to that invocation. |
| `node node_modules/typescript/bin/tsc --noEmit` | **FAIL (pre-existing project issues)** — 27 diagnostics in unrelated files/dependencies; no diagnostics in the changed TypeScript files. |
| `git diff --check` | **PASS** — no whitespace errors (Git emitted only configured LF→CRLF working-copy notices). |
| `node --check public/cnc-static-engine.js` | **PASS** |
| `node --check public/site-actions.js` | **PASS** |
| `node --check public/bridge/bridge-actions.js` | **PASS** |

The Node test runner emits a non-fatal `MODULE_TYPELESS_PACKAGE_JSON` warning because the project does not declare a package-wide module type for the browser bundle.

## Follow-up completion addendum (2026-12-23)

- **TS bridge travel-envelope check added** (`src/components/cnc/CncAgentBridge.tsx:108-126`): checks parsed bounds against the active machine's `maxTravel` (`±X/2`, `±Y/2` when `Y > 0`, `±Z`), flagging out-of-envelope programs as `CRITICAL` (`FAIL_CRASH_RISK`).
- **Rapid-feed rate aligned** (`src/lib/cnc/parser.ts:595`, `6bc6b59`): `5000 → 6000 mm/min`; max cycle-time delta across the 28 examples fell from `1.2 s` → **`0.19 s`** and max quote delta fell from `$0.02` → **`$0.01`** (remaining `0.19 s` reflects intentional `Z=25` clearance vs `Z=0` start height).
- **TypeScript clean to `0` errors** (`tsc --noEmit` exit `0`, `next.config.ts` `ignoreBuildErrors: false`):
  - Fixed `src/lib/cnc/store.ts` duplicate `setMaterial` and `playing: boolean` narrowing (`6bc6b59`).
  - Fixed `src/components/cnc/CncLayout.tsx:44` `react-resizable-panels` v4 `orientation` / `id` props (real mobile split-pane fix).
  - Fixed `src/components/cnc/CncScene.tsx:29` missing `isoCode`/`category` on `TOOL_FALLBACK`.
  - Typed icon props as `React.ComponentType` in `ControlBar.tsx`, `GuidePanel.tsx`, `ProgramPanel.tsx`, and `SceneOverlay.tsx`.
  - Added `src/types/css.d.ts` (`declare module "*.css";`).
  - Excluded standalone unimported template files (`examples`, and 7 unreferenced `src/components/ui/*.tsx` stubs — files preserved on disk) in `tsconfig.json`.
- **Stage 1 manifests & schemas:** untouched.
- **Residual note:** `9/16` materials in `src/lib/cnc/feeds.ts` still use the documented generic `Kp = 1.0` fallback pending validated machining coefficients.