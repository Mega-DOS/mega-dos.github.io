---
title: Inspect the boot image
seo_description: Send the Mega-DOS boot image to a QEMU guest and use EXAM to find its DOS stub and the last byte of an interrupted transfer.
description: Read a file from guest RAM, byte by byte.
group: Guides
order: 30
icon: disk
featured: true
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Find a message in the file that booted Mega-DOS and compare it with a
transfer interrupted after the first record. Start with the
[quick start setup](/docs/quick-start/#prepare-the-host).
The demonstration creates its own [monitor buffers](/docs/stage-0/#monitor-buffer).

## Send the image

In the MD-Core directory, start the transfer demonstration.

```sh
make artifacts Q35_ARGS=--serial
```

Wait for the inventory and the star. Find `BOOT` marked `COMPLETE` and
`CUT` marked `INCOMPLETE`. Both belong to this guest.

## Read the message

Enter this line at the star. [`EXAM`](/docs/commands/#exam)
takes an offset in hexadecimal.

```text
EXAM BOOT 40
```

Look at the characters between the vertical bars. Read from the last two
letters of the first row through the fourth row. On the
[build shown on the blog](/blog/dos-mode/), they spell
“This program cannot be run in DOS mode.”

## Find the end of an interrupted upload

Enter the following commands one at a time.

```text
EXAM CUT FF0
EXAM CUT 1000
```

[The first read](/docs/commands/#exam) returns sixteen bytes, from `F0` through `FF`.
The second reports `Outside buffer length`. Only 4,096 bytes arrived,
so offset `1000` hex is already past the last byte. Type [`:quit`](/docs/host-controls/#quit) to exit.
