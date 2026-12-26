import { blog, manual, design, plain } from '../lib/content'
export async function GET() {
  const { posts } = await blog()
  const docs = await manual()
  const imported = await design()
  return Response.json([
    ...posts.map(({ title, url, tags, topic, html }) => ({
      title,
      url,
      section: 'Blog',
      tags: tags.length ? tags : undefined,
      topic,
      text: plain(html),
    })),
    ...docs.map(({ title, url, html }) => ({
      title,
      url,
      section: 'Documentation',
      text: plain(html),
    })),
    ...imported.map(({ title, url, html }) => ({
      title,
      url,
      section: 'Design',
      text: plain(html),
    })),
  ])
}
