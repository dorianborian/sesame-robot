# Hardware

All mechanical and electrical source files for the Sesame Robot live here. The hardware stack supports multiple build paths:

- **Hand-wired / Lolin S2 Mini build** for simple protoboard construction (recommended for DIY builds).
- **Custom Sesame Distro Board V3.2 build (Current)** — the only recommended custom PCB revision. Full SMD design with ESP32-S3, onboard servo & logic buck converters, fixed power-path protection, servo buck UVLO, and onboard connector for the Bambu Lab 14500 battery. Easily orderable via the [PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html) (or included pre-flashed in new Sesame Build Kits).
- **Old Distro Board Revisions — DO NOT ORDER (Unpredictable):**
  - **V3.1 & V3.0 (Non-Functional / Experimental):** Old revisions with critical hardware defects (reversed power-path FETs, underrated capacitors, broken ground return, missing UVLO; V3.0 also has USB data interference and reversed battery polarity).
  - **V2 (Deprecated):** Old revision plagued with battery brownouts (effectively USB-only unless bypassing the buck converter).
  - **V1 (Deprecated):** Phased-out ESP32-DevKitC-32E stack-up (no tethered USB-C power, difficult assembly).
  - *Already bought one?* Archived files and guides remain in [`pcb/`](pcb/README.md) so you can still try to make an existing board work, but expect unpredictable behavior.

Use the sections below to jump to the files that match the version you are assembling.

## Directory Guide

| Folder | What you will find |
| --- | --- |
| [bom](bom/README.md) | Full bill of materials covering both wiring approaches, plus power budget notes and links back to the build tutorial. Start here to gather every component before printing or soldering. |
| [cad](cad/README.md) | Parametric STEP and Fusion 360 source models for every printed part. Great for remixing joint geometry or adapting the shell—just note the caution about features that may not translate across CAD packages. |
| [pcb](pcb/README.md) | **Sesame Distro Board V3.2 (Current)** source, Gerbers, PCBWay BOM/CPL, and ordering instructions — plus archived documentation for old, unpredictable revisions: V3.1 & V3.0 (non-functional/experimental) and V2 & V1 (deprecated). |
| [printing](printing/README.md) | Practical PLA print settings, support callouts, and image references for joint orientation and the top cover’s manual supports. |

## Getting Started

1. **Decide on a wiring strategy.** Review the comparison section in [docs/wiring-guide/README.md](../docs/wiring-guide/README.md) to choose between the protoboard and custom PCB routes. The Lolin S2 Mini build is recommended for DIY builders, and **Sesame Distro Board V3.2** is the only recommended custom PCB. If you have a new Sesame Build Kit, your V3.2 Distro Board is already pre-flashed and ready to use (if an older kit shipped with V3.1, V3.0, or V2, see the old-revision notes in [pcb/README.md](pcb/README.md)).
2. **Print the shell and joints.** Follow the presets in [printing/README.md](printing/README.md) to prep the 3D files from `hardware/printing/stl`.
3. **Source electronics.** Use the line-by-line list in [bom/README.md](bom/README.md) and verify your power supply meets the 5V/3A requirement.
4. **Assemble electronics.** Reference either the hand-wiring steps or the appropriate Distro Board guide plus the wiring diagrams in `docs/wiring-guide/`.

> [!TIP]
> Keep photos of your wiring progress. They are invaluable for troubleshooting later and help when sharing build notes with the community.

## Supporting Documents

- [docs/build-guide/README.md](../docs/build-guide/README.md) for end-to-end assembly sequencing.
- [docs/wiring-guide/README.md](../docs/wiring-guide/README.md) for wiring diagrams, safety notes, and packing tips.

Improvements, remixes, and test reports are welcome, file issues or PRs with any updates you discover while building. <3
