---
title: See the guest screen
description: Capture the Q35 prompt or type on the emulated keyboard.
group: Quick start
order: 12
date: 2026-12-26
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

See the [monitor](/docs/stage-0/#machine-monitor) draw its own prompt.
Use the [Q35 setup](/docs/quick-start/#prepare-the-host) and a disposable
guest. Pick one of the following sessions.

## Capture a prompt without opening a window

From MD-Core, start the [framebuffer](/docs/stage-0/#where-the-devices-are)
session.

```sh
make display
```

Wait for the star in the terminal. Open `.build/live.png`. Now enter the
[help command](/docs/commands/#help) at the star.

```text
HELP
```

Reopen the image. You should see the command, the list and a fresh cursor.
Type [`:quit`](/docs/host-controls/#quit) in the terminal to close QEMU.

## Type on the guest keyboard

On a graphical desktop, check the
[window requirements](https://github.com/Mega-DOS/MD-Core/blob/main/tools/docs/README.md#how-to-try-the-keyboard).
This command opens a guest window.

```sh
make keyboard
```

Click the guest window, type **HEL** and leave it unfinished. In the host terminal,
ask for [machine state](/docs/commands/#status).

```text
STATUS
```

Return to the guest window and type **P** followed by Return. Both
consoles should show the command list. Close the window to end the session.
