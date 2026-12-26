// Inspect the public files without depending on Astro's internal data store.
// Mega-DOS contributors and OpenAI Codex.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { load } from 'cheerio'
import { SaxesParser } from 'saxes'
import { renderCards } from './cards.mjs'
import { feedId } from '../src/lib/feeds.ts'

const read = (path) => readFileSync('dist' + path, 'utf8')
const files = globSync('**/*.html', { cwd: 'dist' })
assert(files.length, 'Build the website with pnpm build first')
const pages = new Map(
  files.map((file) => ['/' + file.replace(/index\.html$/, ''), load(read('/' + file))]),
)
const page = (path) => {
  assert(pages.has(path), 'Missing page ' + path)
  return pages.get(path)
}
const origin = new URL(page('/')('link[rel=canonical]').attr('href')).origin
const values = ($, selector, key = 'href') =>
  $(selector)
    .toArray()
    .map((el) => $(el).attr(key))
const sorted = (items) => [...items].sort()
const inventory = new Set()
const cards = []
const index = JSON.parse(read('/search.json'))
const byURL = new Map(index.map((item) => [item.url, item]))
const articles = []
const feeds = new Map()

function checkLink(from, raw) {
  const url = new URL(raw, origin + from)
  if (url.origin !== origin) return
  const path = decodeURIComponent(url.pathname)
  if (!pages.has(path)) {
    assert(existsSync('dist' + path) && !path.endsWith('/'), from + ' links to missing ' + raw)
    return
  }
  if (url.hash)
    assert(
      values(page(path), '[id]', 'id').includes(decodeURIComponent(url.hash.slice(1))),
      from + ' links to missing ' + raw,
    )
}

function checkMeta(path, $) {
  const meta = Object.fromEntries(
    $('meta[content]')
      .toArray()
      .map((node) => [$(node).attr('name') ?? $(node).attr('property'), $(node).attr('content')]),
  )
  const schema = JSON.parse($('script[type="application/ld+json"]').text())
  const { image, name, description } = schema
  for (const url of [schema.url, meta['og:url']]) assert.equal(url, origin + path, path)
  for (const key of ['twitter:title', 'og:title']) assert.equal(meta[key], $('title').text(), path)
  for (const key of ['description', 'twitter:description', 'og:description'])
    assert.equal(meta[key], description, path)
  assert(description && meta['og:image:alt'], path)
  assert.equal(meta['twitter:image:alt'], meta['og:image:alt'])
  assert.equal(meta['twitter:card'], 'summary_large_image')
  assert.deepEqual(
    ['width', 'height', 'type'].map((k) => meta['og:image:' + k]),
    ['1200', '630', 'image/png'],
  )
  assert(
    image.startsWith(origin + '/assets/cards/') &&
      /\/[0-9a-f]{16}\.png$/.test(new URL(image).pathname),
    path,
  )
  assert.equal(meta['og:image'], image)
  assert.equal(meta['twitter:image'], image)
  const artwork = $('meta[property="og:image"]').attr('data-artwork')
  if (artwork)
    assert(
      artwork.startsWith('/assets/') && existsSync('dist' + artwork),
      'Missing art for ' + path,
    )
  const hero = $('.post-hero')
  if (hero.length) assert(hero.attr('src') === artwork && hero.attr('alt')?.trim(), path)
  const home = path === '/'
  if (home) {
    assert.equal($('title').text(), name + ' · ' + schema.headline)
    assert(
      $('.pitch')
        .text()
        .trim()
        .startsWith(schema.headline + '.'),
    )
  }
  cards.push({
    path: 'dist' + new URL(image).pathname,
    artwork,
    home,
    hero: !!hero.length,
    title: home ? schema.headline : name.replace(/^(Spec|ADR) \d+ · /, ''),
    label: home ? 'Stage 0 / In development' : (meta['article:section'] ?? 'Project'),
  })
  if (['BlogPosting', 'TechArticle'].includes(schema['@type'])) {
    articles.push(path)
    const item = byURL.get(path)
    assert(item?.title === name && item.section && item.text.trim(), 'Invalid search entry ' + path)
    if (schema['@type'] === 'BlogPosting') {
      assert.deepEqual(item.tags ?? [], schema.keywords ?? [], path)
      assert.deepEqual(item.tags ?? [], values($, 'meta[property="article:tag"]', 'content'), path)
      assert.equal(item.topic, $('header .topic').text() || undefined, path)
    }
  }
}

