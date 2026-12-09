# Wiring Guide

Complete wiring guides for the Sesame Robot.

---

## Choosing a Wiring Approach

The project supports multiple wiring strategies that suit different build constraints:

- **Lolin S2 Mini / hand wiring (RECOMMENDED FOR DIY BUILDS):** Uses a Lolin S2 Mini, loose headers, and point-to-point wiring. It is the lowest-cost option, easy to source, supports USB-C PD for tethered power, but demands patience to keep the harness tidy and leaves less room for mistakes. **Critical: Use 30AWG wire for data lines and 22AWG for power—larger gauge wire will make assembly nearly impossible.**
- **Sesame Distro Board V3.2 (CURRENT / INCLUDED IN NEW BUILD KITS):** The current, fixed custom PCB with ESP32-S3, CH224A USB-C PD 12V, safe ideal-diode power-path switching, servo buck UVLO, and onboard Bambu Lab 14500 battery support. Pre-flashed and included with new Sesame Build Kits. Advanced to hand-solder; PCBWay assembly is recommended if ordering separately (see [hardware/pcb/README.md](../../hardware/pcb/README.md)).
- **Old Distro Board Revisions — DO NOT BUY / ORDER (UNPREDICTABLE):**
  - **V3.1 & V3.0 (Non-Functional / Experimental):** Old revisions with severe electrical/layout flaws (reversed power-path FETs, underrated caps, broken ground return, missing UVLO; V3.0 also has USB data interference and reversed battery polarity).
  - **V2 (Deprecated):** Old revision limited to tethered USB-C power due to severe battery brownouts.
  - **V1 / ESP32-DevKitC-32E (Deprecated):** Phased-out stack-up design; cannot run on tethered USB-C power (battery + buck converter required).

> [!CAUTION]
> **Always use Sesame Distro Board V3.2** (or the Lolin S2 Mini hand-wired build) for new robots. **V3.1, V3.0, V2, and V1 are old, unpredictable revisions.** If you already bought one of those older boards, archived wiring and repair notes remain available below and in [hardware/pcb/README.md](../../hardware/pcb/README.md) so you can still try to make it work.

Pick the approach that matches your component availability and comfort with managing wire bundles; the remainder of this guide dives into each workflow.

## How to wire the Lolin S2 Mini / Hand Wiring

The Lolin S2 Mini method is a traditional protoboard build. Consult the S2 Mini wiring diagram below while reading this section; it captures every motor, sensor, OLED, and button lead even if the photos only show a subset of the connections. Expect a high connection count, so plan wire lengths and colors before soldering to avoid confusion later.

<img src="s2-mini-wiring-guide-new.png" alt="S2 Mini wiring diagram" width="70%">

*Credit to @captianeverypowersr on Discord for the new S2 mini guide.*

### Prep

1. **Secure and tin** all of the connections on the board before starting
2. To connect all the 3-pin headers together and to the board, first attach them to a small section of protoboard

<img src="assets/proto-headers.png" alt="proto-headers" width="70%">

### Building Power and Ground Rails

1. Solder one wire to one end of the pins, then guide it along and remove the insulation
2. Solder this exposed wire to every middle pin (this creates the **5V rail**)
3. Do the same for the ground lane (this creates the **ground rail**)

<img src="assets/proto-power-rails.png" alt="proto-power-rails" width="70%">

### Data Lines

You can now cut eight equal-length wires for data connections.

**Wire Recommendations:**

- **Data lines:** 30AWG silicone wire
- **Power and ground:** 22AWG silicone wire
- **Important:** Things will get super cluttered if you use large gauge wire

<img src="assets/proto-datalines.png" alt="proto-data-lines" width="70%">

Alongside the eight motor data leads, the diagram also calls out the OLED connections that branch from the microcontroller.

### Packing Electronics

When packing electronics into the frame, it's difficult with the hand wiring setup because there are a lot of stray wires. My advice is to work slowly and methodically:

1. Group wires with similar destinations
2. Use zip ties and heat shrink tubing to make them as compact as possible
3. Consider connecting the power switch after finishing most other wiring, since it's attached to the top cover

<img src="assets/wire-managment.png" alt="wire-managment" width="70%">

### Safety and Testing

> [!CAUTION]
> Do not solder and de-solder connections with power connected!

**Before powering on:**

- Double check your power and ground lines before turning the robot on
- Make sure to cover any exposed wires as they can touch the pin headers and fry the ESP32 (especially when cramming the cover on)

> [!TIP]
> To make fishing out the wires for the OLED display easier, you can temporarily twist them together into a group and then guide them through the opening in the top cover.

---

## How to Wire the Sesame Distro Board V3.2 (Current)

The **Sesame Distro Board V3.2** eliminates nearly all point-to-point harness wiring. Reference the top and bottom silkscreen labels below when connecting your servos, OLED, battery, and power switch:

<img src="../../hardware/pcb/distro-v3.2/images/v3.2-silk-top.png" alt="Sesame Distro Board V3.2 Top Silkscreen" width="49%">
<img src="../../hardware/pcb/distro-v3.2/images/v3.2-silk-bottom.png" alt="Sesame Distro Board V3.2 Bottom Silkscreen" width="49%">

### Connections

