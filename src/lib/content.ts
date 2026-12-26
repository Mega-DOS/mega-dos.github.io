import { getCollection, type CollectionEntry } from 'astro:content'
import { load } from 'cheerio'
import { groupPosts } from './archives'

export const siteName = 'Mega-DOS'
export const siteTagline = 'An open-source OS for 64-bit ARM and Intel UEFI systems'
export const siteDescription =
  'Mega-DOS is an open-source OS targeting ARM64 (AArch64) and Intel x86-64 systems with UEFI. Our goal is to rebuild the whole OS from source in 128 MiB of RAM.'
export const siteAuthor = 'Mega-DOS contributors'
export function iso(date: Date | string) {
  return new Date(date).toISOString().replace('.000Z', '+00:00')
}
function htmlOf(entry: CollectionEntry<'posts' | 'manual' | 'design'>) {
  if (!entry.rendered?.html) throw Error('Missing rendered Markdown: ' + entry.id)
  return entry.rendered.html
}
export function plain(html: string) {
  return load(html, null, false).text().replace(/\s+/g, ' ').trim()
}

export async function blog() {
  const preview = import.meta.env.DEV && process.env.MD_DRAFTS === '1'
  const posts = (await getCollection('posts'))
    .flatMap((entry) => {
      const match = entry.id.match(/^_(posts|drafts)\/(?:(\d{4}-\d\d-\d\d)-)?(.+)$/)
      if (!match || (match[1] === 'posts' && !match[2]))
        throw Error('Expected YYYY-MM-DD-slug.md: ' + entry.id)
      const slug = match[3]
      if (!/^[a-z0-9][a-z0-9._-]*$/i.test(slug) || ['tags', 'topics'].includes(slug))
        throw Error('Invalid or reserved blog slug: ' + slug)
      const date = entry.data.date ?? new Date(match[2] ?? Date.now())
      if (!Number.isFinite(date.getTime())) throw Error('Invalid date: ' + entry.id)
      if (!preview && (match[1] === 'drafts' || entry.data.draft || date.getTime() > Date.now()))
        return []
      const html = htmlOf(entry)
      const description =
        entry.data.description ??
        load(html, null, false)('p').first().text().replace(/\s+/g, ' ').trim()
      return [{ ...entry.data, slug, date, html, description, url: '/blog/' + slug + '/' }]
    })
    .sort((a, b) => b.date.valueOf() - a.date.valueOf() || a.slug.localeCompare(b.slug))
  return { posts, archives: groupPosts(posts) }
}
export type Post = Awaited<ReturnType<typeof blog>>['posts'][number]

export async function manual() {
  const docs = (await getCollection('manual'))
    .map((entry) => ({
      ...entry.data,
      slug: entry.id,
      url: '/docs/' + entry.id + '/',
      html: htmlOf(entry),
    }))
    .sort((a, b) => a.order - b.order)
  if (new Set(docs.map((d) => d.order)).size !== docs.length)
    throw Error('Each manual page needs its own order')
  return docs
}
export type Manual = Awaited<ReturnType<typeof manual>>[number]

export async function design() {
  return (await getCollection('design'))
    .map((entry) => ({ ...entry.data, html: htmlOf(entry), slug: entry.id }))
    .sort((a, b) => b.kind.localeCompare(a.kind) || Number(a.number) - Number(b.number))
}
