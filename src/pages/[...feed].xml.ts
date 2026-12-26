import type { APIRoute } from 'astro'
import { blog, manual, siteName, siteDescription, siteAuthor } from '../lib/content'
import { serializeFeed, type Feed } from '../lib/feeds'

export async function getStaticPaths() {
  const { posts, archives } = await blog()
  const docs = (await manual()).sort(
    (a, b) => b.date.valueOf() - a.date.valueOf() || b.slug.localeCompare(a.slug),
  )
  const feeds: Feed[] = [
    { path: '/feed.xml', title: siteName, description: siteDescription, home: '/', entries: posts },
    {
      path: '/docs/feed.xml',
      title: siteName + ' | Manual',
      description: siteDescription,
      home: '/',
      entries: docs,
    },
    {
      path: '/rss.xml',
      title: siteName + ' development blog',
      description: siteDescription,
      home: '/blog/',
      entries: posts,
    },
  ]
  for (const group of archives) {
    for (const file of ['feed.xml', 'rss.xml']) {
      feeds.push({
        path: group.url + file,
        title: siteName + ' · ' + group.title,
        description: group.description,
        home: group.url,
        entries: group.posts,
      })
    }
  }
  return feeds.map((feed) => ({ params: { feed: feed.path.slice(1, -4) }, props: { feed } }))
}

export const GET: APIRoute<{ feed: Feed }> = ({ site, props: { feed } }) => {
  const format = feed.path.endsWith('/rss.xml') ? 'rss' : 'atom'
  return new Response(serializeFeed(feed, site!, siteAuthor), {
    headers: { 'Content-Type': 'application/' + format + '+xml; charset=utf-8' },
  })
}
