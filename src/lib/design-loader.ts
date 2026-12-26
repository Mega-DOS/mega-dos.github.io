// Mega-DOS contributors and OpenAI Codex. Everything in a build comes from one committed tree.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { load } from 'cheerio'
import type { Loader } from 'astro/loaders'

const repo = 'https://github.com/Mega-DOS/MD-Design'
const root = resolve(
  process.env.MD_DESIGN ||
    (existsSync('../MD-Design') ? '../MD-Design' : homedir() + '/Developer/MD-Design'),
)
function git(...args: string[]) {
  return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8' }).trimEnd()
}

// Only numbered documents become local pages. Other files stay at this Git revision.
export function resolveTarget(
  raw: string,
  from: string,
  routes: Map<string, string>,
  revision: string,
  asset = false,
) {
  if (raw.startsWith(repo + '/blob/main/')) raw = raw.slice((repo + '/blob/main').length)
  if (/^(#|\/\/|[a-z][a-z\d+.-]*:)/i.test(raw)) return raw
  const url = new URL(raw, 'https://source.invalid/' + from)
  const path = url.pathname.slice(1)
  const suffix = url.search + url.hash
  const local = routes.get(path)
  if (local) return local + suffix
  if (/^docs\/(specs|adr)\/\d+.*\.md$/.test(path))
    throw Error('Missing design target in ' + from + ': ' + raw)
  return repo + (asset ? '/raw/' : '/blob/') + revision + '/' + path + suffix
}

export const designLoader: Loader = {
  name: 'md-design',
  async load({ store, renderMarkdown, parseData, logger }) {
    const revision = git('rev-parse', 'HEAD')
    const show = (path: string) => git('show', revision + ':' + path)
    const routes = new Map<string, string>()
    const entries: Array<{
      folder: string
      number: string
      id: string
      path: string
      url: string
    }> = []
    for (const folder of ['specs', 'adr']) {
      const paths = git('ls-tree', '-r', '--name-only', revision, 'docs/' + folder)
        .split('\n')
        .filter((path) => path.endsWith('.md') && !path.endsWith('/README.md'))
      if (!paths.length) throw Error('No ' + folder + ' in MD-Design')
      for (const path of paths) {
        const number = path.match(/\/(\d+)-[^/]+\.md$/)?.[1]
        if (!number) throw Error('Expected numbered design document: ' + path)
        const id = folder + '/' + number
        const url = '/design/' + id + '/'
        if (entries.some((e) => e.id === id)) throw Error('Duplicate design route ' + url)
        routes.set(path, url)
        entries.push({ folder, number, id, path, url })
      }
    }

    const readme = load((await renderMarkdown(show('README.md'))).html)
    const questions = new Map<string, string>()
    readme('tr').each((_, tr) => {
      const cells = readme(tr).find('td')
      const key = cells.first().find('a[href^="docs/specs/"]').attr('href')
      if (key && cells.length === 3) questions.set(key, cells.eq(1).text())
    })

    store.clear()
    for (const { path, id, folder, number, url } of entries) {
      const $ = load((await renderMarkdown(show(path))).html, null, false)
      const h1 = $('h1').first()
      const heading = h1.text().replace(/^\d+\s*·\s*/, '')
      const headingId = h1.attr('id')
      if (!heading || !headingId) throw Error('Missing title in ' + path)
      h1.remove()
      $('a[name]').each((_, a) => {
        if (!$(a).attr('id')) $(a).attr('id', $(a).attr('name')!)
      })
      for (const attr of ['href', 'src']) {
        $(attr === 'href' ? 'a[href]' : 'img[src]').each((_, node) => {
          $(node).attr(
            attr,
            resolveTarget($(node).attr(attr)!, path, routes, revision, attr === 'src'),
          )
        })
      }
      const paragraphs = $('p')
        .toArray()
        .map((p) => $(p).text().replace(/\s+/g, ' ').trim())
        .filter((p) => !/^(Co-authored|Draft for review|Opening draft|Design direction)/.test(p))
      const text = (paragraphs.find((p) => p.length > 60) || paragraphs[0] || heading).replace(
        /^Accepted\.\s*/,
        '',
      )
      const summary =
        text.match(/^.{50,165}?[.!?](?=\s|$)/)?.[0] ??
        (text.length <= 170 ? text : text.slice(0, 166).replace(/\s+\S*$/, '') + '…')
      const kind = folder === 'specs' ? 'Spec' : 'ADR'
      const data = await parseData({
        id,
        data: {
          revision,
          kind,
          number,
          url,
          heading,
          headingId,
          title: kind + ' ' + number + ' · ' + heading,
          description: questions.get(path) || summary,
          source: repo + '/blob/' + revision + '/' + path,
          modified: git('log', '-1', '--format=%cI', revision, '--', path),
          toc: $('h2[id]')
            .toArray()
            .map((h) => ({ id: $(h).attr('id')!, label: $(h).text() })),
        },
      })
      store.set({ id, data, rendered: { html: $.html() } })
    }
    logger.info(entries.length + ' documents from ' + revision.slice(0, 7))
  },
}
