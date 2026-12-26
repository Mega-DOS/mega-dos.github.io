---
title: Inside Stage 0
seo_description: Learn how the Mega-DOS reference PC boots, how the machine monitor uses memory and what it will take for the system to build itself.
description: Meet the machine and its memory model.
group: Learn
order: 20
icon: chip
featured: true
date: 2026-12-25
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

How do you build an operating system before it can open a file or run a compiler?
Start with a host that can do both. Move one job at a time to the new system.

## Reference machine

Mega-DOS targets UEFI systems with Intel x86-64 or ARM64 (AArch64) processors.
The monitor runs on x86-64 today. Our [first ARM64 milestone](/design/specs/13/#two-uefi-demonstrations)
is to boot in QEMU, check the memory map and print a message over the serial port.

To run the monitor, the host builds a boot image and starts a disposable PC
in QEMU. This PC is the guest. It has one x86-64 CPU, 128 MiB of RAM and
a virtual NVMe disk.
The [reference machine decision](/design/adr/0006/)
explains the change from the original 16 MiB target.

UEFI firmware starts the image. After the image gives up firmware services,
the guest has to drive its own hardware. Even the next line of text needs
a working output path.

## Machine monitor

The machine monitor gives a developer direct access to the running guest.
The star on the serial console means the monitor is ready for a command.
The host forwards that command over COM1 and prints the reply.

The host also has a few commands of its own. A leading colon tells the
host to handle the line. That lets it [send a file](https://github.com/Mega-DOS/MD-Core/blob/main/monitor/README.md#transfer-host-files)
without giving the guest a path into the host’s filesystem.

## Monitor buffer

The guest needs somewhere to put the bytes. A monitor buffer is a named
piece of RAM. Its **capacity** is how much it can hold. Its **length** is
how much has arrived. An interrupted transfer can leave a readable prefix
even when the result is incomplete.

A buffer can outlive the program that used it. A reset discards it.
[Inspect two buffers](/docs/inspect-the-boot-image/)
to see the difference between a finished and an interrupted upload.

## Self-hosting

Today the host still builds the system. The [Stage 0 goal](https://github.com/Mega-DOS/MD-Design/blob/main/docs/first-run-review.md#what-stage-0-needs)
is to replace the tools on Mega-DOS and use them to build the first DOS
workstation. Stage 1 asks that workstation to rebuild and boot the full
base system twice, offline.
