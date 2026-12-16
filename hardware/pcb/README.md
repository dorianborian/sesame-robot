# PCB Schematics & Distro Boards

Electronic schematics, PCB designs, and assembly files for the Sesame Robot Project.

> [!CAUTION]
> **USE SESAME DISTRO BOARD V3.2 FOR ALL NEW BUILDS.**
> All earlier revisions — **V3.1** (non-functional / experimental), **V3.0** (non-functional / experimental), **V2** (deprecated), and **V1** (deprecated) — are **old revisions** with serious hardware flaws and **unpredictable behavior**.
>
> **Do not order, fabricate, or purchase V3.1, V3.0, V2, or V1.** If you already own one of these older boards, all archived documentation, schematics, pinouts, and workaround notes remain below so you can still try to make it work — but expect unpredictable results and proceed with caution.

## Revision Status Overview

| Revision | Status | Recommendation | Summary |
| :--- | :--- | :--- | :--- |
| **[V3.2](#sesame-distro-board-v32-current)** | **Current** | **Use this for all new PCB builds** | Complete electrical & layout overhaul (fixed power-path FETs, proper capacitor ratings, servo buck UVLO, verified continuous ground plane, reliable 2S battery operation, 16/16 verification checks passing). |
| **[V3.1](#sesame-distro-board-v31-non-functionalexperimental-old-revision)** | **Non-Functional / Experimental** *(Old Rev)* | **DO NOT ORDER** — docs kept for existing owners only | Unpredictable. Reversed power-path FETs (back-feeds battery onto USB-C & pushes ~11V into 2S battery on 12V PD), underrated 6.3V caps on 12.6V rail, broken servo-buck feedback ground island, floating buck EN, poor ground stitching. |
| **[V3.0](#sesame-distro-board-v30-non-functionalexperimental-old-revision)** | **Non-Functional / Experimental** *(Old Rev)* | **DO NOT ORDER** — docs kept for existing owners only | Unpredictable. Has all V3.1 flaws **plus** USB data-line interference (constant disconnects / boot loops) and reversed battery connector polarity. |
| **[V2](#sesame-distro-board-v2-deprecated-old-revision)** | **Deprecated** *(Old Rev)* | **DO NOT ORDER** — docs kept for existing owners only | Unpredictable on battery power (severe buck converter brownouts); effectively restricted to tethered USB-C unless bypassing the buck converter manually. |
| **[V1](#sesame-distro-board-v1-deprecated-old-revision)** | **Deprecated** *(Old Rev)* | **DO NOT ORDER** — docs kept for existing owners only | Phased-out ESP32-DevKitC-32E stack-up design. Cannot run on tethered USB-C power, requires desoldering/flipping ESP32 headers, harder to assemble, unpredictable compared to modern options. |

> [!NOTE]
> **For Sesame Build Kits:** New Sesame Build Kits ship with a pre-flashed **Sesame Distro Board V3.2** (earlier kits may have shipped with older revisions — check the silkscreen on your board).

> [!TIP]
> **Building from Scratch?** If you're building a Sesame Robot from scratch without ordering assembled PCBs, we recommend the **Lolin S2 Mini with hand wiring** approach for the easiest DIY build. The **Sesame Distro Board V3.2** uses dense SMD components (including 0402 passives and QFN/SOIC power ICs) and should be ordered through a PCB assembly service such as PCBWay rather than hand-soldered.

---

## Sesame Distro Board V3.2 (Current)

The **Sesame Distro Board V3.2** is the current, production-ready revision of the custom Sesame controller board. It is a full electrical, component, and PCB-layout redesign of the V3 platform that resolves the critical power, grounding, and manufacturing defects found in the experimental V3.0 and V3.1 boards.

> [!TIP]
> **Easy One-Click Order on PCBWay:** You can easily buy the **Sesame Distro Board V3.2** directly from the **[PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html)** — all V3.2 fabrication and assembly files are pre-loaded, so you don't need to upload Gerbers, BOM, or CPL files manually. See [How to Order Sesame Distro Board V3.2](#how-to-order-sesame-distro-board-v32) below for details.

### Key Features & Improvements Over Earlier Revisions

- **Processor:** `ESP32-S3-WROOM-1-N16R8` (Wi-Fi, native USB-C, 16 MB Flash / 8 MB PSRAM) with onboard `BOOT` and `RST` tactile switches.
- **Fixed Power-Path Protection (`LTC4416` + `CSD25402Q3A`):** Corrected the reversed P-FET drain/source pinout present on V3.0/V3.1, preventing voltage from back-feeding between the 2S Li-ion battery and the USB-C port.
- **Battery & Switch Integration:** Onboard vertical 2-pin XH2.54 battery header (`CN1`, clearly labeled `- BAT +`) designed for the **Bambu Lab 14500 7.4V 800mAh Li-ion battery**, plus `POWER SW` solder pads (`H3`/`H4`) for the external rocker switch.
- **Servo Buck Converter with UVLO (`TPS54531DDA`, ~5.76V):** Added an enable UVLO divider (`R18`/`R19`: enables at ~6.37V, disables at ~5.77V) so the servo rail stays off on 5V USB and enables on 2S battery power, preventing dropout and USB overload. Re-routed with an unbroken top-side ground return and 80 mil servo power rail along `S0`–`S7`.
- **3.3V Logic Buck (`SY8120B1ABC`, ~3.32V):** Added a 22 pF feed-forward capacitor (`C20`) for load transient stability and dedicated feedback resistor reels (`R7`/`R12`).
- **Properly Rated Passives:** Replaced all underrated 6.3V capacitors on high-voltage rails with **22 µF 25V X5R 0805** (`C8`, `C9`, `C12`, `C13`) and **100 nF 50V X7R** / **1 µF 25V X5R** decoupling caps throughout.
- **Full Re-Route & Verified Ground Plane:** Re-routed from scratch with 71 ground stitching vias (up from 3 on V3.1), 0.6/0.3 mm vias, PCBWay DFM assembly clearances, zero vias in SMD pads, and a single continuous low-impedance ground plane. Passes **16 / 16** automated verification checks (vs. 3 / 16 on V3.1).
- **Test Points & High-Contrast Silkscreen:** Added 9 bare SMD test points (`TP1`–`TP9`) for probing `3V3`, `5VS`, `VSYS`, `VBAT`, `FB`, `VSENSE`, `PG`, and `GND`, along with readable top/bottom pinout labels (`S0`–`S7`, `GND/5V/DTA`, OLED `SDA/SCL/3V3/GND`, 10-pin expansion header `3V3 GND 5VS IO1 IO2 IO3 IO14 IO47 IO48 IO45`) and the V3.2 flexing kaomoji `ᕙ(•‿•)ᕗ`.

> For the complete engineering record, thermal/ground resistance analysis, and verification table, see [`distro-v3.2/CHANGELOG.md`](distro-v3.2/CHANGELOG.md).

### V3.2 Board Renders & Silkscreen Reference

**3D Top & Bottom Views:**

<img src="distro-v3.2/images/pro-v3.2-3d-top.jpg" alt="Sesame Distro Board V3.2 3D Top" width="49%">
<img src="distro-v3.2/images/pro-v3.2-3d-bottom.jpg" alt="Sesame Distro Board V3.2 3D Bottom" width="49%">

**2D Layout View:**

<img src="distro-v3.2/images/pro-v3.2-board-2d.jpg" alt="Sesame Distro Board V3.2 2D Layout" width="75%">

**Silkscreen Reference (Top & Bottom — bottom shown as viewed from the back):**

<img src="distro-v3.2/images/v3.2-silk-top.png" alt="Sesame Distro Board V3.2 Top Silkscreen" width="49%">
<img src="distro-v3.2/images/v3.2-silk-bottom.png" alt="Sesame Distro Board V3.2 Bottom Silkscreen" width="49%">

### V3.2 Test Points

| Test Point | Net | Board Side | Silkscreen Label |
| :--- | :--- | :--- | :--- |
| `TP1` | `3V3` | Bottom | `3V3` |
| `TP2` | `5V_SERVO` | Top | `5VS` |
| `TP3` | `VSYS` | Bottom | `VSYS` |
| `TP4` | `VBAT_RAW` | Bottom | `VBAT` |
| `TP5` | `FB_3V3` (U3 FB) | Top | `FB` |
| `TP6` | `VSENSE` (U2 FB) | Top | *(unlabeled — adjacent to R12/R2/L1)* |
| `TP7` | `PD_PG` | Bottom | `PG` *(close to CN1 battery `+` — probe carefully)* |
| `TP8`, `TP9` | `GND` | Bottom | `GND` |

### V3.2 Files Available

All files are located in the [`distro-v3.2/`](distro-v3.2/) directory:

- **EasyEDA Pro project source:** [`Sesame-Distro-Board-V3.2.epro2`](distro-v3.2/Sesame-Distro-Board-V3.2.epro2) — Complete schematic and PCB source
- **Gerber file:** [`Gerber_Sesame-Distro-Board-V3.2.zip`](distro-v3.2/Gerber_Sesame-Distro-Board-V3.2.zip) — For PCB fabrication
- **PCBWay BOM file:** [`Sesame-Distro-Board-V3.2_PCBWay_BOM.csv`](distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_BOM.csv) — Bill of materials with exact manufacturer/LCSC part numbers and substitution rules
- **PCBWay CPL file:** [`Sesame-Distro-Board-V3.2_PCBWay_CPL.csv`](distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_CPL.csv) — Component placement file formatted for PCBWay assembly
- **Standard Pick-and-Place file:** [`PickAndPlace_Sesame-Distro-Board-V3.2.csv`](distro-v3.2/PickAndPlace_Sesame-Distro-Board-V3.2.csv) — Raw EasyEDA pick-and-place export
- **Engineering Changelog:** [`CHANGELOG.md`](distro-v3.2/CHANGELOG.md) — Detailed list of every fix and verification check

> [!IMPORTANT]
> **Critical Assembly / BOM Rules for V3.2:**
> - **`U8` must be `WCH CH224A` (LCSC `C42459160`) — NO SUBSTITUTION.** V3.2 wires VBUS directly to pins 1 and 8 without series resistors, so a CH224K or CH224Q is **not** a drop-in replacement.
> - **Feedback & PD resistors (`R2` 62 kΩ, `R6` 45.3 kΩ, `R7`/`R12` 10 kΩ 1%, `R11` 24 kΩ) — NO SUBSTITUTION** (see notes in the PCBWay BOM).
> - **DNP (Do Not Populate):** `H3`/`H4` (power switch solder pads), `TP1`–`TP9` (bare test pads), and `U6` (1×10 expansion header footprint).

---

## Old Revisions (Archived, Do Not Order)

> [!WARNING]
> **Everything below this line covers OLD, UNPREDICTABLE REVISIONS.**
> - **V3.1** and **V3.0** are **NON-FUNCTIONAL / EXPERIMENTAL**.
> - **V2** and **V1** are **DEPRECATED**.
>
> Do **not** manufacture or buy any of these revisions for a new robot — use **[Sesame Distro Board V3.2](#sesame-distro-board-v32-current)** (or the DIY Lolin S2 Mini build) instead. The schematics, files, and repair notes below are preserved **strictly for people who already bought one of these older boards** and want to try to make it work.

---

### Sesame Distro Board V3.1 (Non-Functional/Experimental, Old Revision)

> [!CAUTION]
> **NON-FUNCTIONAL / EXPERIMENTAL — DO NOT ORDER.**
> V3.1 is an old experimental revision with severe, unpredictable electrical and layout defects (it passes only 3 of 16 verification checks). Use **[Sesame Distro Board V3.2](#sesame-distro-board-v32-current)** instead.
>
> **Already own a V3.1 board?** Never connect a 2S battery and a 12V USB-C PD charger at the same time (and be careful connecting USB-C to a laptop while a battery is plugged in), as the reversed power-path FETs can back-feed ~6.7V onto USB VBUS or push ~11V directly into the battery with no charge limit. The archived files below are kept only as reference if you already have a board and are attempting to troubleshoot or rework it.

#### Known Critical Flaws in V3.1 (All Fixed in V3.2)

1. **Reversed Power-Path FETs (`Q_USB`, `Q_BAT`):** Source and drain were wired backwards due to an incorrect library symbol. Battery voltage back-feeds through `Q_USB`'s body diode onto USB-C VBUS (~6.7V, risking host USB ports and preventing PD negotiation), and a 12V PD input feeds ~11V through `Q_BAT`'s body diode directly into a connected 2S Li-ion pack (8.4V max).
2. **Underrated Capacitors:** `C12`/`C13` on VSYS (up to 12.6V) and `C8`/`C9` on the ~5.76–6.02V servo rail used 6.3V-rated capacitors (up to 200% of rated voltage).
3. **Broken Servo-Buck Feedback Ground:** The servo buck's feedback/compensation ground (`R12`, `C19`, `D1`) sat on an isolated ground island, and the board had only 3 ground stitching vias total.
4. **Floating Servo Buck Enable (`U2 EN`):** No UVLO divider, causing the servo buck to start in dropout on 5V USB before PD negotiation and overload VBUS.
5. **Overstressed PD Resistor & Clearance Violations:** `R4` (0402) ran at 140% of its power rating at 12V PD, and copper clearances / via rings violated manufacturing limits.

<details>
<summary>Archived V3.1 Schematics, Images &amp; Files (Existing Owners Only)</summary>

<img src="distro-v3.1/assets/pcb-v3.1-close.png" alt="Sesame Distro Board V3.1 Close-up (Old Rev)" width="50%">

<img src="distro-v3.1/assets/Schematic_Sesame-Distro-Board-V3.1.png" alt="Schematic_Sesame-Distro-Board-V3.1 (Old Rev)" width="50%">

<img src="distro-v3.1/assets/pcb-v3.1.png" alt="Sesame Distro Board V3.1 Layout (Old Rev)" width="50%">

Archived files in [`distro-v3.1/`](distro-v3.1/):

- `SCH_Sesame-Distro-Board-V3.1.json` — EasyEDA schematic source *(old rev)*
- `PCB_PCB_Sesame-Distro-Board-V3.1.json` — EasyEDA PCB source *(old rev)*
- `Gerber_Sesame-Distro-Board-V3.1.zip` — Fabrication Gerbers *(DO NOT ORDER)*
- `BOM_Sesame-Distro-Board-V3.1.csv` — BOM *(old rev)*
- `PickAndPlace_PCB_Sesame-Distro-Board-V3.1.csv` — Pick-and-Place *(old rev)*

</details>

---

### Sesame Distro Board V3.0 (Non-Functional/Experimental, Old Revision)

> [!CAUTION]
> **NON-FUNCTIONAL / EXPERIMENTAL — DO NOT ORDER.**
> V3.0 (the initial V3 release) is an old experimental revision and is **highly unpredictable**. It shares all of V3.1's underlying power-path, capacitor, UVLO, and grounding flaws **plus** two additional showstopping bugs:
> 1. **USB Signal Interference:** The PD chip was tied directly to the USB data lines, causing constant USB disconnects, flashing failures, and boot loops on standard PC ports.
> 2. **Reversed Battery Polarity:** The battery connector footprint had `+` and `-` flipped.
>
> Use **[Sesame Distro Board V3.2](#sesame-distro-board-v32-current)** for any new build. If you **already bought a V3.0 board**, the manual workaround steps below are preserved so you can attempt to get it running — however, even after these modifications, V3.0 remains experimental and unpredictable (do **not** plug in battery and USB-C PD simultaneously).

<details>
<summary>Archived V3.0 Workaround / Fix Guide (Existing Owners Only)</summary>

If you already have an original V3.0 board, you can attempt to patch the USB and battery-polarity issues with these steps:

1. **Cut the USB Data Line Traces:** Using a sharp hobby knife or snips, carefully cut the two traces or pins connecting the PD chip to the USB data lines. The location of these traces is highlighted in the image below.
2. **Flip the Battery Connector:** Desolder the battery connector, rotate it 180 degrees, and solder it back onto the board to correct the polarity.
3. **Enter Download Mode:** After cutting the traces, you **must** put the board in download mode before flashing: hold down the `BOOT` button, keep it held while plugging the board into your computer, wait two seconds, then release `BOOT`. Otherwise, it will continue to boot-loop.

<img src="distro-v3.1/assets/pcbv3-fix.png" alt="V3.0 PCB Fix Guide" width="30%">

*(Click the image to enlarge. Note that even after applying this patch, V3.0 retains V3.1's reversed power-path FETs, underrated capacitors, and grounding flaws — never connect a battery and 12V USB-C PD at the same time.)*

</details>

---

### Sesame Distro Board V2 (Deprecated, Old Revision)

> [!CAUTION]
> **DEPRECATED — DO NOT ORDER.**
> V2 is an old, deprecated revision with **unpredictable** battery operation. Major buck-converter instabilities cause severe brownouts on battery power, restricting V2 boards to tethered USB-C power unless you manually bypass the onboard buck converter by soldering an external buck converter directly to the power rail.
>
> Use **[Sesame Distro Board V3.2](#sesame-distro-board-v32-current)** for all new builds. The files and notes below are archived **strictly for existing V2 owners** trying to make their board work.

<details>
<summary>Archived V2 Files &amp; Notes (Existing Owners Only)</summary>

All archived files are located in [`distro-v2/`](distro-v2/):

- `SCH_Sesame-Distro-Board-V2_2026-03-06.json` — EasyEDA schematic source *(deprecated)*
- `Gerber_Sesame-Distro-V2_PCB.zip` — Fabrication Gerbers *(DO NOT ORDER)*
- `BOM_Sesame-Distro-V2.csv` — BOM *(deprecated)*
- `PickAndPlace_PCB_Sesame-Distro-V2.csv` — Pick-and-Place *(deprecated)*

#### Historical V2 Sourcing Notes (Reference Only)

| Designator | Issue | Corrected Part | LCSC # |
| :--- | :--- | :--- | :--- |
| `U5`, `U7` | **Solder Pads** — copper pads only, no physical component needed. | N/A | N/A |
| `5-12V` | 2-pin 3.5 mm screw terminal (`1984617` unavailable). | `XY302V-3.5-2P` | [C784940](https://www.lcsc.com/product-detail/C784940.html) |
| `JST-XH` | 4-pin JST XH connector (`JST-XH-4-PIN` unavailable). | `B4B-XH-A(LF)(SN)` | [C144395](https://www.lcsc.com/product-detail/C144395.html) |

</details>

---

### Sesame Distro Board V1 (Deprecated, Old Revision)

> [!CAUTION]
> **DEPRECATED — DO NOT ORDER.**
> V1 is an old, deprecated stack-up board for the `ESP32-DevKitC-32E`. It cannot run on tethered USB-C power, requires desoldering and flipping ESP32 headers if your DevKit arrived with headers soldered on top, is harder to assemble, and can be unpredictable compared to current options.
>
> Use **[Sesame Distro Board V3.2](#sesame-distro-board-v32-current)** (or the DIY Lolin S2 Mini build) for all new builds. If you **already own a V1 board**, the schematic, files, and [V1 wiring guide](../../docs/wiring-guide/README.md#how-to-wire-the-sesame-distro-board-v1-deprecated-old-revision) remain available so you can still try to make it work on battery power.

<details>
<summary>Archived V1 Schematic &amp; Files (Existing Owners Only)</summary>

> [!IMPORTANT]
> **ESP32 Pin Header Requirement (Existing V1 Owners):** Distro Board V1 stacks on top of the `ESP32-DevKitC-32E`, so you need an ESP32 board **without pre-soldered top headers** (or you must desolder and flip the headers to the underside).

<img src="distro-v1/Schematic_Sesame-Distro-Board.png" alt="Schematic_Sesame-Distro-Board (V1 Deprecated)" width="70%">

Archived files in [`distro-v1/`](distro-v1/):

- `Gerber_Sesame-Distro-Board_PCB_Sesame-Distro-Board_V1.zip` — Fabrication Gerbers *(DO NOT ORDER)*
- `Schematic_Sesame-Distro-Board.png` — V1 schematic reference

</details>

---

## PCBWay Sponsorship

This project was sponsored by [PCBWay](https://www.pcbway.com/), who manufactured the custom distro boards. PCBWay offers high-quality PCB fabrication and turnkey SMT/THT assembly services with fast turnaround times and responsive engineering support.

- **PCBWay Shared Project Page (Easiest for V3.2):** Order directly from the [Sesame Distro Board V3.2 PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html) with all fabrication and assembly files pre-loaded.
- **PCB Assembly (Manual Upload):** Upload the V3.2 Gerber, PCBWay BOM, and PCBWay CPL files for fully assembled boards.
- **PCB Fabrication:** Upload Gerber files to get bare boards manufactured (only recommended if you have hot-air/reflow equipment and advanced SMD soldering experience).

<img src="pcbs.png" alt="pcbs-from-pcbway" width="70%">

---

## How to Order Sesame Distro Board V3.2

> [!WARNING]
> **Always verify you are ordering V3.2.** Use the official V3.2 PCBWay shared project page below or the files in `distro-v3.2/`. Do not use files from `distro-v3.1/`, `distro-v2/`, or `distro-v1/` — those older revisions are non-functional/experimental or deprecated.

### Option 1: One-Click Order via PCBWay Shared Project Page (Easiest / Recommended)

1. Go to the **[Sesame Distro Board V3.2 PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html)**.
2. Click **Add to Cart** (with PCB Assembly enabled) — the V3.2 Gerber, BOM, and CPL files are already pre-loaded, so you don't have to upload anything manually.
3. Review the quote and place your order.

### Option 2: Manual PCBWay Turnkey Assembly Upload

1. Go to [PCBWay's PCB Assembly service](https://www.pcbway.com/pcb-assembly.html).
2. Upload the **Gerber file**: [`distro-v3.2/Gerber_Sesame-Distro-Board-V3.2.zip`](distro-v3.2/Gerber_Sesame-Distro-Board-V3.2.zip).
3. Upload the **PCBWay BOM file**: [`distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_BOM.csv`](distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_BOM.csv).
4. Upload the **PCBWay CPL (Pick-and-Place) file**: [`distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_CPL.csv`](distro-v3.2/Sesame-Distro-Board-V3.2_PCBWay_CPL.csv).
5. Confirm board specifications (2-layer FR-4, 1 oz copper) and ensure PCBWay respects the **no-substitution** BOM notes — especially **`U8` = `WCH CH224A` (`C42459160`)**, **`R2`**, **`R6`**, **`R7`/`R12`**, and **`R11`** — and leaves DNP items (`H3`/`H4`, `TP1`–`TP9`, `U6`) unpopulated.
6. Approve the DFM/placement review and place your order.

### Option 3: Pre-Assembled Units

Check [Full Contact Engineering](https://fullcontactengineering.com/products/sesame-distro-board-v3-pcb) for pre-assembled, pre-flashed **V3.2** stock availability (confirm the listing specifies **V3.2** before purchasing).
