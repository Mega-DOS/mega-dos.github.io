import type { APIRoute } from 'astro'
import { blog, manual, design, iso } from '../lib/content'
import { xml } from '../lib/feeds'

export const GET: APIRoute = async ({ site }) => {
  const { posts, archives } = await blog()
  const paths = new Map<string, string | undefined>()
  for (const path of [
    '/',
    '/blog/',
    '/blog/topics/',
    '/blog/tags/',
    '/docs/',
    '/design/',
    '/feeds/',
  ])
    paths.set(path, undefined)
  for (const group of archives) paths.set(group.url, undefined)
  for (const doc of [...posts, ...(await manual())])
    paths.set(doc.url, iso(doc.last_modified_at ?? doc.date))
  for (const doc of await design()) paths.set(doc.url, iso(doc.modified))
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ]
  for (const [url, modified] of paths) {
    body.push(
      '<url><loc>' +
        xml(new URL(url, site).href) +
        '</loc>' +
        (modified ? '<lastmod>' + modified + '</lastmod>' : '') +
        '</url>',
    )
  }
  return new Response(body.join('\n') + '\n</urlset>\n', {
    headers: { 'Content-Type': 'application/xml' },
  })
}
