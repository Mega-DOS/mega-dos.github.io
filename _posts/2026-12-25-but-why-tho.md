---
title: “But why tho”
date: 2026-12-25 19:35:08 -0600
topic: The Meta
tags: [Personal computing, Computing history, Self-hosting]
image: /assets/blog/but-why-tho/living-room.webp
hero_alt: Bright cables run from a beige PC to a wall of mainframe tape drives in a living room at sunset.
description: We went to a great deal of trouble to give everybody a computer of their own. How did we each wind up with a time-sharing system?
seo_description: Why build Mega-DOS? We want a personal operating system you can take apart, understand and rebuild offline on a PC with 128 MiB of RAM. Come help us try.
author: Justin "cTwelve" Croonenberghs, edited with OpenAI Codex
---

I've had a running beef with system design for a long while now. Much of it stems from ancient history. Specifically, what happened when top-down Big Computing (mainframes, minicomputers, workstations, corporate networks) met the decidedly different concerns of *Low-Spec* computing, or what you and I might call *personal* computing. One of the really neat tricks of [time-sharing](https://publications.csail.mit.edu/lcs/pubs/pdf/MIT-LCS-TR-017.pdf#page=2) was that a whole bunch of people could use one very expensive computer at the same time and each get the impression they had the whole machine to themselves.

Then we figured out how to give everybody the whole machine.

And then, for Complicated Historical Reasons™, we put the time-sharing system on it.

Now, if you're running a university computing center with a mainframe to share, you have some fairly interesting problems. Who gets to use the machine? How much of it? Who pays for it? Can the entire engineering department read this file? Can the *students* write to it? What happens to everybody else's work when my first program goes into an infinite loop?

Meanwhile, off in the deliberately low-spec world that gave us the Altair, the 6502, the Apple II, the IBM PC and all those other delightful things, I could go home and crash my own computer to my heart's content.

These machines were intensely *personal*. You bought one to solve a particular problem of yours, in your own context, quite possibly with software you wrote yourself.

And then there's the curious case of the workstation. Sit down at a [Sun workstation](https://archive.computerhistory.org/resources/access/text/2013/04/102723438-05-01-acc.pdf#page=381) and you might have a very powerful Unix machine all to yourself. You might not, however, have a disk. Your files lived on a server down the hall, along with everybody else's. All those questions about the engineering department still applied.

AmigaDOS and classic Mac OS made for wonderful personal computers. Even Windows 95 managed to do some fairly amazing things given the limitations of, let's be honest, a bad architectural choice back in the 16-bit Intel world. These systems had their problems, but they didn't much get in the way.

Of course, they didn't stay little. When we embiggened those glorious tools, it was awfully convenient to adopt what the workstation people were doing. (System software is very hard!) Windows 2000 was already too much software for a personal computer, in my opinion. Microsoft tamed it remarkably well in [Windows XP](https://news.microsoft.com/source/2001/08/24/windows-xp-to-take-the-pc-to-new-heights/), which brought the home and business lines together on Windows NT. Apple got there by way of [NeXTSTEP](https://computerhistory.org/apple-at-50/) and Mac OS X.

That's the part of the history I think we tend to lose sight of. A great deal of the complexity that found its way into personal computing came along for the ride from a world with some decidedly *un-personal* computational needs. We got some very good things out of the deal, sure. I'm particularly fond of being able to crash a program without taking the rest of the machine with it. I have considerably less use for Active Directory in my living room.

So over the years I've found myself wondering how much of that multi-user machinery would simply *go away* if I started from scratch. What does it cost us to keep it? Well, pick your favorite operating system and follow a file from the moment you hit Save to the point where it's safe to turn off the machine. How far do you get before you have to go find somebody who specializes in the next bit?

I'd like to be able to follow it all the way down. And if we sat down today, gathered up all the good ideas and designed an operating system around the needs of *one person*, how much of that machinery would we put back in?

## Why Now?

I've wondered for a very long time what it would be like to design my own operating system. Of course, when I first got this particular bee in my bonnet, I wasn't a System Architect yet. I had a great deal more to learn about systems and software, some of it by having to live with my own design decisions. And, rather more to the immediate point, I didn't have a year to spare, an engineering department and a billion dollars.

I still don't. I *do* now have a robot pal named Codex, however, and it is *remarkable* what the two of us can get up to.

I think the cost of software has changed radically, almost overnight, and I don't think people quite understand that yet. Consider, for example, the cost of satisfying a little idle curiosity. Remember that program of mine that went into an infinite loop? Suppose I've got a bright idea for how to get control of the machine back. How much of an operating system do I have to write just to find out whether my idea works?

