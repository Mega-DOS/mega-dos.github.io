// Both formats share one ordered list. Keep the Atom IDs from Jekyll even though
// canonical article links and RSS permalinks end with a slash.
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
    '<id>' + xml(url.replace(/\/$/, '')) + '</id>',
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
    '<guid>' + link + '</guid>',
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
    '<id>' + url + '</id>',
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
