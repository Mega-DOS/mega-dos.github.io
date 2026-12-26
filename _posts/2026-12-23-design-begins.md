---
topic: Design
tags: [Self-hosting, Boot process]
description: Can a small computer rebuild its own operating system and tools, then boot the result?
title: Design work begins on Mega-DOS
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Can a computer with 16 MiB of RAM and no swap rebuild its own operating
system and tools, then boot the result?

That’s one of the tests we’ve set ourselves as we begin designing Mega-DOS.
The compiler has to fit in memory alongside the system it’s rebuilding.
And when the machine restarts, we need a way to tell whether it actually
booted the new build or quietly fell back to the old one.

We’ve published our [first design drafts](https://github.com/Mega-DOS/MD-Design).
The goal is to trace a full run from the first disk read through that
first rebuild while the design is still easy to change.

[What would convince you that the machine booted its own work?](https://github.com/Mega-DOS/MD-Design/issues/26)
Leave a comment there, or [browse the other design questions](https://github.com/Mega-DOS/MD-Design/issues).
If you spot a way the system could pass a test while doing the wrong thing,
we’d especially like to hear it.
