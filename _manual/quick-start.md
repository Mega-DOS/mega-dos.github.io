---
title: Boot the monitor
seo_description: Boot Mega-DOS on a disposable QEMU PC, reach the serial prompt, and write and inspect five bytes in a monitor buffer.
description: Get to your first prompt in QEMU.
group: Quick start
order: 10
icon: monitor
featured: true
date: 2026-12-25
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Boot a disposable virtual PC and get a reply from Mega-DOS over its serial port.
**Use QEMU only. Keep this development image off physical hardware.**

## Prepare the host

On a POSIX host with Git, fetch the implementation.

```sh
git clone https://github.com/Mega-DOS/MD-Core.git
cd MD-Core
```

Follow [MD-Core’s host setup](https://github.com/Mega-DOS/MD-Core#run-the-monitor)
for the compiler, linker, QEMU and the two pinned OVMF firmware files.
Place the firmware files in `.build/firmware/` as described there.

## Start the guest

From the root of MD-Core, run the following command.

```sh
make run
```

The startup check deliberately triggers VT-d permission errors. Wait for
`MEGA-DOS MACHINE MONITOR` and a star (`*`). If the machine stops before the
star, compare your setup with the [boot checks](https://github.com/Mega-DOS/MD-Core/blob/main/tools/docs/README.md).

## Check the prompt

Enter each line separately. Omit the star.

```text
HELP
TEST FAIL
HELP
```

You should get a [command list](/docs/commands/),
`FAIL  expected test failure`, then the list again.

## Read five bytes back

Create a buffer and put the five ASCII letters of `HELLO` in it.

```text
CREATE NOTE 4K
PUT NOTE 48454C4C4F
EXAM NOTE 0
BUFFERS
PEEK NOTE 4
PEEK NOTE 5
DROP NOTE
```

Look for `HELLO` on the right and a length of 5 beside `NOTE`. The
[last byte](/docs/commands/#peek) is `4F` at offset 4.
The next read reports `Outside buffer length`. The final command releases
the [buffer](/docs/stage-0/#monitor-buffer).

Type `:quit` to close QEMU. The next boot starts fresh.
