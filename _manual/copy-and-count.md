---
title: Copy five bytes and count them
description: Run two programs on the same bytes without a trip back to the host.
group: Guides
order: 32
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Use one program’s output as the next program’s input. Start with
[Q35 set up](/docs/quick-start/#prepare-the-host) and read about
[monitor buffers](/docs/stage-0/#monitor-buffer) and
[stream grants](/docs/stage-0/#programs-and-streams).

## Build and boot

In MD-Core, build the two programs. Then start a fresh guest.

```sh
make programs
make run
```

## Load the programs

Enter these lines in the terminal. [`CREATE`](/docs/commands/#create)
reserves space in the guest. [`:load`](/docs/host-controls/#load)
reads the executable from the host.

```text
CREATE COPY 4K
:load COPY .build/copy.exe
CREATE COUNT 4K
:load COUNT .build/count.exe
```

## Copy the bytes

[`PUT`](/docs/commands/#put) accepts the five bytes in hex. Give the
first [`RUN`](/docs/commands/#run) a source, an output and a separate
diagnostic buffer.

```text
CREATE SOURCE 5
PUT SOURCE 00 0D 0A 1A FF
CREATE DEST 5
CREATE LOG 32
RUN COPY SOURCE DEST LOG
```

Wait for `User CS 33  exit 0` and a fresh star. The output now fills the destination exactly.

## Count the result

Use the destination as input. Inspect both results with
[`EXAM`](/docs/commands/#exam), then check their
[completion states](/docs/commands/#buffers).

```text
CREATE LENGTH 8
RUN COUNT DEST LENGTH
EXAM DEST 0
EXAM LENGTH 0
BUFFERS
```

The destination should contain `00 0D 0A 1A FF`. The length buffer
should hold one byte, `35` in hex, the ASCII digit **5**.
The log should be complete and empty. For a deliberate short write,
[continue this session in MD-Core](https://github.com/Mega-DOS/MD-Core/blob/main/programs/docs/README.md#see-a-short-write).