Well, [we wrote that much](https://github.com/Mega-DOS/MD-Core/blob/main/monitor/README.md#run-an-uploaded-program). We even wrote the infinite loop. Deliberately, this time. I can boot Mega-DOS in QEMU, run that program, interrupt it, examine the registers, let it go merrily on its way and interrupt it again. I can even tell you how many times it's been around the loop.

What that means for me is that I can sit down and design my own operating system and stand a real shot at actually *implementing* the damned thing.

## The Manifesto

Mega-DOS is a personal operating system. It should be small enough to understand, integrated enough to feel like one system, and capable enough to do real work. From a [DOS prompt](/design/specs/10/), you should be able to inspect the machine, edit a file, build a program and run it. If the program you want to change happens to be the operating system itself, you should have everything you need to do that, too. Offline.

What I want to recover is the spirit of DOS. Of classic Mac OS, of the venerable Amiga, of early Linux, even! I want that kind of directness and ownership on the very, very powerful machines we have today.

### Integration

Take Windows. How many ways are there to write a Windows application? How many versions of the same library do you have lying around? If you were sitting down to write the very first application for a brand-new operating system, how many of those libraries would you get around to writing?

And then there are the delightful oddities you find on a Linux box. Did you know you can typeset an entire book with [`groff`](https://www.gnu.org/software/groff/manual/groff-man-pages.pdf#page=372)? Depending on your installation, you may have fired it up the last time you read a man page.

Now, if we're shipping a typesetter anyway, by all means use it for the manual. But more fundamentally…

*Why* are we shipping a typesetter?

Well, the patent department at Bell Labs had a perfectly good answer to that one. [Dennis Ritchie tells the story](https://cs.nyu.edu/~mwalfish/classes/15fa/ref/ritchie84.pdf#page=9) of how, in 1971, the Unix folks taught `roff` to number the lines on patent applications. The Patent Office insisted on it, and the commercial system the patent department was looking at couldn't do it.

And then we got `nroff` and `troff`, and [James Clark wrote `groff` for GNU](https://www.gnu.org/software/groff/grohtml.pdf#page=2), and here we are formatting man pages. Except GNU also has [Texinfo](https://www.gnu.org/software/texinfo/manual/texinfo/texinfo.pdf#page=16), so you can read the manual on screen with `info` and, should you want to print the thing, feed the very same source to a *different* typesetting system. TeX.

Jesus Christ. How did we get from “What does this command do?” to “How would you like your book bound?” If I'm writing a book, by all means give me TeX in all its gigantic glory. If you've got a full installation of TeX Live handy, try `du -sh "$(kpsewhich -var-value=TEXMFDIST)"` sometime. Sit down first.

If I'm designing the help system for a DOS prompt, that's a thermonuclear weapon for an ant problem.

I have the same questions about compression libraries, scripting languages, multiple runtimes and all the rest. Some of it is undoubtedly necessary, but *where?* In the base system? Every time we put something in there, I want us to be able to say what you couldn't do if we left it out.

Of course, if I keep this up much longer we're going to have a wonderfully small operating system that doesn't *do* anything. So let's put something in it. I'm compiling `COPY.C` and the compiler appears to have gone off to lunch. What's it waiting for? How much memory is it using? Can I stop it? I'd like to ask those questions at the prompt. When we get around to writing a desktop, I'd like to click on the job and get the same answers.

In [the design we're working on](/design/specs/10/#inspection-and-info), the shell and the desktop can both ask the service that looks after the job. I can spend a perfectly pleasant afternoon drawing a graph of memory usage without knowing a damned thing about the innards of the compiler. For that matter, the compiler can be off in an infinite loop. It'd be a little embarrassing if we had to wait for it to come back to tell us what it was doing.

The name we've chosen for the command at the DOS prompt is `info`. Yes, I know.

I want the base system to be coherent and *lean*. We're not looking to reimplement the same kind of functionality 57 different times for the convenience of a particular user. If they want that, they can add it. The system will not do so.

### Intelligibility

Back to that Save button. Where's my file while I'm editing it? Which copy is the compiler reading? If I trip over the power cord halfway through a save, what am I going to find when I turn the machine back on?

Suppose the compiler has opened revision 7 of `COPY.C`. Halfway through the compile, I see the stupid mistake I made on line 12, fix it and hit Save again. The compiler [finishes reading revision 7](/design/specs/08/#d13--access-sharing-and-visibility). Open the file again and you get revision 8. When the compiler helpfully points out the very error I just fixed, I'd quite like to be able to say to my editor, “Show me line 12 *as the compiler saw it*.”

If I do trip over the cord during the save, I should get [all of 7 or all of 8](/design/specs/08/#d12--atomic-saves-by-default). If the machine has already told me it saved 8, I expect 8. I'll take my lumps on the unsaved work.

Now, how the hell do you arrange for that to work? There's some fairly serious machinery in [our answer to that question](/design/specs/08/). I can live with that. What I'd like is for a reasonably competent enthusiast to be able to start at the Save button, follow the thing down to the disk, see why we did it that way, decide we've done something stupid and change it.

Preferably on the machine in question.

### Single User

There's one user at a time. You could put that user's files on a network share. That's fine. We're designing around the person sitting at the machine.

Remember the engineering department? On my own machine, the answer to “Is Justin allowed to read Justin's mail?” is fairly obvious.

What the hell is my *compiler* doing reading my mail?

Suppose I ask an agent to fix a bug in `COPY.C`, run the compiler and try out the result. There's the agent, the compiler and my newly fixed (ha!) copy program. All three are running on my behalf. I haven't asked a single one of them to go anywhere near my mail.

Five minutes later I may very well use that *exact same copy program* to back up my mail. How much more trustworthy did the program get in those five minutes?

The first time around, I want `COPY` to read a test file and write another one in a scratch directory. The second time, I want it to read my mail and write a backup. In neither case have I asked it to *delete* my mail. That's the idea behind [giving a program specific grants when you run it](/design/specs/01/#j1--launch). And if it tries to scribble all over the editor's memory, I want the machine to stop it and tell me what it tried to do.

### Resource Discipline

Originally, we were going to shoot for **16 MiB of RAM**.

Why on earth would we do this?

Discipline.

The easiest way to ruin an artist's work is to give him everything he wants. Give me a machine with 64 GiB of RAM and I can come up with a perfectly reasonable excuse for every last bit of fluff I put on it.

As it happens, the firmware got first crack at the memory. In our [boot experiments](/design/adr/0006/#why-128-mib) on an emulated x86-64 PC with 64 MiB of RAM, we had less than 16 MiB free when we got to our loader. With 128 MiB we had almost 80 MiB free. Both measurements were taken before we left UEFI boot services.

So we're giving ourselves **128 MiB** from the moment we turn the machine on. I'd still like to see if we can do it in 64 MiB. We'll find out what the minimum is when we have the whole thing running.

Here's [what I'd like to be able to do](/design/specs/02/#p1--two-workloads-to-demonstrate) on that machine. I'm editing `COPY.C`. I save it, start a build and, naturally, spot a mistake the instant I hit Enter. I want to keep typing while the compiler chugs away in the background. I want to pop over to the DOS prompt, see how the build's coming along, run the version I saved and come back to the correction I haven't saved yet.

Now, suppose the compiler can cut the build time in half by keeping a bunch of parsed C headers in memory. Wonderful! Give it [whatever we can spare](/design/specs/01/#j7--optional-allocations-and-pressure). If we need that memory back, the compiler can always read the headers again. It's going to have a considerably harder time reconstructing the function I just typed and haven't saved yet. I was rather pleased with that function.

And if the compiler gets itself wedged while using every last byte we agreed to give it, where does the memory come from to [run the command that kills it](/design/specs/10/#e3--keeping-control-of-a-build)? We'd better have thought of that *before* we handed out the last byte.

You will, of course, have noticed that I've just made a fairly impassioned argument for letting the editor and the compiler share time on my personal computer. Well, there you go. That's one of the bits I'd put back in.

Then, just for grins, take the network card out of the machine. Rebuild the entire base operating system from the sources on disk. Boot it. Take away the original tools.

Do it again.

## The Immediate Future

Right now we've got a [working machine monitor](/blog/dos-mode/) on a disposable QEMU PC. You can poke around in memory, load a program, run it, interrupt it and have a look at what it was up to. The next big trick is getting [a C compiler, an assembler and a linker](/design/specs/09/) running on the thing and using them to build their own replacements. We've got quite a ways to go.

## Volunteers Wanted

If this sounds like your idea of a good time, I'd love some help. In fact, if you've never so much as booted Mega-DOS, you're particularly well qualified for a job I can't do anymore. You can [read the instructions](/docs/quick-start/) for the first time.

Give it a go in QEMU. See if you can get the machine to say `HELLO`. If you get stuck, please, *please* [tell us where](https://github.com/Mega-DOS/mega-dos.github.io/issues), even if you eventually figure it out. “Between these two sentences I spent three hours figuring out where to put the firmware” is an extraordinarily useful bug report.

If you write C, we'd like a [build check for x86-64 and AArch64](https://github.com/Mega-DOS/MD-Core/issues/25). I'd like to find out the minute somebody slips an x86 assumption into a perfectly innocent little routine for drawing letters on the screen. You can help with that one without owning an Arm machine.

If you'd sooner pick apart the design, here's a lovely little problem. Suppose we do that second build and the new system is byte-for-byte identical to the old one. [How do we prove we actually booted the new one?](https://github.com/Mega-DOS/MD-Design/issues/26) If either of those problems tickles your fancy, leave a comment on the issue with what you'd like to try.

And there's something I'd like to ask everybody. What could you do with your first personal computer that you'd have a hell of a time figuring out how to do on the one you own today? [Tell us over in MD-Design](https://github.com/Mega-DOS/MD-Design/issues). When we get around to designing the desktop and the software that goes with it, we'll be listening.

First major test case: get Doom running.
