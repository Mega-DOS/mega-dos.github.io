# Mega-DOS website

GitHub Pages website for Mega-DOS.

Original website code and text are licensed under the [MIT License](LICENSE). Copyright © 2026 Mega-DOS contributors.

Third-party materials retain their own licenses and attribution notices.

The logo in `assets/mega-dos-logo.svg` comes from [MD-Design](https://github.com/Mega-DOS/MD-Design) and is offered under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) to the extent rights exist. Credit Mega-DOS contributors and indicate changes when sharing adaptations.

## Credits

OpenAI Codex co-authored the [agent instructions](AGENTS.md) and [GitHub issue workflow](docs/agents/issue-tracker.md).

## Publishing the blog

Add `_posts/YYYY-MM-DD-short-slug.md` with a unique slug. Copy the title and
author front matter from the first post and update the credits. Use plain
Markdown and link to the relevant MD-Design issue for discussion. Keep
specifications in MD-Design so readers always reach the current draft.

Pages builds main with Jekyll. Check the homepage, /blog/ and /blog/short-slug/
after publication. The homepage shows the latest three entries. Preserve
slugs when editing titles or moving hosts. Keep media in assets/blog/short-slug/
with attribution. If media starts dominating the repository, move those files
to object storage independently of the articles.

Blog and publishing guide co-authored with OpenAI Codex.