for (const [path, $] of pages) {
  assert.equal($('main h1').length, 1, path)
  assert.equal($('link[rel=canonical]').attr('href'), origin + path, path)
  if (path === '/404.html') assert($('meta[name=robots][content=noindex]').length)
  else checkMeta(path, $)
  const ids = values($, '[id]', 'id')
  assert.equal(new Set(ids).size, ids.length, 'Duplicate IDs at ' + path)
  inventory.add(path)
  for (const id of values($, 'h1[id],h2[id],h3[id],h4[id],h5[id],h6[id],section[id]', 'id'))
    inventory.add(path + '#' + id)
  for (const key of ['href', 'src', 'data-index'])
    for (const url of values($, '[' + key + ']', key)) checkLink(path, url)
}
assert.deepEqual(sorted(index.map((item) => item.url)), sorted(articles), 'Search inventory')
assert.equal(new Set(cards.map((c) => c.path)).size, cards.length, 'Duplicate share cards')

function xml(path) {
  const raw = read(path)
  new SaxesParser({ xmlns: true, fileName: path }).write(raw).close()
  return load(raw, { xml: true })
}
assert.deepEqual(
  sorted(
    xml('/sitemap.xml')('loc')
      .toArray()
      .map((el) => el.children[0].data),
  ),
  sorted([...pages.keys()].filter((path) => path !== '/404.html').map((p) => origin + p)),
  'Sitemap',
)
const members = ($) => values($, '.post-row h2 a')
const posts = members(page('/blog/'))
assert.deepEqual(sorted(posts), sorted(index.filter((i) => i.section === 'Blog').map((i) => i.url)))
const dated = (path) => Date.parse(page(path)('article time').first().attr('datetime'))
const docs = index
  .filter((i) => i.section === 'Documentation')
  .map((i) => i.url)
  .sort((a, b) => dated(b) - dated(a) || b.localeCompare(a))
feeds.set('/feed.xml', posts)
feeds.set('/rss.xml', posts)
feeds.set('/docs/feed.xml', docs)
for (const [i, url] of posts.entries())
  if (i) assert(dated(posts[i - 1]) >= dated(url), 'Blog order')
for (const dir of ['tags', 'topics']) {
  const root = '/blog/' + dir + '/'
  const names = (url) =>
    dir === 'tags' ? (byURL.get(url).tags ?? []) : [byURL.get(url).topic].filter(Boolean)
  const all = [...new Set(posts.flatMap(names))].sort((a, b) => a.localeCompare(b, 'en'))
  const $ = page(root)
  const routes = new Map()
  for (const a of $('.archive-index a')) {
    const name = $(a).find('span').text()
    const url = $(a).attr('href')
    assert(url.startsWith(root), url)
    routes.set(name, url)
    const group = posts.filter((path) => names(path).includes(name))
    assert.equal(
      $(a).find('small').text().trim(),
      group.length + (group.length === 1 ? ' post' : ' posts'),
      url,
    )
    const archive = page(url)
    assert.deepEqual(members(archive), group, url)
    const links = [url + 'feed.xml', url + 'rss.xml']
    assert.deepEqual(values(archive, '.feed-links a'), links, url)
    assert.deepEqual(
      values(archive, 'link[rel=alternate]').slice(0, 2),
      links.map((p) => origin + p),
      url,
    )
    for (const link of links) feeds.set(link, group)
  }
  assert.deepEqual([...routes.keys()], all, root)
  if (all.length) assert(values(page('/blog/'), 'nav a').includes(root), root)
  for (const path of posts)
    assert.deepEqual(
      values(page(path), dir === 'tags' ? 'a[rel=tag]' : 'a.topic'),
      names(path).map((k) => routes.get(k)),
      path,
    )
}
assert.deepEqual(
  sorted(values(page('/feeds/'), '.feed-links a')),
  sorted(feeds.keys()),
  'Subscription directory',
)
for (const [path, entries] of feeds) {
  inventory.add(path)
  const $ = xml(path)
  const rss = path.endsWith('/rss.xml')
  const self = $('link[rel=self],atom\\:link[rel=self]')
  assert.equal(self.attr('href'), origin + path, path)
  assert.equal(self.attr('type'), rss ? 'application/rss+xml' : 'application/atom+xml', path)
  if (!rss) assert.equal($('feed > id').text(), feedId(path, origin), path)
  if (path.startsWith('/blog/')) {
    const home = path.slice(0, path.lastIndexOf('/') + 1)
    assert.equal(
      rss ? $('channel > link').text() : $('feed > link[rel=alternate]').attr('href'),
      origin + home,
      path,
    )
    assert($('channel > title,feed > title').text().includes(page(home)('h1').text()), path)
  }
  const items = $(rss ? 'item' : 'entry').toArray()
  assert.equal(items.length, Math.min(entries.length, 10), path)
  for (const [i, item] of items.entries()) {
    const e = $(item),
      url = entries[i]
    assert.equal(rss ? e.find('link').text() : e.find('link').attr('href'), origin + url, path)
    assert.equal(e.find(rss ? 'guid' : 'id').text(), feedId(url, origin, rss), path)
    assert.deepEqual(
      e
        .find('category')
        .toArray()
        .map((c) => $(c).attr('term') ?? $(c).text()),
      byURL.get(url).tags ?? [],
      path,
    )
    if (rss) assert(e.find('description').text().trim(), path)
    else {
      const body = e.find('content[type=html]').text().trim()
      assert(
        body && body === page(url)('article .prose').html().trim(),
        'Full article mismatch for ' + url + ' in ' + path,
      )
    }
  }
}