- **Servos (`S0`–`S7`):** Plug the 8 servo connectors into headers `S0` through `S7` along the bottom-left edge. Follow the left-edge silkscreen: **`GND`** (bottom pin — brown/black wire), **`5V`** (middle pin — red wire), and **`DTA`** (top pin — orange/yellow signal wire).
- **OLED Display (`JST1`):** Connect the 4-pin JST-XH OLED cable to `JST1`. Pin labels are printed on the underside of the PCB: **`SDA`**, **`SCL`**, **`3V3`**, **`GND`** (wired to ESP32-S3 GPIO 8 / 9).
- **Battery (`CN1`):** Plug the Bambu Lab 14500 7.4V 800mAh Li-ion battery (or equivalent 2S pack) into the 2-pin XH2.54 header `CN1`, matching the **`- BAT +`** silkscreen polarity.
- **Power Switch (`POWER SW` — `H3`/`H4`):** Solder the two leads from the top-cover rocker switch to the `POWER SW` pads (`H3` and `H4`) on the board so the switch cleanly disconnects battery power.
- **USB-C Power & Flashing (`USBC1`):**
  - Plug into a **12V-capable USB-C PD charger** for tethered robot operation (the red `LED2` indicator lights up when a PD contract is active, readable in firmware on `GPIO21`).
  - Plug into a standard PC USB port to flash firmware — V3.2's servo-buck UVLO keeps the servo rail safely off on 5V USB so it won't brown out your computer's USB port.
- **Expansion Header (`U6`, optional):** Unpopulated 1×10 2.54 mm header with pinout labeled on the underside (`3V3`, `GND`, `5VS`, `IO1`, `IO2`, `IO3`, `IO14`, `IO47`, `IO48`, `IO45`).

> [!NOTE]
> **Already own an old V3.1, V3.0, or V2 board?** Those older revisions are **non-functional / experimental (V3.1, V3.0)** or **deprecated (V2)** and behave unpredictably. Do **not** assume they are electrically identical to V3.2 — read the critical safety warnings and archived workarounds in [hardware/pcb/README.md](../../hardware/pcb/README.md) before powering them up.

---

## How to Wire the Sesame Distro Board V1 (Deprecated, Old Revision)

### Overview

> [!CAUTION]
> **DEPRECATED (OLD REVISION) — DO NOT BUY FOR NEW BUILDS.**
> The Sesame Distro Board V1 is an old, deprecated revision that cannot run on tethered USB-C power, requires modifying ESP32 headers, is harder to assemble, and can be unpredictable compared to current hardware. For new builds, use **[Sesame Distro Board V3.2](../../hardware/pcb/README.md)** or the **Lolin S2 Mini / Hand Wiring** approach above.
>
> **Already bought a V1 board?** This archived wiring guide remains available below so you can still try to make it work on battery power.

Consult the archived V1 distro-board wiring diagram below for exact connection locations.

> [!IMPORTANT]
> **ESP32 Pin Header Requirement:** The distro board V1 stacks on top of the ESP32-DevKitC-32E, so you need an ESP32 board **without pre-soldered pin headers**. If your board came with headers already soldered on the top, you will need to desolder all of the headers and flip them to the bottom side of the ESP32 board so the distro board can mount on top.

<img src="distro-board-wiring-guide.png" alt="distro-board wiring diagram" width="70%">

### Component Installation

**Optional components** (you can solder directly to pads instead):

- 4-pin JST connector
- 2-pin screw terminal

**Pin header installation tip:** If you're having difficulties keeping the pin headers in place to solder, try placing them in a protoboard first, then transferring them over.

### Buck Converter Setup

A buck converter takes any voltage (5V-12V) and drops it to a stable 5V for the motors and ESP32.

**If using a battery:**

1. Make sure to solder the buck converter enable pads
2. The buck converter is **required** for battery operation
3. A Bambu Lab 14500 7.4V 800mAh Li-ion Battery fits the latest internal frame perfectly (on V1, connect via an XH2.54 pigtail to the switch/buck input; the current **Distro Board V3.2** includes an onboard XH2.54 header `CN1`).

**Alternative power options:**

- If you're using a benchtop supply or have another regulated 5V source
- You can override the buck converter and take voltage directly from the screw terminal by soldering the override pads

### Battery Connection

> [!CAUTION]
> If your battery has an XT30 or JST RCY connector, don't cut it off and wire the battery directly to the distro board! This is unsafe and means you can't charge your battery anymore.

**Proper method:**

1. Get a female XT30 or JST RCY connector (matching your battery)
2. Wire it to two wires that lead to the power terminal
3. This allows you to safely connect and disconnect the battery

**Note on Battery Connectors:**
- **Always remove the 10440 cells from the holder and recharge them separately using a proper Li-ion charger.** Most AAA holders do not support safe Li-ion charging and attempting to charge in-holder can be dangerous.

### Archived V1 Hardware Reference

The deprecated Sesame Distro Board V1 mounts on top of an ESP32-DevKitC-32E. Do not order V1 for new builds — see [hardware/pcb/README.md](../../hardware/pcb/README.md) for the current **Sesame Distro Board V3.2** and archived V1 files.

---

## General Wiring Tips

- Work slowly and methodically
- Test connections before applying power
- Keep wire runs as short and neat as possible
- Label wires if helpful for troubleshooting
- Take photos during assembly for reference
