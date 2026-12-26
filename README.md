# Mega-DOS website

[mega-dos.dev](https://mega-dos.dev/) · [Blog](https://mega-dos.dev/blog/) · [Manual](https://mega-dos.dev/docs/) · [Design](https://mega-dos.dev/design/) · [Feeds](https://mega-dos.dev/feeds/)

Write in Markdown. The [Pages workflow](.github/workflows/site.yml) builds
the site with Astro, checks links and metadata, renders social previews
and deploys a successful build of `main`. Pull requests run the same checks
without publishing. Keep specifications in [MD-Design](https://github.com/Mega-DOS/MD-Design)
and implementation details in [MD-Core](https://github.com/Mega-DOS/MD-Core).

*Website, blog, manual and publishing guide co-authored by Mega-DOS contributors and OpenAI Codex.*

## Preview a change

Use Node 24 or newer, the pnpm version in [package.json](package.json)
and a full Git checkout of MD-Design
alongside this repository or at `~/Developer/MD-Design`. For another location,
set `MD_DESIGN` to the checkout path. The output is static HTML, CSS,
images, local fonts and a small search script.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:4321](http://localhost:4321/). Edits rebuild automatically.
Use `MD_DRAFTS=1 pnpm dev` to preview unpublished posts in `_drafts/`
and posts marked `draft: true`. Production omits drafts and future posts.
This is a public repository. Keep private drafts outside Git.

## Publish a spec or architecture decision

Edit only the numbered Markdown files in [docs/specs](https://github.com/Mega-DOS/MD-Design/tree/main/docs/specs)
or [docs/adr](https://github.com/Mega-DOS/MD-Design/tree/main/docs/adr) in MD-Design.
Keep the number at the beginning of the filename and the title in the first
level-one heading. Use regular relative Markdown links. No front matter is
needed. A spec such as `02-reference-machine.md` lives at `/design/specs/02/`.
An ADR such as `0006-first-reference-machine.md` lives at `/design/adr/0006/`.

The [Astro content loader](src/lib/design-loader.ts) reads the checkout’s committed HEAD.
Restart the preview after committing in MD-Design. The importer uses
questions from the spec table in MD-Design’s README when available.
It resolves links among design pages locally. Links to the glossary,
research and other files open on GitHub at the same revision. Preserve
existing heading IDs when revising a document. The deployed [design URL list](https://mega-dos.dev/design/urls.txt)
includes its headings and is generated on each build.

At minute 23 of each hour, the workflow reads `main` in MD-Design and
MD-Core. It skips the build if both revisions match the deployed site.
Pushes to the website’s `main` and manual runs of
[Build and publish website](https://github.com/Mega-DOS/mega-dos.github.io/actions/workflows/site.yml)
on that branch rebuild immediately. Each build uses the exact commits
selected at the start. Check [the published design](https://mega-dos.dev/design/revision.txt)
and [the implementation checked against the manual](https://mega-dos.dev/docs/revision.txt).
Keep the Pages publishing source set to GitHub Actions so the importer and image renderer can run.

GitHub Pages serves `mega-dos.dev` through the repository’s custom domain
setting. The [Astro site URL](astro.config.mjs) supplies the canonical
links, sitemap, feeds and hostname printed on share cards.

## Write a post

Start in `_drafts/my-post.md` or create `_posts/YYYY-MM-DD-my-post.md`.
The filename sets the publication day in UTC and the permanent address
`/blog/my-post/`. Give every post a unique slug, starting with a letter or
digit. The directories `topics` and `tags` are reserved. A new title can keep the
same filename. Use the following front matter and replace the sample credits
with the contributors to the post.

```markdown
---
title: "A second look at the boot image"
description: "What changed when we rebuilt the monitor?"
topic: Stage 0
tags: [Boot process, Monitor]
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

Start with the first paragraph. The layout supplies the title.

## A section

Link to the [manual](/docs/) or the relevant design issue.
```

Use `topic` for one broad category beside the date. Add `tags` as a YAML
list for subjects that cross topics. Both are optional. Reuse the spelling
in the [topic directory](https://mega-dos.dev/blog/topics/) and
[tag directory](https://mega-dos.dev/blog/tags/). Each directory lists
post counts and links to newest-first archives, such as `/blog/topics/stage-0/`
and `/blog/tags/boot-process/`. Search by topic or tag name, or type
`#Monitor`. Tags appear in both feeds and the page metadata. The build
rejects distinct names that would produce the same URL.

Without a description the post list uses the first paragraph. Put media
under `public/assets/blog/my-post/` with attribution and useful alt text.
Set `image` for a share preview and feed thumbnail. Add `hero_alt` to
show the illustration above the article and fill the share card with it.
Use a wide image with the subject toward the right so the title stays legible.

```yaml
image: /assets/blog/my-post/living-room.webp
hero_alt: A home PC connected to a wall of mainframe tape drives at sunset.
```

Move large media to object storage if it begins to dominate the repository.

To publish a draft, move it to `_posts/` with the date prefix. Check the
homepage, archive and post. The homepage shows the latest three entries.
The [Atom feed](https://mega-dos.dev/feed.xml) carries full posts.
[RSS](https://mega-dos.dev/rss.xml) carries summaries.
Every topic and tag automatically gets the same two formats. Append
`feed.xml` or `rss.xml` to an archive URL, such as
[`/blog/topics/stage-0/feed.xml`](https://mega-dos.dev/blog/topics/stage-0/feed.xml).
Each feed includes the ten newest matching posts. The archive and
[feed directory](https://mega-dos.dev/feeds/) link to both formats.

Feed readers use Atom IDs and RSS GUIDs to recognise articles they’ve already
seen. The [feed writer](src/lib/feeds.ts) preserves IDs issued on the original
domain. New posts, manual pages and feeds get IDs on `mega-dos.dev` automatically.

## Add a manual page

Create `_manual/my-guide.md` for `/docs/my-guide/`. Keep the filename stable.
Set `date` to the most recent substantial revision so the
[manual feed](https://mega-dos.dev/docs/feed.xml) picks it up.
Use a unique numeric order and keep pages of a group together. The index,
sidebar and previous and next links follow this order.

```markdown
---
title: "Read a buffer"
description: "Find the last byte of a transfer."
group: Guides
order: 35
date: 2026-12-25
author: Mega-DOS contributors, co-authored with OpenAI Codex
---

State the result and link to any prerequisites.

## Read the last byte

Use [`PEEK`](/docs/commands/#peek) with a hexadecimal offset.
```

Use **Quick start** for the shortest working session, **Learn** for concepts,
**Guides** for tasks and **Reference** for command syntax. A featured page
adds `featured: true` and one of `icon: monitor`, `chip`, `disk` or `folder`.
Reserve these for homepage links. Put PC setup commands in `sh` fences and
commands entered at the monitor in `text` fences. Try both in a disposable guest.

## Link previews and search

Each public page derives its share card, Open Graph and X tags, canonical
link and JSON-LD from the same title and description. Use `seo_description`
for a longer description when the list summary is short. A post or manual
page can set `image` to a site-local path to include a screenshot on the card.
Search and the sitemap include all design pages. The blog and manual feeds
keep their original scope.

The preview server renders the HTML metadata. To generate the actual
1200 × 630 PNGs in `dist/assets/cards/`, run a production build.
The build uses headless Chromium to typeset [the card template](scripts/card.html).

```sh
pnpm exec playwright-core install chromium --only-shell
pnpm build
pnpm preview
```

## Check and publish

```sh
pnpm check
pnpm test
```

The type check includes the Markdown schemas in [content.config.ts](src/content.config.ts).
The test run exercises archive and feed handling, builds `dist/`, checks
links, fragments, canonical addresses, the search index, sitemap and feeds,
then opens the built site in headless Chromium.
Commit the updated [URL list](scripts/urls.txt) with new website pages
and headings. Imported documents have their own generated list.
Keep old heading IDs reachable with an HTML alias such as `<a id="old-id"></a>`.
Leave a forwarding page at any retired address. CI compares the command and host
references with MD-Core’s dispatchers, help text and test names. It also
checks links into MD-Core, shell syntax, Make targets and monitor examples. To include the
source checks locally, run `MD_CORE=/path/to/MD-Core pnpm test`. Otherwise
the local manual revision reads `unchecked`. Replay changed examples in
a disposable guest before publishing. The site build never runs the examples.

Preview narrow and wide screens. Try the search button or press `/`.
Search loads `/search.json` on demand. Every article is reachable with
JavaScript disabled. After publishing, check the Pages deployment, the
new page and its feed on the live site.

## License and credits

Original website code and text are licensed under the [MIT License](LICENSE).
Copyright © 2026 Mega-DOS contributors. Third-party materials retain their
own licenses and attribution notices.

- Design specifications and architecture decision records by Mega-DOS
  contributors and OpenAI Codex come from [MD-Design](https://github.com/Mega-DOS/MD-Design)
  under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The site
  adapts their layout, internal links and summaries.
- The [logo](public/assets/mega-dos-logo.svg) and [disk mark](public/assets/mega-dos-mark.svg)
  come unchanged from [MD-Design](https://github.com/Mega-DOS/MD-Design).
  Offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
  to the extent rights exist. Credit Mega-DOS contributors and indicate
  changes when sharing adaptations.
- Mega-DOS contributors and OpenAI Codex created the pixel lettering and icons.
  The [living room illustration](public/assets/blog/but-why-tho/living-room.webp)
  for “But why tho” was generated with OpenAI image generation and encoded as WebP.
  The [workstation illustration](public/assets/workstation.webp) was generated with
  OpenAI image generation and encoded as WebP. The [monitor screenshot](public/assets/blog/dos-mode/exam.png)
  is guest output from [MD-Core](https://github.com/Mega-DOS/MD-Core/tree/4ae102f3ac9f2381da4f5d666606a1975fb0475f)
  by Mega-DOS contributors, under the [MIT License](https://github.com/Mega-DOS/MD-Core/blob/main/LICENSE).
- The [reference](public/assets/manual/ovmf/reference.png) and
  [UTM](public/assets/manual/ovmf/utm.png) screens are QMP captures from
  [MD-Core on Q35](https://github.com/Mega-DOS/MD-Core/tree/f9b1cba5dadfb940a2746b9db963f6b3e91937ac)
  by Mega-DOS contributors and OpenAI Codex, under the [MIT License](https://github.com/Mega-DOS/MD-Core/blob/main/LICENSE).
- Self-hosted Latin WOFF2 files from Fontsource 6.0.0 include
  [Space Grotesk](public/assets/fonts/space-grotesk-license.txt) and
  [IBM Plex Mono](public/assets/fonts/ibm-plex-mono-license.txt), both under SIL OFL 1.1.
- OpenAI Codex co-authored the [agent instructions](AGENTS.md) and
  [GitHub issue workflow](docs/agents/issue-tracker.md).
