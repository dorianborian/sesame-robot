# Sesame Distro Board V3.2: changelog

V3.2 is a copy of V3.1 made in EasyEDA Pro (`Sesame-Distro-Board-V3.2`, Personal workspace),
made with File → Save as → Project Save as… and proven identical before any change:
0 differing design records, Gerber XOR 0.000000 mm² (`hardware/pcb/verify/reports/v3.2-clone-verification.md`).

Every change maps to a fault, a lead, or a harness check, with the evidence behind it.
Tags: `[FILES]` design source · `[GERBER]` manufactured output · `[DATASHEET]` cited datasheet ·
`[BENCH]` measured by Dorian · `[OPEN]` not established.

## Naming and identity

| Change | Why |
|---|---|
| Board, schematic, PCB and page renamed `…V3` / `DSV3.1 Sheet` → `…V3.2` / `DSV3.2 Sheet` | Fixes the V3 / V3.1 naming mismatch carried in V3.1 instead of propagating it |
| Title block REV 3.1 → 3.2, Date 2026-01-18 → 2026-09-24 | Revision identity. TITLE is bound to the project name, so it now reads `Sesame-Distro-Board-V3.2` (V3.1's frame said `SESAME DISTRO V3.1`). Company and Drawn By unchanged |

## Capacitor ratings: lead 1, and a second instance found by the harness

| Ref | V3.1 | V3.2 | Why |
|---|---|---|---|
| C12, C13 (VSYS, buck inputs) | 10 µF 6.3 V X5R 0402, C15525 | **22 µF 25 V X5R 0805, C45783** (Basic) | VSYS reaches 12.6 V on 12 V PD: 200% of the 6.3 V rating `[DATASHEET]` Samsung spec p.17 (applied DC must not exceed rated). Now 50% |
| C8, C9 (5V_SERVO output) | 22 µF 6.3 V X5R 0603, C59461 | **22 µF 25 V X5R 0805, C45783** | Worst-case rail 6.02 V is 96% of 6.3 V `[DATASHEET]`. Not in the brief; found by `PASSIVE_RATINGS`. Now 24% |
| C10 (CH224K VDD) | 1 µF 10 V **Y5V** 0402, C527031 (JLC stock 1) | **1 µF 25 V X5R 0402, C52923** (Basic, already used for C5) | Y5V loses most of its capacitance at 3.3 V; the part is effectively unobtainable |
| C2, C7, C11, C18, C_MUX1/2/3 (all 100 nF) | C3891429 (16 V, Extended, ~3.5k stock) and C3152552 (Extended, **stock 0**) | **100 nF 50 V X7R 0402, C307331** (Basic) | C18 was at 79% of 16 V on VSYS; C3152552 would stall assembly. One Basic reel for every 100 nF |

Evidence: `PASSIVE_RATINGS` went from 5 over limit (C8, C9, C12, C13, R4) to 1 (R4) after these swaps.

The Pro Device Manager's first swap of C12/C13 changed their symbol pin spacing (30 → 40 units).
That silently disconnected both pins from their wires. The harness caught it (`PIN_PAD_PARITY`:
"pad C12.1 is unconnected in the schematic but carries net VSYS on the PCB"). Fixed by restoring
the original symbol and swapping again with **Keep current symbol**. The schematic netlist is
again identical to V3.1 as pin partitions.

## Resistors: R4 (fault 3 / lead), feedback identifiability (fault 1)

| Ref | V3.1 | V3.2 | Why |
|---|---|---|---|
| R4 (CH224K VDD series) | 1 kΩ 0402, 62.5 mW, C11702 | **1 kΩ 1206, 250 mW, C4410** (Basic) | At 12.6 V VBUS with VDD shunt-regulated at ≥3.24 V it dissipates 87.6 mW: 140% of the 0402 rating. Now 35%. **Value kept at 1 kΩ**: WCH's CH224K reference circuit uses 1K here (CH224 datasheet V2.1 §6.2 and Fig 7-1). The brief's 5.1 kΩ proposal is not adopted `[DATASHEET]` |
| R8 (CH224K VBUS sense) | 10 kΩ | **unchanged** | Matches WCH's reference R2 = 10K (same figure). The brief's prime suspect for fault 3 is not a deviation |
| R7 (U3 FB bottom), R12 (U2 VSENSE bottom) | 10 kΩ 0402, C25744: the same reel as pull-ups R5, R15 and sense R8 | **10 kΩ 0603, C25804** (Basic), used only by the two feedback dividers | Fault 1 showed a divider value that was wrong on the assembled board and undetectable. A feedback reel shared with pull-ups hides a wrong value. `FB_PART_UNIQUE` FAIL → PASS |
| R6 (U3 FB top) | 45.3 kΩ 0603 C325695 (Extended, 3,061 in stock) | **45.3 kΩ 0603 C2933224** (FOJAN, Extended, 453,638 in stock) | Same value; the old part would run out within a few builds |

**Superseded on 2026-10-14:** R4 and R8 were removed when U8 became a CH224A (see *U8: CH224K → CH224A*); the CH224A takes VBUS directly.

Divider values are unchanged: 45.3k/10k → 3.318 V and 62k/10k → 5.760 V (`DIVIDER_MATH`).
SY8120B1's datasheet recommends 10k-1M for both resistors (p7), so the brief's suggestion
to lower the divider impedance goes against it and is not adopted `[DATASHEET]`.
All resistor swaps used Device Manager with **Keep current symbol**, and the schematic netlist is
verified identical to V3.1 as pin partitions after them.

## Feedback feed-forward (fault 1 block)

| Ref | V3.1 | V3.2 | Why |
|---|---|---|---|
| C20 (new) | none | **22 pF C0G 0402, C1555** (Basic) across R6, 3V3 to FB | SY8120B1 p8 recommends 22 pF across the upper feedback resistor for load transients `[DATASHEET]`. `DIVIDER_MATH` now reports "feed-forward C20" instead of a note |

## PG made observable (fault 3 lead)

| Ref | V3.2 | Why |
|---|---|---|
| R16 (new) | 10 kΩ 0402, C25744, 3V3 to PD_PG | Pull-up for the CH224K open-drain PG. It shares a reel with other pull-ups, which is fine: it is not a feedback resistor |
| R17 + LED2 (new) | 1 kΩ 0402 C11702 + red LED 0603 KT-0603R C2286 (the reel LED1 already uses), 3V3 → R17 → LED2 → PD_PG | Lit while the CH224K holds PG low, i.e. while the source reports the requested contract. About 1.4 mA |
| U1 pin 23 (IO21) | was No-Connect, now PD_PG | Firmware can read PD status. IO21 is not an ESP32-S3 strapping pin |

The CH224 datasheet §7.2 lists PG as a "high-voltage open-drain output" rated −0.5 to 13.5 V, with no clamp to VDD. Pulling it to the board 3V3 is therefore safe while VBUS (and so CH224K VDD) is absent `[DATASHEET]`. The PG sink current is not specified, so 1.4 mA is `[OPEN]`, but it is well inside what an open-drain indicator output normally carries. `PD_CONFIG` now reports "PG: observed by LED2.2, R16.2, U1.23".

## Servo buck enable UVLO (new)

| Ref | V3.2 | Why |
|---|---|---|
| R18 (new) | 200 kΩ 0402, C25764 (Basic), VSYS to U2 EN | TPS54531 UVLO divider, SLVSBI5B §7.3.4 Eq 1-2 |
| R19 (new) | 47 kΩ 0402, C25792 (Basic), EN to GND | as above |

U2 EN floated in V3.1, so the servo buck started at its internal 3.5 V UVLO from any input, including a 5 V USB source before PD negotiated 12 V. It then ran in dropout and loaded VBUS.

With V3.2's divider, start is 6.37 V (5.75–7.01 V worst case) and stop is 5.77 V (5.15–6.40 V). Hysteresis is at least 0.594 V, and EN reaches ≤ 2.59 V at 12.6 V and ≤ 4.02 V at 20 V (EN abs max 6 V). The inputs are VEN 1.25 V typ / 1.35 V max, 1 µA / 3 µA from §6.5, and an assumed VEN min of 1.15 V (the datasheet gives none). The check is the new harness `UVLO_DIVIDER`: V3.1 fails it (EN floating), V3.2 passes.

The Phase 2 plan's 133k/33k pair was not adopted. It gives only 0.40 V of hysteresis, below TI's recommended 500 mV (§7.3.4), and C25753 is an Extended part. Both 200k and 47k are JLCPCB Basic parts: the JLCPCB component API shows 2.47 M and 5.81 M in stock on 2026-09-24. The EasyEDA library dialog shows "JLCPCB stock 0" for both, and that figure is wrong.

## Test points (brief Phase 2.6)

TP1–TP9 are bare 1.27 × 1.27 mm SMD pads (footprint `TESTPOINT-SMD_L1.6-W1.6`; the pad was cut from 2.0 mm in the physical-fit fixes below), marked *Add into BOM: No*, so JLCPCB places nothing on them:

| TP | Net | Side | Silk label |
|---|---|---|---|
| TP1 | 3V3 | bottom | `3V3` |
| TP2 | 5V_SERVO | top | `5VS` |
| TP3 | VSYS | bottom | `VSYS` |
| TP4 | VBAT_RAW | bottom | `VBAT` |
| TP5 | FB_3V3 (U3 FB; this net was auto-named C20_2 and now carries a label) | top | `FB` |
| TP6 | VSENSE (U2 FB) | top | none (no room, see Silkscreen) |
| TP7 | PD_PG | bottom | `PG` |
| TP8, TP9 | GND | bottom | `GND` |

The sides are final: TP1, TP7, TP8 and TP9 moved to the bottom in the silkscreen rework below.

`TEST_POINTS` went from 8/8 missing to 0 missing.

Evidence for every schematic step above: after each change the netlist was diffed against the previous export as pin partitions. Each diff contained only the intended additions (`scratchpad/schdiff.py`; results recorded in `hardware/pcb/verify/reports/v3.2-schematic-diffs.md`).

## Layout (Phase 3)

**Why a full re-route.** The V3.1 copper fails the V3.2 rules across the whole board, not only near the faults (harness on V3.1):
- all 122 vias are below the 0.6/0.3 mm via budget (0.3/0.2 mm and 0.55/0.375 mm vias);
- copper-to-copper clearance goes down to 0.063 mm on top and 0.090 mm on bottom;
- copper-to-edge clearance is 0.152 mm;
- there are 3 ground vias in total;
- the U2 and U3 loops run 15–39 mm with up to 4 vias.

So every track and via was removed and the board re-laid. The work is scripted and reproducible:
- `hardware/pcb/tools/` holds the tools;
- `work/plan/plan_v9.py` is the placement;
- `work/plan/stage2_hand.py` is the hand copper.

Each step was applied in Pro through Run Script (`eda.*` API), then exported and checked against the plan. The plan check covers part positions, every segment and via, and clearance, with 0 deviations.

### Placement

| Block | V3.2 placement | Basis |
|---|---|---|
| U2 servo buck (TPS54531) | Input cap C13 sits beside VIN (pin 2). Its GND pad is wired on top to the D1 anode (D1 directly above the IC), and a 1.27 mm top GND strip runs from the anode to the PowerPAD. PH runs to D1 and L1, with the C2 BOOT cap on PH. The comp/SS/UVLO/VSENSE network is at pins 3–6 | TPS54531 §8.4 / Fig 8-16: Cin closest to VIN and the D1 anode; PH short to D1 and L1; topside ground between anode and IC |
| U3 3V3 buck (SY8120B1) | C18 on IN, C12 bulk, U4 (L) within 2.3 mm of LX, BS cap C7 under the pins. R7/R6/C20/TP5 form the FB node within 3 mm | SY8120B1 p8: Cin close to IN/GND, short LX, FB divider at the IC away from LX |
| Power path (U7 LTC4416, Q_USB, Q_BAT) | FETs swapped (Q_USB east, nearer USB-C) and raised 1 mm to open a strip between their source pins and D1 | needed to bring VBUS and VBAT_RAW to the FET pins without crossing |
| PD front end (U8 CH224K) | CFG/VDD/PG parts on the north side of U8, PG LED beside the USB-C | short CFG1 node (R11) |
| Test points | TP2, TP5, TP6 top, near their nodes. TP1/TP8 (3V3/GND pair) under the board label, TP3/TP4 by the power path, TP7/TP9 behind CN1: all six on the bottom (no assembly). TP1/TP7/TP8/TP9 started on the top and moved in the silkscreen rework | brief Phase 2.6 |

### Hand-placed copper

All regulator loops, feedback nodes, power trunks and ground straps are placed by hand:
- **Rule compliance:** checked against 6 mil clearance, 0.3 mm edge and 0.6/0.3 mm vias before being pushed to Pro.
- **BOOT trace (U2):** C2 to pin 1 runs on the bottom layer, so the top ground from C13 to the D1 anode to the PowerPAD is unbroken (TPS54531 §8.4).
- **PowerPAD:** 4 thermal vias, plus vias at every regulator and IC ground pin.
- **Power trunks:**
  - VSYS: 30–40 mil;
  - VBUS: 24–40 mil, one bottom-layer hop;
  - VBAT_RAW: 40 mil, H3 to Q_BAT on the bottom;
  - battery + ($2N44): 50–60 mil on the bottom, CN1 to H4, no vias;
  - 5V servo trunk: 50–60 mil, with an 80 mil rail along S0–S7 (V3.1: 0.5 mm).

### Routing

The remaining signal nets were routed by EasyEDA Pro's autorouter (Route → Auto Routing, GND ignored, existing copper kept). Pro's router cannot take the keepouts this board needs, so every net it laid through a protected zone was ripped up and re-routed by `tools/router.py`. That router is negotiated congestion on a 2.5 mil grid, keepouts enforced, checked exactly. The zones are in `tools/zones.py`:
- the bottom layer under the U2 switch node (D1, PH and L1.1);
- the U2 PowerPAD via field;
- the U3 LX node and input-cap return;
- both layers under the ESP32 antenna.

### Ground system (fault 2, board-wide)

Both layers carry a GND pour; the bottom one is the reference plane. Ground was proven with the harness on the Gerbers, and cross-checked on the 50 px/mm raster with `tools/gnd_raster.py`. The raster check matters: a pour fragment that touches the rest only through a sub-0.02 mm neck counts as connected in the vector Gerber, but no fab etches that. The fixes, in order:

1. **Islands found on the first Gerber export.** The first export split ground into 11 groups:
   - the right third of the board (U3, U7, USB-C, CN1);
   - the JST1/U8 block;
   - the U2 feedback ground (R12.1, C19.2), which is fault 2 itself;
   - C1's ground pin, C5, R19.1, C14NB.1;
   - three ESP32 exposed-pad squares.

   The joins were placed by tools that work on the Gerber copper, with a person checking the result:
   - `tools/gnd_bridge.py` puts a via where an island on one layer overlaps the main ground on the other.
   - `tools/gnd_link.py` is a two-layer shortest path through free copper space, at 5 mil clearance, the drill gap and the edge rule, with no via on or within 4 mil of an SMD pad. Its `--raster` mode uses the fab-resolution groups.
   - C1's ground pin gets a direct 16 mil bottom track to U6.2.
   - C5 (EN reset capacitor) moved beside the reset button, between S7.1 (GND) and RST.1 (EN).
   - EN and USB_D+ were re-routed around the new copper; IO3 was re-routed by hand under the 5 V trunk.
2. **Fault 2 re-checked on the raster.** After step 1, GND_SINGLE passed on the vector Gerber. The raster check still showed R12/C19/C3/R14/R19 hanging on a pour neck under 0.02 mm, because PD_PG ran on top between the U2 PowerPAD and that network.
   - Fix: a new top-layer keepout, `U2 control-network ground, top` in `tools/zones.py`, with PD_PG re-routed around it.
   - The U2 ground pour now flows straight into the divider and compensation ground, as TPS54531 §8.4 asks.
3. **Left half rejoined.** The new PD_PG path cut the left half of the ground (servo headers, RST, C1, C5, BOOT) off from the right, again except for a degenerate neck. `gnd_link.py --raster` placed one bridge via at (5224, −3077) mil.

**Result at the time:** 1 ground group on both the vector Gerber (GND_SINGLE) and the raster (`verify/reports/distro-v3.2-gnd-raster.txt`, all 54 GND pads). A stricter check in October (necks under 0.1 mm open) showed that two parts of this ground still hung on thin necks; see *Ground current capacity* below. Plots: `images/v3.1-ground.png` shows V3.1's island (C19.2, C_MUX1.1, R12.1, D1.2); `images/v3.2-ground.png` shows V3.2 in one piece.

### Vias in pads

The routers had left vias inside SMD pads, which wick solder at reflow.
- `tools/via_nudge.py` moved 13 of them to the nearest legal spot outside the pad, with a stub on each layer.
- The PD_PG re-route removed the one at U8.10.
- A stitching via that had landed on C13's pad was deleted.
- The router now bans vias within 4 mil of SMD pads (`router.py`, `VIA_PAD_EXEMPT`).
- Left by design: thermal vias in the U2, U8 and ESP32 exposed pads, and one on test pad TP3.

**Still in a pad after Phase 3** (all eight were moved out in the PCBWay DFM pass, below):

| Pad | Size (mil) | Overlap |
|---|---|---|
| U1.2 | 35×59 | 13 % |
| U1.5 | 35×59 | 19 % |
| U1.7 | 35×59 | 19 % |
| U1.13 | 35×59 | 16 % |
| R13.2 | 21×22 | 36 % |
| R1.2 | 21×22 | 42 % |
| R15.1 | 22×21 | 83 % |
| C3.1 | 56×53 | 2 % |

See `FABRICATION.md` and `UNVERIFIED.md`.

### EasyEDA Pro: tracks must be created after their vias

Pro's DRC counts a track and a via as connected only if the via existed when the track was created. The first push created the tracks first, and Pro reported 175 tracks as disconnected although every end sat on its via. Re-creating the tracks after the vias cleared all of them. `tools/gen_stage2.py` and `tools/gen_delta.py` now emit vias first.

### Design rules in the V3.2 project

- **Safe spacing (Default, 3V3, PWR):** copper-to-copper 0.102/0.152 → 0.127 mm, the harness budget. Board outline 0.3 mm. Copper zone (pour) 0.254 mm at first; since 2026-10-15 it is 0.152 mm to tracks, vias and fills and 0.254 mm to pads, with pour optimisation at 0.1 mm minimum width (see *Ground current capacity*).
- **Vias:** 0.6/0.3 mm by default, 0.5/0.3 mm minimum.
- **Track width minimums:**
  - 3V3 and PWR classes: 0.375 / 0.5 → 0.25 mm. Every narrower track on those nets is a sense or pin-entry connection (the 5V_SERVO Kelvin line to R2, VSENSE, U7's sense pins, the CH224 VBUS pin) or the 10 mil 3V3 distribution (about 1.9 mΩ/mm, roughly 50 mV at a 0.5 A ESP32 transmit peak over the longest run). Load currents flow on 30–80 mil copper.
  - Default: 0.2 → 0.15 mm, for PD_PG. It is routed at 6 mil around the U2 keepout; PD_PG is a slow open-drain status line, and 0.152 mm is above JLCPCB's 0.127 mm floor.

## Silkscreen (rework after layout)

**What was wrong.** The silkscreen carried over from V3.1 did not survive the move to Pro and the new layout:
- The Standard-to-Pro import kept every string's font size, but Pro's default font draws capitals at about 0.53 × the size, against 0.95 × in Standard. Every label shrank to about 56 % of its V3.1 height: the header pin names were 0.6 mm tall. Pro's default font is also too wide for 4-character names at the 2.54 mm pin pitch.
- V3.1's kaomoji image `( ᵔ ω ᵔ )` and its bracket line sat over U3 and its pads in the V3.2 placement.
- The new parts' designators (TP1–TP9, C20, R16–R19, LED2) overlapped each other and their pads.
- Every back-side string read backwards from the back.
- The strip above the 10-pin header now holds 8 vias and TP2, so the old header labels sat on vias and a pad.
- Found while doing this: **TP7 and TP9 sat under CN1's housing** (inside the XH connector's outline), so they could not be probed once CN1 is fitted. This was a Phase 3 placement error.

**New silkscreen** (`images/v3.2-silk-top.png`, `images/v3.2-silk-bottom.png`; the back image is drawn as seen from the back):
- All text is one face: Bahnschrift Bold, semi-condensed (a DIN design), as filled outlines.
  - Strokes are at least 0.165 mm (JLCPCB minimum 0.153 mm).
  - Capitals are 0.76–1.12 mm tall.
  - Thin-stroke and narrow-gap checks are run per label.
- **Front:**
  - board label at the top right: `SESAME` / `DISTRO` / `ᕙ(•‿•)ᕗ` / `V3.2`. The V3.2 kaomoji is the flexing one, for the revision that fixes the power rails (V2 was `(,,>ᴗ<,,)`, V3.1 `( ᵔ ω ᵔ )`);
  - `S0`–`S7` under the servo headers and `GND` / `5V` / `DTA` along the left edge, as on V3.1;
  - `BOOT`, `RST`, `– BAT +` (minus at the ground pin, checked by POLARITY);
  - test points `5VS` (TP2) and `FB` (TP5).
- **Back:**
  - the 10-pin header names (`3V3 GND 5VS IO1 IO2 IO3 IO14 IO47 IO48 IO45`) and the JST names (`SDA SCL 3V3 GND`). The front strip above the header has no room;
  - `POWER SW` by H3/H4;
  - test points `3V3`, `GND`, `VSYS`, `VBAT`, `PG`, `GND`;
  - `SESAME DISTRO V3.2` / `doriantodd.com`.
- All 26 designators are hidden. V3.1 had already hidden most of them. Footprint outlines were trimmed afterwards (see *Physical fit and footprint silk*).
- TP6 (VSENSE) has no label. R12, R1, L1's body and JST1's housing surround it; `BRINGUP.md` says where it is.

**Copper changes made for the silkscreen** (listed in `tools/silk_v32.py` and in the plan, `work/plan/hand_final.json`):

| Change | Why |
|---|---|
| TP1 (3V3) and TP8 (GND) to the bottom, under the label | frees the only front area big enough for the board label. TP1 gets a 3V3 via; the two top 3V3 stubs that met on its pad are joined by a 15 mil track |
| TP7 (PD_PG) and TP9 (GND) to the bottom, behind CN1 | they were under CN1's housing. TP7 gets a PD_PG via fed from the PD_PG trace; the three PD_PG traces that met on its top pad are joined. TP9's top stub to CN1.1 is removed. TP7 is 0.85 mm from CN1.2 (battery +): a probe slip there would put the battery on an ESP32 pin |
| GND stitch via (6300, -3086) → (6300, -3160); via between CN1's pins moved 22 mil left | they were inside the label / the `– BAT +` legend |
| new GND via at (6312, -3080), in the gap above `V3.2` | the first attempt cut the top-right ground (LED1.1, USB-C shell, CN1.1) off main ground. The harness found it (GND_SINGLE 2 groups, raster 2 groups). This via joins it again |

**How it went into Pro.** Each label set is an image primitive (`eda.pcb_PrimitiveImage.create`): 4 on the top silk and 6 on the bottom.
- Pro mirrors a bottom-layer image about its anchor. `silk_v32.py` compensates for that.
- Every image was read back after creation, and its first stored point was compared with the generated one.
- On the Gerber, 100 % of the generated label area is present in GTO/GBO.

**Checks on the final export:**
- harness 13 pass / 2 fail, the same two items as before (GND_STITCH now 71 vias, still 6.2 mm);
- raster ground 1 group;
- `tools/silk_check.py` (`verify/reports/distro-v3.2-silk.txt`): no label on any solder-mask opening. Footprint silk on openings went from 114 spots to 63; those are inherited outlines, which the fab clips;
- plan vs Pro: 183/183 vias, no moves off plan, 0 clearance issues;
- Pro DRC: see below.

**Harness change:** POLARITY's `board_text` marker (`– BAT +` at CN1) used to read a Pro text record. The legend is now artwork, so it also accepts `silk_labels.json`, the label manifest written by `silk_v32.py`, but only if the Gerber silk of that side has ink at the label's first glyph. V3.1 is unaffected (it still has the text record).

**Tools:**
- `tools/silk_label.py`: glyph outlines and the label block;
- `tools/silk_v32.py`: placement, checks and the Pro scripts;
- `tools/silk_check.py`: silk vs mask openings, holes and edge;
- `tools/silk_view.py`: Gerber silk render;
- `tools/silk_free.py`: free-area and body map;
- `tools/gnd_bridge.py --avoid`: bridge vias kept off the labels.

## Physical fit and footprint silk (after the silkscreen rework)

**What was wrong.** A review of the 2D view showed footprint outlines (C6, R14 and C3 by C1) running over other parts' copper. A new check, `tools/assembly_check.py`, compares every part's body with the bodies and pads of the other parts on the same side.
- The body is the footprint's Component Shape layer. Where that layer is misplaced in the footprint, the silk box or the pin-row box is used instead.

On the export after the silkscreen rework it found:
- **5 body clashes**, i.e. parts that could not be placed as drawn: TP6, C11, TP2 and C8 under JST1's housing, and C5 under S7;
- **10 bodies over another part's pad**, including U4 over a U7 pin, S7 over C5, JST1 over R1/R13, C6 over R14 and TP4 over the H3 pad;
- **32 part pairs** with one footprint's silk on another part's pad, and **31** with it over another part's body.

**Fixes.** The plans are `work/fit/fit_plan.json` and `work/fit/fix2_plan.json`. They were applied with `tools/fit_fix.py`, which re-checks clearance and fit offline before it emits the Pro script.

| Change | Detail |
|---|---|
| Test pads 2.0 → 1.27 mm square | TP1–TP9 pads were 2.0 mm (the footprint name says 1.6). Shrinking them cleared JST1, L1, C1 and H3. Three traces had ended inside the old pad edge, so each got a short stub to the new pad: VBAT_RAW (TP4), VSENSE (TP6) and FB_3V3 (TP5) |
| C11 (100 nF, 3V3) moved 13.9 mm | It sat under JST1's housing, and there was no free spot near JST1's 3V3 pin. It still decouples the 3V3 rail, but no longer at the connector (see `UNVERIFIED.md`) |
| C5 (EN, 100 nF) moved 0.65 mm | off S7's body |
| R14 turned vertical, between C3 and C6 | It touched C6 and C3. The new position cut the pour path that tied the C19.2/R12.1 ground to the rest. R14 was then lowered 0.36 mm, and a 6 mil GND track now runs from R14.2, between the C6 pads, to C19.2 |
| TP2, TP6, R1, R13 and C8 moved 0.15–0.2 mm | off JST1's housing. The 3V3 bottom track by R1 was re-routed, and two vias moved with their parts |
| U4 (the 3V3 inductor) moved 0.3 mm east | off U7's pin |

**Footprint silk.** Footprints live in the project library, and the edits went there through Pro's footprint editor ("Apply the whole project"). The personal library was not touched.
- No footprint silk at all now on parts whose outline ran over their neighbours: C3, C4, C5, C6, C14NB, C17, C19, R1, R2, R3, R5, R8, R9, R11, R13, R15, L1, U4 and U6.
- The test-pad footprint lost its outline.
- On D1, JST1, Q_BAT/Q_USB, S0–S7, U2, U3 and U8, the silk lines that crossed other parts were removed.

**What went wrong on the way.** The first attempt rewrote the footprints through the API and added the clipped silk lines as new records. Pro dropped the added records. In five footprints it also dropped the last pad:
- D1.1 (PH);
- Q_BAT/Q_USB pin 9 (VSYS);
- S0–S7 pin 1 (GND);
- U2.9 (PowerPAD, GND);
- U8.11 (GND).

The loss was caught on the next export. Each pad was re-created in the footprint editor with its original size, shape, layer and mask/paste settings, taken from the earlier export (`work/fit/lost_pads.json`). Pro re-attached the nets by pad number, and the harness confirms every pin again (PIN_PAD_PARITY, NET_INTEGRITY).

The clipped silk meant to replace the removed lines was lost: JST1's housing outline, U2's outline, one line of the Q footprint, part of the S0–S7 outline and U8's pin-1 circle. D1's cathode band was redrawn by hand. The polarity marks the harness checks (D1, LED1, C1, CN1) are present, and POLARITY passes.

**Result:**
- `assembly_check.py` (`verify/reports/distro-v3.2-assembly.txt`): 0 body clashes, 0 bodies on pads, 0 footprint silk on another part's pad or body.
  - The tightest gaps left are JST1 to the R1/R13 pads (0.075 mm), JST1 to C8 (0.091 mm) and L1 to R1/R13 (0.099 mm).
  - 18 pairs are under the 0.2 mm JLCPCB asks for.
- `silk_check.py`: footprint silk on solder-mask openings went from 63 spots to 0.
- Harness: 13 pass / 2 fail, the same two as before.

**Harness change:** when a PAD_NET record names a pad id that no longer exists, `easyeda_pro.py` now falls back to the pad number. Pro does the same after a pad is re-created with a new id.

## Power-path FETs were reversed (found before ordering)

**What was wrong.** The EasyEDA symbol for the CSD25402Q3A (Q_USB, Q_BAT) named pins 1–3 `D` and pins 5–8 plus the exposed pad `S`. TI's pinout is the opposite: pins 1–3 are the source, pin 4 the gate, and pins 5–8 plus the exposed pad the drain. The datasheet's top view labels pin 1 `S` `[DATASHEET]`. The footprint confirms it: pad 9 (the exposed pad) sits on the pin 5–8 side, as on the real package `[FILES]`.

The schematic followed the symbol, so the input (VBUS or VBAT_RAW) went to each FET's source and VSYS to its drain. An LTC4416 ideal diode needs the opposite: drain on the input and source on VS. A P-FET's body diode conducts drain → source, so it must point input → output. With the board as it was:
- Battery connected, USB unplugged: Q_USB's body diode puts about VBAT − 0.7 V (≈ 6.7 V) on the USB-C VBUS pin. That reaches a laptop's 5 V port if one is plugged in. A PD charger also refuses to start when VBUS is not at vSafe0V before attach. This is a likely cause of fault 3 (no 12 V contract on V3.1).
- 12 V PD and battery connected: Q_BAT's body diode pushes about 11 V into the 2S pack (8.4 V max), with no charge limit.

V3.1 has the same wiring; the new harness check below fails on it. Earlier this was listed in `UNVERIFIED.md` as a bench question. It should have been a blocker.

**Fix:**
- **Symbol:** pin names corrected (1–3 `S`, 4 `G`, 5–9 `D`) in the project library.
- **Schematic:** VBUS and VBAT_RAW now go to pins 5–9 and VSYS to pins 1–3. `verify/schdiff.py` shows exactly 16 pin moves between those three nets and nothing else.
- **PCB:** pad nets were imported from the schematic. The copper around both FETs was re-done; the parts stay in place, so both gate pins still face U7.
  - VBAT_RAW: H3 → a 24 mil top track along the board edge → Q_BAT drain, with no vias.
  - VBUS: down the right side of Q_USB on the bottom layer at 24 mil, with two vias at each end.
  - VSYS: a 24 mil bus joins both FETs' source pins, then a 30 mil link to the left-hand VSYS trunk (U2, the servo regulator). The right-hand loads (U3, C12, C18) are fed through U7.8 at 10–12 mil; they draw under 0.5 A.
  - GATE_BAT drops to the bottom layer at Q_BAT and comes back up next to U7.10.
  - IO48 was re-routed at 6 mil under the FETs on the bottom.
  - TP4 (VBAT) moved 2.5 mm to the board's top edge, between TP3 and H3, to make room for the VBUS vias. Its `VBAT` label moved with it, and four bottom label images were regenerated.

Tools: `tools/fet_route.py` with the plans in `work/fet/` (`cfg_A7.json` is the one applied). The hand copper is fixed there, and `tools/router.py` routes the rest. Before the Pro script is emitted, the exact copper check runs against the previous export.

**Checks on the new export:**
- harness 14 pass / 2 fail, the same two as before, plus the new FET_ORIENTATION, which passes;
- raster ground 1 group;
- no new clearance issues at 6 mil against the previous export;
- `assembly_check.py`: 0 clashes;
- `silk_check.py`: no label on a mask opening;
- Pro DRC 5 items, all known.

**Harness change: `FET_ORIENTATION` (new).** For each power-path FET listed in `data/sesame_distro.json` (`power_path`), the drain pins must be on the controller's input for that FET, the source pins on VS and the gate on its gate pin. The footprint's exposed pad must sit on the drain side. V3.1: FAIL (both FETs reversed). V3.2: PASS. `selftest.py` still passes.

## Harness change: thermal-relief spokes in saved pours

`verify/sesame_verify/easyeda_pro.py` skipped the stroked (unfilled) entries of a saved POURED record. Those entries are the thermal-relief spokes that tie pads to the pour, so every spoke-connected pad looked isolated in the source model (GERBER_VS_SOURCE, `[FILES]` side). They are now read as copper, buffered by their stroke width.
- On V3.2, GERBER_VS_SOURCE then finds 0 differing pad groups and identical part counts per layer.
- `selftest.py` still passes.
- The V3.1 summary is unchanged.

## PCBWay assembly DFM pass (2026-10-08 to 10-14)

Dorian's requirement: the board is assembled by machine at PCBWay, so PCBWay's assembly spacing is a hard rule, with no first build to find problems.
- Parts at least 0.254 mm (10 mil) apart, body plus own pads ([PCBWay assembly design tips](https://www.pcbway.com/blog/PCB_Assembly/PCB_Design_Tips_for_Assembly_d4f75a4b.html)).
- Pads of different parts at least 0.2 mm (8 mil) apart.
- Legends at least 0.8 mm tall and 0.15 mm wide ([PCBWay capabilities](https://www.pcbway.com/capabilities.html)).

`tools/spacing_check.py` found 22 failures on the board as of bdf4da4. The fixes are small part moves with the copper they drag, re-routes where a move left no room, and vias moved out of pads. JST1 moved 0.3 mm, which Dorian approved. The full record, plan by plan, is `work/dfm/README.md`. The final plan is `work/dfm/plan_r3h.json`, applied in Pro with `work/dfm/out_r3h.js`.

Results:
- `spacing_check.py`: 0 failures.
- Vias in pads: the eight left by the layout (U1.2, U1.5, U1.7, U1.13, R13.2, R1.2, R15.1, C3.1) are gone. No via is in or within 3 mil of an SMD pad, except on the bare test pads TP1 and TP7, which get no paste.
- Copper: 0 new issues at 6 mil against the previous export.

A checker bug was found and fixed on the way. `board.new_issues` now compares clearances by distance, not by name, because a name-only comparison hid a PD_PG-on-D1.1 short in round 1.

## U8: CH224K → CH224A (Dorian's decision, 2026-10-14)

WCH lists the CH224A as the successor to the CH224K. Datasheet V2.1 §7.2.1 gives the migration for a single-resistor CH224K design: R1 (VBUS → VDD) and R2 (VBUS → VBUS pin) become 0 Ω, and Rset takes its CH224A value `[DATASHEET]`. In V3.2:
- **Schematic:** U8 is the CH224A, LCSC C42459160. R4 (1 kΩ, the old VDD series resistor) and R8 (10 kΩ, VBUS sense) are removed, and VBUS goes straight to U8 pin 1 (VHV) and pin 8 (VBUS), as Table 4-1 asks. C10 (1 µF 25 V) stays on pin 1 as the VHV decoupling. CFG2 and CFG3 float, which is allowed in single-resistor mode (§5.2.1). `verify/schdiff.py` shows only these changes.
- **R11 stays 24 kΩ:** Table 5-1 maps 24 kΩ to 12 V on the CH224A, the same as on the CH224K. CFG1's absolute maximum drops from 8 V to 3.8 V (§8.1.1); CFG1 only sees R11 to ground.
- **Copper** (`work/ch224a/plan_ch.json`, `plan_drc.json`): the R4/R8 pads and their tracks are gone, and VBUS is routed to pins 1 and 8. Pro's DRC items after the change were fixed: PWR-class tracks widened to 10 mil, the C13.2 joint moved to the pad centre, and one orphan via removed.
- **Harness config** (`verify/data/sesame_distro.json`): PD_CONFIG now expects VBUS directly on pins 1 and 8 (0 Ω series), and its CFG1 table is datasheet V2.1 Table 5-1. The CH224K's VDD shunt-regulator entries are removed. `checks.py` handles the 0 Ω case. PD_CONFIG passes.
- **BOM:** 74 parts, down from 76. R4 and R8 are gone and U8 is a CH224A; the PCBWay BOM locks U8 with no substitution.

## Silkscreen to PCBWay's legend minimum (2026-10-14)

The legend generator (`tools/silk_v32.py`, scripts in `work/silk/v33/`) now uses 0.84 mm capitals (`MIN_CAP` 33 mil) and strokes thickened to 6.5 mil (0.165 mm), above PCBWay's 0.8 mm and 0.15 mm. The board label is 1.02 mm. Also in this pass:
- U8 has a pin-1 dot again.
- JST1's housing outline is redrawn; 83 % of it is kept clear of pads.

`silk_check.py`: no legend or footprint silk on a mask opening. POLARITY reads the new manifest (`silk_labels.json`).

## Ground current capacity (found and fixed 2026-10-15)

**How it was found.** The CH224A export showed a new ground island at R19.1, the servo-buck enable divider. While fixing it, the ground was re-checked with a stricter rule: every copper neck narrower than 0.1 mm counts as open, since PCBWay's 2-layer minimum feature is 0.1 mm (`tools/gnd_necks.py`). The earlier raster check only treated necks under 0.02 mm as open.

**What was wrong:**
- **R19 island (introduced by the DFM pass).** `plan_r3h` removed a ground-link via that sat on C3.1's pad but added no replacement. A later Pro DRC fix then removed the far end of that link as an orphaned via. R19.1's ground was left on a floating pocket.
- **Weak ground joints, present in every V3.2 export since the first layout (ba59357).** Two parts of the ground reached the main ground only through copper necks under 0.1 mm:
  - The power-entry ground: USB-C, CN1 (battery −), U7, U3, C12, C18, C_MUX1, C_MUX3, LED1, R7, TP8 and TP9.
  - C1 (the 820 µF servo bulk capacitor) and U6.2 (the expansion header's ground).

  V3.1 did not have this. The cause is the V3.2 routing: IO48 ran along the boundary on the bottom, the USB pair encircles C1's pocket, and the pour clearance was 0.254 mm while the gaps between tracks were 15–25 mil.
- **Computed impact.** A resistive-sheet solve of the real Gerber copper put the battery − → U2 PowerPAD path at 26.5 mΩ, with about 48 A/mm through a 0.1 mm neck between R9 and the VBUS track at 4 A. The solve is `tools/gnd_resistance.py`: 0.05 mm pixels, 0.49 mΩ/sq for 1 oz, via barrels modelled. Before this fix, a board could have lost the servo return path or the bulk capacitor's ground at that neck.

**Fixes** (all copper changes checked offline against the previous export first, then applied in Pro):
- **Pour rules:** clearance to tracks, vias and fills 0.254 → 0.152 mm; pads stay at 0.254 mm, because 0.152 mm made 0.07 mm copper fingers between the ESP32 pads. Pro's pour **optimisation** is on at 0.1 mm minimum width, so no pour copper narrower than 0.1 mm is made.
- **IO48** hops to the top layer for 155 mil at y −3150 mil (two vias). That opens the bottom pour between the power-entry ground and the main ground over about 3 mm. IO48's dead top stub and via were removed, and its overlap-only joints were made exact.
- **R19:** the IO2 via moved 8 mil to open a corridor, and an 8 mil bottom ground track runs from R19's via to the main-ground via at (5250, −3515).
- **C1 / U6.2:** a 6 mil ground track on each layer from U6.2, under U6.1, to a new ground via at (5232, −3924). The pocket is walled in on both layers by the USB pair and the 5V_SERVO trunk. The router was asked to re-route the USB pair around it, locally and over the whole board, and found no path.
- **USB-C:** a stitching via left in an isolated pocket between the CC lines was removed. A new stitching via at (5460, −2845) brings GND_STITCH to 5.7 mm.
- **VBUS:** the second VBUS via under the bottom 40 mil trunk was 0.017 mm short of the top track, so only one of the "two vias" carried current on top. A 30 mil top link was added.
- **Clean-ups:** an 85 mil dead-end VSYS stub at U7 was trimmed, and U7.3 and U7.4 are now joined at their pad centres.

**Result on the final Gerber:**
- 1 ground group with every neck under 0.1 mm open (54/54 ground pads).
- 0 ground copper features narrower than 0.1 mm.
- All 71 ground vias join the main ground.
- Pro DRC: 3 items, all C1 footprint artwork (see below).
- Resistance and self-heating of the ground copper, each path solved on its own with 4 A through it:

| Ground path | V3.1 | V3.2 before this fix (`d5`) | V3.2 release (`d9`) |
|---|---|---|---|
| Battery − (CN1.1) → U2 PowerPAD (U2.9) | 38.6 mΩ, +110 K | 26.5 mΩ; open when necks under 0.1 mm are open | **12.1 mΩ, +22 K** |
| USB-C ground (USBC1.1) → U2.9 | 36.1 mΩ, +109 K | 18.4 mΩ; open when necks under 0.1 mm are open | **5.1 mΩ, +8 K** |
| Servo S0 ground → U2.9 | 19.5 mΩ, +71 K | 11.5 mΩ, +34 K | **7.8 mΩ, +11 K** |
| C1 − (C1.2) → U2.9 | 21.9 mΩ, +103 K | 50.4 mΩ, +217 K | **18.8 mΩ, +41 K** |
| Header ground (U6.2) → U2.9 | 27.2 mΩ, +73 K | 48.6 mΩ, +209 K | **15.8 mΩ, +29 K** |
| C1 − → servo S0 ground | 36.5 mΩ, +117 K | 39.2 mΩ, +214 K | **10.8 mΩ, +37 K** |

  - **Resistance:** Gerber copper at 0.05 mm pixels, 0.49 mΩ/sq (1 oz), via barrels modelled (`tools/gnd_resistance.py`). Runs on a shifted grid agree within 1 %.
  - **Heating:** the peak temperature rise of the ground copper from its own I²R (`--thermal 10`, 0.1 mm pixels; 0.07 mm agrees within 2 %). The model has the copper, the FR4 as a sheet under the whole outline, and still air at 10 W/m²K on each face. It leaves out the other nets' copper, the parts and the wires, which would all carry heat away, and every other heat source. It errs on the hot side: for a 2 mm, 1 oz trace at 4 A it gives 21 K where the IPC-2221 formula gives 10 K (`tools/gnd_thermal_check.py`, which also checks it against closed forms).
  - **4 A is a ceiling, not an operating point.** Heating goes with the square of the current. At the 3 A servo budget the battery draws about 2.8 A at 7.4 V and 3.5 A at 6.0 V (5.76 V × 3 A plus 3V3 at 0.5 A, 90 % efficient). That puts the battery path at +11 K and +17 K, and the servo return at 3 A at +6 K. C1 carries only ripple current: about +3 K at 1 A RMS. U6.2 carries what a header accessory draws: the 2.3 A load of `BRINGUP.md` step 7 heats its link by about 10 K.
  - **Where the release board is warmest:** the right-hand edge between the USB-C shell holes and the board edge, where the battery and USB returns share the ground on both layers. It is a broad warm area, not a neck. The C1/U6.2 figures are for the two 6 mil links out of C1's pocket (see `UNVERIFIED.md`).
  - **Peak current density is not used as a pass/fail figure.** The pixel peaks (17 A/mm on the release board, at a corner of the clearance around the VBUS and VBAT_RAW vias by R9) sit at sharp corners, where a 2-D current density has no finite limit and the value grows as the grid gets finer. They heat only what the temperature solve shows. Before the fix, 48 A/mm ran through an actual 0.1 mm neck.

Images: `images/v3.2-ground-0.1mm-before.png` and `images/v3.2-ground-0.1mm-after.png` show the ground groups with necks under 0.1 mm open, before and after. `work/gnd/heat/` has the release board's current-density and temperature maps for the battery path.

**Tools (in `tools/`):**
- `pour_sim.py`: an offline model of Pro's pour, using the real thermal spokes from the saved pour. It reproduces the four ground groups of the pre-fix export exactly, and was used to test each fix before Pro.
- `gnd_resistance.py`: the resistance solve, and with `--thermal` the self-heating solve.
- `gnd_thermal_check.py`: checks the thermal model against closed forms and IPC-2221.
- `gnd_split_plot.py`, `gnd_split_nets.py`: plot the groups.
- `stitch_sim.py`, `sim_gnd_link.py`, `sim_join_spots.py`, `gnd_via_spot.py`: search for vias and links.
- `area_plot.py`: plot copper by net.

**Harness change:** GND_STITCH no longer counts a plated-through ground pin (the USB-C shell tabs) as unstitched; the pin joins both layers itself. `selftest.py` passes.

**Pro export detail:** with pour optimisation on, Pro saves the shrunk pour polygon in the project and draws the Gerber with a 0.1 mm stroke around it, a morphological opening. The project's cached pour is therefore about 0.05 mm smaller than the Gerber all round: XOR about 42/45 mm² on top/bottom. The Gerber is what gets built. The harness's pad partition is identical, and the minimum ground-to-other-net gap on the Gerber is 0.128 mm; pour edges are at ≥ 0.153 mm.

## Results (harness on Gerber + project + BOM)

Command: `python hardware/pcb/verify/verify.py hardware/pcb/distro-v3.2`. Full report: `verify/reports/distro-v3.2.txt`; V3.1: `verify/reports/distro-v3.1.txt`.

| Check | V3.1 | V3.2 |
|---|---|---|
| GND_SINGLE | FAIL: 2 groups (C19.2, C_MUX1.1, D1.2, R12.1 island) | **PASS**: 1 group; raster cross-check also 1 |
| NET_INTEGRITY | FAIL: GND open | **PASS** |
| PIN_PAD_PARITY | PASS | **PASS** (74 parts, BOM includes the 9 test pads) |
| DIVIDER_MATH | PASS | **PASS**: 3V3 3.318 V, 5V_SERVO 5.760 V |
| UVLO_DIVIDER | FAIL: U2 EN floating | **PASS**: start 6.37 V / stop 5.77 V |
| PASSIVE_RATINGS | FAIL: 4 over limit (C8, C9, C12, C13) | **PASS** |
| VIA_GEOMETRY | FAIL: 122/122 below budget | **PASS**: 0/187, min ring 0.150 mm |
| CLEARANCE | FAIL: 0.063 / 0.090 mm, edge 0.152 mm | **PASS**: 0.128 / 0.132 mm, edge 0.303 mm |
| LOOP_BUDGETS | FAIL: 8/10 over | **PASS**: 0/10 over |
| GND_STITCH | FAIL: 3 vias, 25.8 mm gap, 19 IC ground pins | **PASS**: 71 vias, 5.7 mm gap, 0 IC ground pins unstitched |
| FB_PART_UNIQUE | FAIL: 2 share a reel | **PASS** |
| PD_CONFIG | FAIL: 3 deviations from the CH224A reference (series resistors on pins 1 and 8, which the CH224K needed; PG unconnected) | **PASS**: CH224A, VBUS direct on pins 1/8, R11 24 kΩ → 12 V |
| FET_ORIENTATION (new) | FAIL: both power-path FETs reversed | **PASS** |
| TEST_POINTS | FAIL: 8/8 missing | **PASS** |
| POLARITY | PASS | **PASS** (`– BAT +` from the label manifest, confirmed on the Gerber silk) |
| GERBER_VS_SOURCE | FAIL: 3 groups differ | **PASS**: 0 groups differ; raster and vector agree |
| **Total** | 3 pass / 13 fail | **16 pass / 0 fail** |

The V3.1 column is the current harness and config run on V3.1's files. The CH224A reference makes V3.1's PD_CONFIG read 3 deviations; V3.1's CH224K circuit was correct for that part.

**Pro export vs plan, Phase 3 layout** (`verify/reports/distro-v3.2-plan-vs-pro.txt`; the plan is `work/plan/hand_final.json` + `work/plan/routes_final.json`):
- 183/183 vias and all 17 part moves match;
- 0 clearance issues at 5 mil, no non-GND net in pieces;
- the only segment differences are Pro's own splits of tracks at T-junctions.

Every later copper change (FET fix, DFM pass, CH224A, ground fix) was made as a `fit_fix.py` plan, checked offline against the previous export (clearance at 6 mil, PCBWay spacing, vias in pads, dangling ends), applied in Pro by script, and checked again on the next export.

**Pro DRC on the final board** (`pcb_Drc.check`, run through the API): 3 items, all the same known artwork. Two netless copper circles in V3.1's C1 footprint each touch only their own pad (C1.1 with the 5V_SERVO track on it, and C1.2). There are no connection errors and no clearance errors between nets; the harness finds 0 shorts on the Gerbers.

**Images:** `images/` holds:
- `pro-v3.2-board-2d.jpg`, `pro-v3.2-3d-top.jpg`, `pro-v3.2-3d-bottom.jpg`: EasyEDA Pro;
- `v3.2-top.png`, `v3.2-bottom.png`: copper renders from the project;
- `v3.2-silk-top.png`, `v3.2-silk-bottom.png`: the Gerber silkscreen over copper (bottom as seen from the back); `v3.2-silk-top-before.png`: the top silk before the rework;
- `v3.1-ground.png`, `v3.2-ground.png`: harness ground groups;
- `v3.2-ground-0.1mm-before.png`, `v3.2-ground-0.1mm-after.png`: ground groups with copper necks under 0.1 mm treated as open, before and after the ground current-capacity fix.

All copper and silk images were regenerated from the final files on 2026-10-15. The three Pro screenshots are from 2026-10-05.
