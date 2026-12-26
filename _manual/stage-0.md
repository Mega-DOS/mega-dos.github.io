---
title: Inside Stage 0
description: Follow firmware exit, device discovery and a program’s first bytes.
group: Learn
order: 20
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
icon: chip
featured: true
---

How do you build an operating system before it can open a file or run a compiler?
Start with a computer that can do both. Then move one job at a time to the new system.

## Reference machine

Your **host** builds the boot image and runs QEMU. The emulated computer
inside QEMU is the **guest**. Start a fresh guest and you get a new copy
of the disk. The [reference PC](/design/adr/0006/) has one x86-64 CPU,
128 MiB of RAM and a virtual NVMe disk.

The PC uses QEMU’s Q35 chipset. There’s a second guest for ARM64
(AArch64). It reaches [a serial checkpoint](/docs/arm-checkpoint/)
after counting memory. The interactive examples use Q35.

## Firmware handoff

Who prints the next line when firmware stops helping? UEFI firmware
loads the boot image and starts it. The loader copies the boot paths,
disk identity and memory map into a **handoff**. Then it gives up
firmware boot services. From here on, even one character requires
Mega-DOS to drive a device.

The **hardware abstraction layer** (HAL) does the machine-specific work.
On Q35 it sets up a serial port called COM1 early enough to explain
a failed boot. The microkernel decides when the machine is ready for
a developer.

## Where the devices are

Why can the same PC have different device addresses after a firmware change?
Firmware assigns address ranges to devices during startup.
The HAL reads the host bridge to find **ECAM**, the window the CPU can
use to access PCI Express configuration registers. It checks that
window against the firmware’s ACPI tables and final memory map.

The **framebuffer** is the memory where the guest draws pixels.
Firmware describes the active screen mode. The HAL checks that its
pixels fit inside the actual VGA device’s memory window. Its **stride**
is the distance in pixels from one row to the next. A row can include
padding. [Compare two real boots](/docs/compare-ovmf/) to see what moves.

## Who can write to RAM

A disk controller can write directly to RAM without asking the CPU to
copy each byte. This is **direct memory access** (DMA). Before taking
commands, the HAL lets the controller write to one page. It checks that
a write outside the page fails. Then it revokes permission and checks
that a second write to the original page also fails.

That’s why you can see permission faults during a successful boot.
The [startup experiment](https://github.com/Mega-DOS/MD-Core/blob/main/hal/docs/dma.md)
leaves the controller offline. The driver gets temporary access for a
[block read](/docs/commands/#read).

## Machine monitor

The **machine monitor** is the microkernel’s privileged developer
interface. A star (`*`) means it’s ready for a command. Ask for
[`STATUS`](/docs/commands/#status) to see the evidence saved during
startup. [`MAP`](/docs/commands/#map) shows the original firmware records.

The [serial terminal](/docs/quick-start/) and [guest keyboard](/docs/display/)
edit separate lines. Both see ordinary replies. Start a word on the
keyboard, issue a serial command and the unfinished word reappears
under the reply.

The host handles [lines beginning with a colon](/docs/host-controls/).
It can open a file on your computer and send the bytes over COM1.
The guest never needs the host path.

## Monitor buffer

Where do the bytes go? A **monitor buffer** is a named piece of guest RAM.
Its **capacity** is how much it can hold. Its **length** is how much has
arrived. A complete buffer can have length zero. An interrupted transfer
can leave a readable prefix marked incomplete.

[Inspect two uploads](/docs/inspect-the-boot-image/) to see how a byte
can be readable even when the file is incomplete. A reset discards every
buffer.

## Physical scratch

A buffer offset counts from the start of a named buffer. A physical
address names a location on the machine. The monitor reserves one
4 KiB **scratch page** for experiments with physical addresses.
Find its current range with [`STATUS`](/docs/commands/#status).

[`PLACE`](/docs/commands/#place) copies bytes there. Changing the copy
with [`POKE`](/docs/commands/#poke) leaves the original buffer intact.

## Programs and streams

How can a program copy a file without access to the whole machine?
[`RUN`](/docs/commands/#run) starts a supervised process. A **grant**
gives it permission to use one buffer in one role for that run.

Input supplies bytes. Output receives the result. The diagnostic stream
receives messages. Each destination has its own completion state, so a
failed copy can still leave a complete explanation.
[Pass a result to a second program](/docs/copy-and-count/) without
moving the bytes back to the host.

## BREAK and suspension

**BREAK** is a serial line signal. At the prompt it cancels both drafts.
During a supervised run it can suspend the process. Its buffers stay
in use while you [inspect the saved registers](/docs/commands/#regs).
You can [resume a safe run](/docs/commands/#cont) or
[end it](/docs/commands/#abort).

## Giving up the machine

What if you want to try a replacement for the monitor itself?
[`GO`](/docs/commands/#go) hands privileged control to a scratch address.
The monitor gives up control. **There is no promised return or BREAK
recovery.** Only try this in the disposable guest.

## Self-hosting

Today the host still builds the system. The
[Stage 0 goal](https://github.com/Mega-DOS/MD-Design/blob/main/docs/first-run-review.md#what-stage-0-needs)
is to replace the tools on Mega-DOS and use them to build the first DOS
workstation. Stage 1 asks that workstation to rebuild and boot the full
base system twice, offline.
