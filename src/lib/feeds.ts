// These paths already had IDs when we moved to mega-dos.dev. Keep that set
// frozen so readers recognise earlier entries, even when a post gains a tag.
const originalPaths = new Set([
  '/feed.xml',
  '/docs/feed.xml',
  '/blog/topics/design/feed.xml',
  '/blog/topics/stage-0/feed.xml',
  '/blog/topics/the-meta/feed.xml',
  '/blog/tags/boot-process/feed.xml',
  '/blog/tags/computing-history/feed.xml',
  '/blog/tags/monitor/feed.xml',
  '/blog/tags/personal-computing/feed.xml',
  '/blog/tags/self-hosting/feed.xml',
  '/blog/but-why-tho/',
  '/blog/design-begins/',
  '/blog/dos-mode/',
  '/docs/commands/',
  '/docs/inspect-the-boot-image/',
  '/docs/quick-start/',
  '/docs/stage-0/',
])

// Atom entry IDs omit the trailing slash that appears in RSS GUIDs.
export function feedId(path: string, site: URL | string, rss = false) {
  const id = new URL(path, originalPaths.has(path) ? 'https://mega-dos.github.io' : site).href
  return rss ? id : id.replace(/\/$/, '')
}

export function xml(text: string) {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
type Entry = {
  url: string
  title: string
  author: string
  description: string
  date: Date
  last_modified_at?: Date
  html: string
  tags?: string[]
  image?: string
}
export interface Feed {
  path: string
  title: string
  home: string
  description: string
  entries: Entry[]
}
function time(date: Date) {
  return date.toISOString().replace('.000Z', '+00:00')
}
function atomEntry(entry: Entry, site: URL) {
  const url = new URL(entry.url, site).href
  const art = entry.image && xml(new URL(entry.image, site).href)
  return [
    '<entry>',
    '<id>' + xml(feedId(entry.url, site)) + '</id>',
    '<title>' + xml(entry.title) + '</title>',
    '<link rel="alternate" type="text/html" href="' + xml(url) + '"/>',
    '<published>' + time(entry.date) + '</published>',
    '<updated>' + time(entry.last_modified_at ?? entry.date) + '</updated>',
    '<author><name>' + xml(entry.author) + '</name></author>',
    ...(entry.tags ?? []).map((tag) => '<category term="' + xml(tag) + '"/>'),
    ...(art
      ? [
          '<media:thumbnail url="' + art + '"/>',
          '<media:content medium="image" url="' + art + '"/>',
        ]
      : []),
    '<summary>' + xml(entry.description) + '</summary>',
    '<content type="html" xml:base="' + xml(url) + '">' + xml(entry.html.trim()) + '</content>',
    '</entry>',
  ].join('\n')
}
function rssEntry(entry: Entry, site: URL) {
  const link = xml(new URL(entry.url, site).href)
  return [
    '<item>',
    '<title>' + xml(entry.title) + '</title>',
    '<link>' + link + '</link>',
    '<guid isPermaLink="false">' + xml(feedId(entry.url, site, true)) + '</guid>',
    '<dc:creator>' + xml(entry.author) + '</dc:creator>',
    ...(entry.tags ?? []).map((tag) => '<category>' + xml(tag) + '</category>'),
    '<pubDate>' + entry.date.toUTCString().replace('GMT', '+0000') + '</pubDate>',
    '<description>' + xml(entry.description) + '</description>',
    '</item>',
  ].join('\n')
}

export function serializeFeed(feed: Feed, site: URL, author: string) {
  const url = xml(new URL(feed.path, site).href)
  const home = xml(new URL(feed.home, site).href)
  const title = '<title>' + xml(feed.title) + '</title>'
  const entries = feed.entries.slice(0, 10)
  const header = '<?xml version="1.0" encoding="UTF-8"?>'
  const description = xml(feed.description)
  if (feed.path.endsWith('/rss.xml')) {
    return [
      header,
      '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
      '<channel>',
      title,
      '<link>' + home + '</link>',
      '<atom:link rel="self" type="application/rss+xml" href="' + url + '"/>',
      '<description>' + description + '</description>',
      '<language>en</language>',
      ...entries.map((item) => rssEntry(item, site)),
      '</channel></rss>',
    ].join('\n')
  }
  return [
    header,
    '<feed xmlns="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/" xml:lang="en">',
    '<id>' + xml(feedId(feed.path, site)) + '</id>',
    title,
    '<subtitle>' + description + '</subtitle>',
    '<link rel="self" type="application/atom+xml" href="' + url + '"/>',
    '<link rel="alternate" type="text/html" href="' + home + '"/>',
    '<updated>' + time(new Date()) + '</updated>',
    '<author><name>' + xml(author) + '</name></author>',
    ...entries.map((item) => atomEntry(item, site)),
    '</feed>',
  ].join('\n')
}
