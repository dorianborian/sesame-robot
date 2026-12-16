# Sesame Distro Board V3.2 (Current)

**This is the current, recommended revision of the Sesame Distro Board.**

V3.2 is a full electrical, component, and PCB-layout redesign over the experimental V3.0/V3.1 boards and deprecated V1/V2 boards. It resolves the reversed power-path FETs, underrated capacitors, missing servo-buck UVLO, and broken ground return, and passes all **16 / 16** automated verification checks.

> [!TIP]
> **Easy Order via PCBWay:** You can easily buy the **Sesame Distro Board V3.2** directly from the **[PCBWay Shared Project Page](https://www.pcbway.com/project/shareproject/Sesame_Distro_Board_V3_377de6fe.html)** with all V3.2 fabrication and assembly files pre-loaded (no manual file uploads required).

> See the main [PCB Documentation](../README.md) for ordering instructions, pinout references, and test-point tables, and [`CHANGELOG.md`](CHANGELOG.md) for the full engineering breakdown.

## Files in This Directory

| File | Description |
| :--- | :--- |
| [`Sesame-Distro-Board-V3.2.epro2`](Sesame-Distro-Board-V3.2.epro2) | EasyEDA Pro project source (schematic + PCB) |
| [`Gerber_Sesame-Distro-Board-V3.2.zip`](Gerber_Sesame-Distro-Board-V3.2.zip) | Fabrication Gerber package |
| [`Sesame-Distro-Board-V3.2_PCBWay_BOM.csv`](Sesame-Distro-Board-V3.2_PCBWay_BOM.csv) | PCBWay-ready Bill of Materials (includes exact LCSC refs and no-substitution rules) |
| [`Sesame-Distro-Board-V3.2_PCBWay_CPL.csv`](Sesame-Distro-Board-V3.2_PCBWay_CPL.csv) | PCBWay-ready Pick-and-Place / CPL file |
| [`PickAndPlace_Sesame-Distro-Board-V3.2.csv`](PickAndPlace_Sesame-Distro-Board-V3.2.csv) | Raw EasyEDA Pick-and-Place export |
| [`CHANGELOG.md`](CHANGELOG.md) | Complete revision changelog and verification results |
| `images/` | 3D renders, 2D layout, copper plots, and silkscreen renders |

> [!IMPORTANT]
> **No-Substitution Parts:** When ordering assembly, **`U8` must be `WCH CH224A` (`C42459160`)** (CH224K/CH224Q are not drop-in compatible on V3.2), and feedback/PD resistors (`R2`, `R6`, `R7`/`R12`, `R11`) must match the exact values in the BOM.
