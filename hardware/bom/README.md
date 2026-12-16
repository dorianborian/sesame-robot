# Bill of Materials

Every part required to assemble Sesame is cataloged here. Pick the wiring strategy that fits your parts bin, then follow the build flow in [docs/build-guide/README.md](../../docs/build-guide/README.md).

> [!NOTE]
> Amazon links below point to representative search results so you can choose local suppliers or equivalent listings. Pricing and availability change frequently. If you don't mind waiting shipping times you can also order direct from manufacturer for much lower rates.


## Core Electronics (Both Builds)

| Item | Qty | Notes | Source |
| --- | --- | --- | --- |
| 180 degree MG90S all-metal micro servos | 8 (buy 10 for spares) | Primary hip/leg actuators; includes servo horns but keep extras | [Amazon](https://www.amazon.com/s?k=mg90s+metal+gear+servo+pack+of+8+180+degrees) |
| 0.96" SSD1306 I2C OLED | 1 | 128x64 display that slides into the top cover slot | [Amazon](https://www.amazon.com/s?k=0.96%22+I2C+OLED+SSD1306) |
| USB-C data/power cable | 1 | Needs to carry 5V/3A for flashing and tethered mode | [Amazon](https://www.amazon.com/s?k=usb+c+cable+60w) |
| Rocker power switch (KCD1, panel mount) | 1 | Snaps into the top cover cutout | [Amazon](https://www.amazon.com/s?k=KCD1+mini+rocker+switch+2+pin) |
| 22AWG silicone wire kit | 1 | Power/ground bus lines | [Amazon](https://www.amazon.com/s?k=22awg+silicone+wire+kit) |
| 30AWG silicone wire kit | 1 | Signal leads and dense harnessing | [Amazon](https://www.amazon.com/s?k=30awg+silicone+wire) |
| Heat-shrink assortment | 1 | Insulate OLED, switch, and battery joints | [Amazon](https://www.amazon.com/s?k=heat+shrink+tubing+kit) |
| Small zip ties | 1 pack | Bundling wires inside the frame | [Amazon](https://www.amazon.com/s?k=mini+zip+ties) |

> [!CAUTION]
> You have to specifically buy the "180 degree" MG90S Otherwise your build will not work

## Wiring Option A – S2 Mini / Hand-Wired Harness

| Item | Qty | Notes | Source |
| --- | --- | --- | --- |
| Lolin/WeMos ESP32-S2 Mini | 1 | Native USB-C, fits on perfboard for the hand-wired build | [Amazon](https://www.amazon.com/s?k=esp32+s2+mini) |
| Small protoboard (approx. 5×7 cm) | 1 | Hosts the header matrix and rails | [Amazon](https://www.amazon.com/s?k=prototype+perfboard) |
| 3-pin male headers | 8 | Build the servo breakout; match spacing to MG90 plugs | [Amazon](https://www.amazon.com/s?k=pin+header+strip) |
| Buck converter (5–12 V in to stable 5V/3A out) | 1 | Powers motors + MCU when using batteries | [Amazon](https://www.amazon.com/s?k=3a+dc+dc+buck+converter+module) |

## Wiring Option B – Sesame Distro Board V3.2 (Current / Included in New Build Kits)

> [!NOTE]
> If you purchased a new Sesame Build Kit, your **Sesame Distro Board V3.2** is already assembled, pre-flashed, and included. You don't need to order these parts separately.

> [!CAUTION]
> **Only use Sesame Distro Board V3.2 for new PCB builds.** Older revisions — **V3.1 & V3.0** (non-functional / experimental) and **V2 & V1** (deprecated) — are **unpredictable** and should **not** be ordered or purchased. If you already bought one of those older boards, archived documentation remains in the [PCB guide](/hardware/pcb/README.md) so you can still try to make it work.

| Item | Qty | Notes | Source |
| --- | --- | --- | --- |
| Sesame Distro Board V3.2 PCB | 1 | Fully SMD design (ESP32-S3, onboard buck converters, onboard XH2.54 battery header for the Bambu Lab 14500 battery). Easily order assembled directly from the [PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html), or upload the `distro-v3.2/` files manually. See [ordering guide](/hardware/pcb/README.md#how-to-order-sesame-distro-board-v32) | [PCBWay](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html) / [GitHub](/hardware/pcb/README.md) |

## Wiring Option C – Sesame Distro Board V1 / ESP32-DevKitC-32E (Deprecated — Old Revision)

> [!CAUTION]
> **DEPRECATED (OLD REVISION) — DO NOT BUY FOR NEW BUILDS.**
> Distro Board V1 is deprecated and unpredictable compared to **Sesame Distro Board V3.2** or the Lolin S2 Mini build. This BOM section is kept **only if you already own a V1 board** and want to try to make it work.

| Item | Qty | Notes | Source |
| --- | --- | --- | --- |
| ESP32-DevKitC-32E (ESP32-WROOM-32) | 1 | Base board the Distro Board V1 stacks on. This one is very tricky because its a very specific board. You can use the 32E with the floating pcb antenna OR you can use the 32U but you have to route an antenna inside. | [Amazon](https://www.amazon.com/s?k=ESP32+DevKitC+32) |
| Sesame Distro Board V1 PCB *(Deprecated)* | 1 | **Do not order for new builds** — use **V3.2** instead. Archived reference in [`hardware/pcb/distro-v1/`](/hardware/pcb/README.md) | [GitHub](/hardware/pcb/README.md) |
| 5V buck converter (same spec as above) | 1 | Mounts on the distro board pads | [Amazon](https://www.amazon.com/s?k=3a+dc+dc+buck+converter+module) |
| 1000 µF electrolytic capacitor | 1 | Smooths output voltage on buck converter; 10V+ rating recommended | [Amazon](https://www.amazon.com/s?k=1000uf+electrolytic+capacitor) |
| 4-pin JST-XH or PH header | 1 | Optional external connector footprint on PCB | [Amazon](https://www.amazon.com/s?k=jst+xh+4+pin+kit) |
| 2-pin screw terminal (2.54 mm pitch) | 1 | Optional battery input on PCB | [Amazon](https://www.amazon.com/s?k=2+pin+screw+terminal+block+2.54mm+pitch) |
| M2.5 × 5 mm male-female standoffs | 4 | Elevate the PCB over the DevKit mounting holes | [Amazon](https://www.amazon.com/s?k=m2.5+male+female+standoff+5mm) |

## Power Sources & Connectors

| Item | Qty | Notes | Source |
| --- | --- | --- | --- |
| Bambu Lab 14500 7.4V 800mAh Li-ion Battery | 1 | Recommended wireless pack; cheap, effective, designed to fit inside the new internal frame. Plugs directly into `CN1` on **Distro Board V3.2**. | [Bambu Lab](https://tidd.ly/4x4Ec9b) |
| Bambu Lab 7.4V Lithium battery charger | 1 | Matching charger for the 14500 battery with XH2.54 connector. | [Bambu Lab](https://tidd.ly/3SojOl0) |
| XH2.54 female pigtail | 1 | Interface battery to switch/PCB without cutting stock leads (needed for S2 Mini or old V1/V2 builds; **V3.2** has an onboard XH2.54 connector `CN1` and `POWER SW` pads). | [Amazon](https://www.amazon.com/s?k=xh2.54+pigtail+cable) |

## Fasteners & Mechanical Hardware

| Item | Qty | Usage | Amazon |
| --- | --- | --- | --- |
| M2 × 5 mm self-threading screws | ~40 | All plastic joints, OLED retention, motor mounts, and covers (Can just get a variety pack) | [Amazon](https://www.amazon.com/s?k=m2+self+tapping+screws+kit) |
| M2.5 × 5mm machine screws | 10 | Servo horn attachment to servo shafts only. Included servo horn screws are usually too short. | [Amazon](https://www.amazon.com/s?k=m2+machine+screw+kit) |

## 3D Printed Parts

Print the 11-part part set outlined in [printing/README.md](../printing/README.md). STL and CAD sources live under `hardware/printing/`.

## Consumables & Tools Checklist

| Item | Notes | Source |
| --- | --- | --- |
| Leaded solder (0.6–0.8 mm) | Easier flow for dense perfboard work | [Amazon](https://www.amazon.com/s?k=63%2F37+solder+0.8mm) |
| Flux pen | Protects pads on the perfboard and PCB | [Amazon](https://www.amazon.com/s?k=flux+pen) |
| Solder wick / pump | For rework on the OLED pins | [Amazon](https://www.amazon.com/s?k=solder+wick) |
| Small flush cutters | Trim servo leads, perfboard traces, or supports | [Amazon](https://www.amazon.com/s?k=flush+cutters) |
| Precision screwdriver set | Needed for self-tapping M2 hardware | [Amazon](https://www.amazon.com/s?k=precision+screwdriver+set) |

## Power & Safety Notes

- Sesame needs at least 5 V at 3 A available at the rails. 
- **Lolin S2 Mini:** Can be powered via USB-C PD (5V/3A capable) for tethered operation, or via battery + buck converter.
- **Distro Board V3.2 (Current):** Powered by a **2S Li-ion battery** (Bambu Lab 14500 7.4V via `CN1` + `POWER SW` pads) with onboard buck converters for the servos and logic. Included in new Sesame Build Kits.
- **Old Distro Board Revisions — Unpredictable (V3.1 & V3.0 Non-Functional/Experimental; V2 & V1 Deprecated):** Do **not** order these for new builds. If you already own one, check [hardware/pcb/README.md](../pcb/README.md) before applying power (never connect battery + 12V USB-C PD simultaneously on V3.0/V3.1; V2 is USB-only due to battery brownouts; V1 cannot run on tethered USB-C and requires battery + buck).
- When battery powering a DIY/V1 build, route the pack through the rocker switch and buck converter before it touches the rails, mirroring the schematic in [docs/wiring-guide/README.md](../../docs/wiring-guide/README.md).
- **Never cut the factory battery connector off the pack.** Instead, use the onboard XH2.54 header on **V3.2** or create adapter pigtails using XT30 / JST RCY / XH2.54 leads so the pack remains chargeable.
- A Bambu Lab 14500 7.4V 800mAh Li-ion battery fits the new stock battery cavity (requires printing the updated internal frame).
- **Always apply heat shrink tubing to connectors**. Be extremely careful when cutting and soldering battery connectors. If you are still using the legacy 10440 solution make sure the cells are removed during soldering.
