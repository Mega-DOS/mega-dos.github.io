---
title: Host terminal controls
description: Send BREAK, move files over COM1 or close the guest.
group: Reference
order: 45
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Enter these commands in the [host terminal](/docs/stage-0/#machine-monitor).
Quote paths that contain spaces. Choose a fresh name for each exported
file. The host refuses to overwrite an existing file.

### :load

`:load NAME PATH` sends a regular host file to an empty
[monitor buffer](/docs/stage-0/#monitor-buffer) with [`LOAD`](/docs/commands/#load).
A file ending in `.incomplete` is refused. The host chooses the framing.

### :save

`:save NAME PATH` exports a complete [buffer](/docs/stage-0/#monitor-buffer)
using [`SAVE`](/docs/commands/#save). Only the produced bytes go into the file.

### :dump

`:dump NAME PATH` uses [`DUMP`](/docs/commands/#dump) to recover the readable
prefix of an incomplete [buffer](/docs/stage-0/#monitor-buffer).
The host adds `.incomplete` if the destination lacks that suffix.

### :break

`:break` sends a [serial BREAK](/docs/stage-0/#break-and-suspension).
At the prompt it clears both drafts. During a supervised run it requests
suspension. Recovery after [`GO`](/docs/commands/#go) is unavailable.

### :quit

`:quit` ends the disposable [guest](/docs/stage-0/#reference-machine).
The next launch starts with a fresh disk snapshot and no monitor buffers.