// Every command has a stable anchor, a signature and a path back to Learn.
const signatures = new Map()
function entries(url) {
  const $ = page(url)
  return $('.prose h3')
    .toArray()
    .map((h) => {
      const name = $(h).text()
      const intro = $(h).next()
      assert.equal($(h).attr('id'), name.replace(/^:/, '').toLowerCase(), url + name)
      assert(intro.find('a[href^="/docs/stage-0/#"]').length, 'No concept for ' + name)
      assert.equal(intro.find('code').first().text().split(' ')[0], name, 'Signature for ' + name)
      const forms = intro
        .find('code')
        .toArray()
        .map((c) => $(c).text())
      signatures.set(
        name,
        forms.filter((form) => form.split(' ')[0] === name),
      )
      return name
    })
}
const verbs = entries('/docs/commands/')
const controls = entries('/docs/host-controls/')
const reference = page('/docs/commands/')
const tests = reference('tbody tr td:first-child')
  .toArray()
  .map((td) => reference(td).text())
const core = process.env.MD_CORE
const source = (file) => readFileSync(core + '/' + file, 'utf8')
inventory.add('/docs/revision.txt')
if (core) {
  const head = execFileSync('git', ['-C', core, 'rev-parse', 'HEAD'], { encoding: 'utf8' })
  assert.equal(read('/docs/revision.txt'), head, 'Rebuild with the selected MD-Core revision')
  const dispatcher = source('monitor/monitor.c')
  const extract = (text, regex) => sorted(new Set(Array.from(text.matchAll(regex), (m) => m[1])))
  // PUT dispatches while splitting the line. Its bytes can include spaces.
  assert.deepEqual(
    sorted(verbs),
    extract(dispatcher, /equal\((?:op|word\[0\]), "([A-Z]+)"\)/g),
    'Command coverage',
  )
  assert.deepEqual(
    sorted(tests),
    extract(dispatcher, /equal\(op, "TEST"\) && equal\(word\[1\], "([A-Z]+)"\)/g),
    'TEST subcommands',
  )
  const files = source('tools/artifacts.py').match(/if op not in \(([^)]+)\)/)?.[1]
  assert(files, 'Host file dispatch changed')
  assert.deepEqual(
    sorted(controls),
    sorted([
      ...extract(files, /"(:[a-z]+)"/g),
      ...extract(source('tools/q35.py'), /(?:line|command) == "(:[a-z]+)"/g),
    ]),
    'Host control coverage',
  )
  // Match signatures against HELP as well as checking the verbs. HELP
  // groups binary transfers together and shows literal bytes for PUT.
  for (const name of verbs) {
    const forms = signatures.get(name)
    if (['LOAD', 'SAVE', 'DUMP'].includes(name)) {
      assert(dispatcher.includes('LOAD / SAVE / DUMP name [FRAMES]'))
      assert.deepEqual(forms, [name + ' name [FRAMES]'])
    } else if (name === 'PUT') {
      assert(dispatcher.includes('PUT name 48 31 C0'))
      assert.deepEqual(forms, ['PUT name hexbytes'])
    } else if (name !== 'TEST') {
      for (const signature of forms)
        assert(dispatcher.includes(signature), 'HELP has no signature ' + signature)
    }
  }
}
// Check manual links to the checked-out implementation. Historical commits
// and tracker discussions keep their own URLs and do not follow main.
function checkSourceLinks(url, $) {
  for (const href of values($, 'article a[href]')) {
    const match =
      /^https:\/\/github\.com\/Mega-DOS\/MD-Core(?:\/blob\/main\/([\w./-]+\.md))?(?:#([\w-]+))?$/.exec(
        href,
      )
    if (!match) continue
    const [, file = 'README.md', fragment] = match
    assert(!file.split('/').includes('..'), href)
    const markdown = source(file)
    if (!fragment) continue
    const titles = Array.from(markdown.matchAll(/^#{1,6} (.+)$/gm), ([, title]) =>
      title
        .toLowerCase()
        .replace(/[^\w -]/g, '')
        .replaceAll(' ', '-'),
    )
    assert(
      titles.includes(fragment) || markdown.includes('<a name="' + fragment + '"></a>'),
      url + ' links to missing ' + href,
    )
  }
}

// Square brackets in HELP introduce optional trailing arguments. PUT also
// permits any number of space-separated groups of whole bytes.
function checkExample(url, line) {
  const [verb, ...args] = line.trim().split(/\s+/)
  const message = url + ' invalid example ' + line
  const forms = signatures.get(verb)
  assert(forms, message)
  if (!controls.includes(verb)) assert(/^[ -~]{1,79}$/.test(line), message)
  if (verb === 'PUT') {
    const bytes = args.slice(1)
    assert(
      bytes.length && (bytes.join(' ') === '-' || bytes.every((b) => /^(?:[\da-f]{2})+$/i.test(b))),
      message,
    )
    return
  }
  assert(
    forms.some((form) => {
      const slots = form.split(' ').slice(1)
      return (
        args.length >= slots.filter((s) => !s.startsWith('[')).length && args.length <= slots.length
      )
    }),
    message,
  )
  if (verb === 'TEST') assert(tests.includes(args[0]), message)
}
const targets = core && new Set(source('Makefile').match(/^[a-z][a-z-]*(?=:)/gm))
for (const url of docs) {
  const $ = page(url)
  if (core) checkSourceLinks(url, $)
  if ($('article .eyebrow').text() === 'Reference') continue
  if ($('article .eyebrow').text() !== 'Learn')
    assert($('.prose a[href^="/docs/stage-0/#"]').length, url + ' needs a concept link')
  for (const code of $('.prose :not(pre) > code')) {
    const verb = $(code).text().split(' ')[0]
    if (verbs.includes(verb) || controls.includes(verb)) {
      const target = verb.startsWith(':') ? 'host-controls' : 'commands'
      const anchor = verb.replace(/^:/, '').toLowerCase()
      assert.equal(
        $(code).parent().attr('href'),
        '/docs/' + target + '/#' + anchor,
        url + ' ' + verb,
      )
    }
  }
  for (const el of $('.prose pre code')) {
    const block = $(el).text().trim()
    if ($(el).hasClass('language-sh')) {
      // Syntax only. Never execute commands taken from a manual page.
      execFileSync('sh', ['-n'], { input: block })
      if (targets)
        for (const [, name] of block.matchAll(/^make\s+([^\s]+)/gm))
          assert(targets.has(name), url + ' unknown Make target ' + name)
      continue
    }
    assert($(el).hasClass('language-text'), url + ' unclassified example')
    for (const line of block.split('\n')) checkExample(url, line)
  }
}
const manifest = 'scripts/urls.txt'
const historical = readFileSync(manifest, 'utf8').trim().split('\n')
for (const url of historical) checkLink('/', url)
const lines = (items) => sorted(items).join('\n') + '\n'
assert.equal(
  read('/design/urls.txt'),
  lines([...inventory].filter((p) => p.startsWith('/design/'))),
  'Design inventory',
)
const local = [...inventory].filter((p) => !/^\/design\/(specs|adr)\//.test(p))
const updated = lines(new Set([...historical, ...local]))
if (updated !== readFileSync(manifest, 'utf8')) writeFileSync(manifest, updated)
if (process.argv.includes('--cards')) await renderCards(cards, new URL(origin).hostname)
console.log(
  'Checked ' +
    pages.size +
    ' pages, ' +
    index.length +
    ' search entries, ' +
    feeds.size +
    ' feeds, sitemap and ' +
    verbs.length +
    ' monitor commands, ' +
    controls.length +
    ' host controls.',
)
