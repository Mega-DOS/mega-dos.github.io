// Mega-DOS contributors and OpenAI Codex.
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from 'cheerio'
import { SaxesParser } from 'saxes'
import { groupPosts } from '../src/lib/archives.ts'
import { serializeFeed } from '../src/lib/feeds.ts'
import { resolveTarget } from '../src/lib/design-loader.ts'

const post = (n: number, topic?: string, tags: string[] = []) => ({
  url: '/blog/post-' + n + '/',
  topic,
  tags,
  date: new Date('2026-01-01'),
  title: 'Q&A ' + n,
  description: 'A & B',
  author: 'Tester',
  html: '<p>A &amp; B <strong>example</strong></p>',
})
test('separate topic and tag namespaces, optional labels, duplicate and ambiguous names', () => {
  const groups = groupPosts([post(1), post(2, 'Stage 0', ['Stage 0', 'Self-hosting'])])
  assert.deepEqual(
    groups.map((g) => g.url),
    ['/blog/topics/stage-0/', '/blog/tags/self-hosting/', '/blog/tags/stage-0/'],
  )
  assert.throws(() => groupPosts([post(1, 'Stage 0'), post(2, 'Stage-0')]), /both generate/)
  assert.throws(() => groupPosts([post(1, undefined, ['a', 'a'])]), /Repeated/)
  assert.throws(() => groupPosts([post(1), post(1)]), /Duplicate post/)
  assert.throws(() => groupPosts([post(1, '#')]), /letters or numbers/)
})
test('limit within each archive, preserve feed IDs and escape text and markup', () => {
  const posts = Array.from({ length: 25 }, (_, i) =>
    post(i, i < 12 ? 'Recent' : 'I/O & peripherals', ['Topic & tag']),
  )
  const group = groupPosts(posts).find((g) => g.name === 'I/O & peripherals')!
  const site = new URL('https://example.org')
  for (const format of ['rss', 'feed']) {
    const raw = serializeFeed(
      {
        path: group.url + format + '.xml',
        entries: group.posts,
        title: group.title,
        description: group.description,
        home: group.url,
      },
      site,
      'Tester',
    )
    new SaxesParser({ xmlns: true }).write(raw).close()
    const $ = load(raw, { xml: true })
    assert.equal($('item,entry').length, 10)
    assert.equal($('entry > title,item > title').last().text(), 'Q&A 21')
    if (format === 'feed') {
      assert.equal($('entry > id').first().text(), 'https://example.org/blog/post-12')
      assert.equal($('content').first().text(), posts[12].html)
      assert.equal($('entry category').first().attr('term'), 'Topic & tag')
    } else {
      assert.equal($('guid').first().text(), 'https://example.org/blog/post-12/')
      assert.equal($('item description').first().text(), 'A & B')
      assert.equal($('content').length, 0)
    }
  }
})
test('design targets stay on-site or link to one exact revision', () => {
  const base = 'https://github.com/Mega-DOS/MD-Design'
  const routes = new Map([['docs/adr/0002-example.md', '/design/adr/0002/']])
  const target = (s: string, asset = false) =>
    resolveTarget(s, 'docs/specs/01-intro.md', routes, 'abc123', asset)
  assert.equal(target('../adr/0002-example.md?q=1#here'), '/design/adr/0002/?q=1#here')
  assert.equal(target(base + '/blob/main/docs/adr/0002-example.md'), '/design/adr/0002/')
  assert.equal(target('../../GLOSSARY.md#term'), base + '/blob/abc123/GLOSSARY.md#term')
  assert.equal(target('figure.png', true), base + '/raw/abc123/docs/specs/figure.png')
  assert.equal(target('#heading'), '#heading')
  assert.equal(target('https://example.org/'), 'https://example.org/')
  assert.throws(() => target('02-missing.md'), /Missing design target/)
})
