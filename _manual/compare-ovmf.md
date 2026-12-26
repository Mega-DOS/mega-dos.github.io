---
title: Compare two OVMF boots
description: Check one Q35 image against two firmware layouts and read both reports.
group: Guides
order: 34
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Verify that the same x86-64 image reaches a working monitor with two
OVMF firmware pairs. Start with [where the devices are](/docs/stage-0/#where-the-devices-are)
and [the startup DMA check](/docs/stage-0/#who-can-write-to-ram).

## Run both firmware pairs

Use [the regression setup](https://github.com/Mega-DOS/MD-Core/blob/main/tools/docs/README.md#prepare-the-host)
for the reference pair, the UTM 5.0.9 pair and ArmVirt. In MD-Core, run
the headless checks.

```sh
make regression
```

Wait for the host, `q35`, `q35-utm` and `virt` to pass.
The [Arm checkpoint](/docs/arm-checkpoint/) has its own image.

## Compare the reports

Open `.build/regression/q35.json` and `.build/regression/q35-utm.json`.
In both files, check that `outcome` is `passed` and `templates_unchanged` is true.
Compare `efi_sha256` and `disk_sha256`. Each value must match across
the two reports.

In each report, read `boots.serial` and `boots.vga`. The
[`STATUS`](/docs/commands/#status) reply records the PCIe window and,
when present, the display mode. The [`MAP`](/docs/commands/#map) reply
shows the original reservations. In each `pages` object, add the
conventional, image and retained counts. Each boot should account for 32,768 pages.

## Check the screen

Here’s what the [verified Q35 runs](https://github.com/Mega-DOS/MD-Core/issues/36#issuecomment-8087058601)
showed. Addresses are hexadecimal. Use the addresses from your own
report when inspecting a different machine.

| OVMF pair | ECAM | Framebuffer | Pixels |
| --- | --- | --- | --- |
| Reference | E0000000 | 80000000 | 1280 × 800 |
| UTM | B0000000 | C0000000 | 800 × 600 |

Open either capture at its original size. Compare the PCIe and GOP
lines and the cursor under the last reply.

[![Reference Q35 monitor with twice-sized text and the PCIe window at E0000000.](/assets/manual/ovmf/reference.png)](/assets/manual/ovmf/reference.png)

[![UTM Q35 monitor with the same text centered at 800 by 600 and the PCIe window at B0000000.](/assets/manual/ovmf/utm.png)](/assets/manual/ovmf/utm.png)

## If the guest resets

Open the matching `.log` beside the report. Find the failed launch and
look for `mode=serial` or `mode=vga`. A zero emulator exit can follow a
guest reset. Look for the last line starting with `STOP`. For
`Q35 PCIEXBAR`, `Q35 reservations`, `Q35 ACPI/MCFG` or `memory map`, see the
[kernel startup diagnostics](https://github.com/Mega-DOS/MD-Core/blob/main/microkernel/docs/README.md#where-startup-can-stop).
A normal boot answers commands at the star.
