---
title: Monitor commands
seo_description: Find syntax and results for Mega-DOS monitor commands, including memory inspection, serial file transfers and running a program.
description: Look up syntax, arguments and results.
group: Reference
order: 40
icon: folder
featured: true
date: 2026-12-25
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

The [machine monitor](/docs/stage-0/#machine-monitor)
accepts up to 79 printable ASCII characters per line. Case does not matter.
Square brackets mark optional arguments. Omit the brackets when typing.

Jump to [machine state](#machine-state), [memory](#memory),
[transfers](#transfers), [programs](#programs) or [disk and tests](#disk-and-tests).

## Machine state

### HELP

`HELP` lists the commands available at the [monitor prompt](/docs/stage-0/#machine-monitor).

### STATUS

`STATUS` reports memory, the scratch address range, interrupts and storage
state on the [reference machine](/docs/stage-0/#reference-machine).

### MAP

`MAP` prints the [guest](/docs/stage-0/#reference-machine) disk identifier, boot paths and final firmware memory map.

### REGS

`REGS` displays the suspended program’s registers. When no program is suspended,
it samples the [monitor](/docs/stage-0/#machine-monitor) instead.

## Memory

### CREATE

`CREATE name size` reserves an empty [monitor buffer](/docs/stage-0/#monitor-buffer).
Use decimal bytes, `K` for KiB or `M` for MiB. Names start with a letter
and allow letters, digits, dots, underscores and hyphens up to 16 characters.

### PUT

`PUT name hexbytes` fills an empty [buffer](/docs/stage-0/#monitor-buffer) from pairs of hex digits.
Use `-` for zero bytes. Invalid input leaves the buffer empty.

### BUFFERS

`BUFFERS` lists [buffer](/docs/stage-0/#monitor-buffer) names, lengths, capacities and states, followed by free space.

### EXAM

`EXAM name offset` displays up to 64 bytes of a [buffer](/docs/stage-0/#monitor-buffer)
in hex and ASCII. `EXAM address` reads physical scratch instead.
Both positions are hexadecimal. A read stops at the end of available data.

### PEEK

`PEEK name offset` reads one byte of a [buffer](/docs/stage-0/#monitor-buffer).
`PEEK address` reads one byte of physical scratch. Both positions are hexadecimal.
An offset at or beyond the length returns `Outside buffer length`.

### POKE

`POKE address byte` writes one byte to the [monitor’s](/docs/stage-0/#machine-monitor)
scratch page. Use hex for both arguments. Only the range printed by [STATUS](#status) is accepted.

### DROP

`DROP name` erases and releases a [buffer](/docs/stage-0/#monitor-buffer).
The monitor refuses to drop a buffer in use.

## Transfers

Use the [host file commands](https://github.com/Mega-DOS/MD-Core/blob/main/monitor/README.md#transfer-host-files)
to drive these binary COM1 operations. The optional `FRAMES` selects numbered records.

### LOAD

`LOAD name [FRAMES]` receives bytes into an empty [buffer](/docs/stage-0/#monitor-buffer).
An interrupted upload leaves an incomplete result.

### SAVE

`SAVE name [FRAMES]` exports a complete [buffer](/docs/stage-0/#monitor-buffer).
It refuses incomplete data.

### DUMP

`DUMP name [FRAMES]` extracts the readable prefix of an incomplete
[buffer](/docs/stage-0/#monitor-buffer) for diagnosis. It stays incomplete.

## Programs

### RUN

`RUN name [- output [log]]` launches an [accepted program image](https://github.com/Mega-DOS/MD-Core/blob/main/monitor/docs/program.md#accepted-image)
from a complete [buffer](/docs/stage-0/#monitor-buffer).
The dash leaves input absent. Use separate empty buffers for output and diagnostics.
A serial BREAK can suspend execution.

### CONT

`CONT` resumes a suspended program if the [monitor](/docs/stage-0/#machine-monitor)
can restore its state safely.

### ABORT

`ABORT` terminates a suspended run and releases its private state.
The [image buffer](/docs/stage-0/#monitor-buffer) survives.

## Disk and tests

### READ

`READ block` reads one 512-byte block from the [guest’s](/docs/stage-0/#reference-machine)
matched boot disk. Use a decimal block number.

### TEST

`TEST name` runs a built-in check on the [reference machine](/docs/stage-0/#reference-machine).

| Name | Expected behavior |
| --- | --- |
| `FAIL` | Report a deliberate short write and return to the prompt. |
| `USER` | Return the ring 3 code selector. |
| `FAULT` | Report a denied user write to scratch. |
| `TIMER` | Preempt and resume a loop four times, then contain its fault. |
| `NVME` | Report controller identity and namespace geometry. |
| `DRIVERFAULT` | Stop a deliberately faulting driver and revoke its device binding. |
