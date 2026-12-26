import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { designLoader } from './lib/design-loader'

const label = z
  .string()
  .min(1)
  .refine((name) => name === name.trim(), 'Remove spaces around the label')
const common = z.object({
  title: label,
  author: label,
  description: z.string().min(1).optional(),
  seo_description: z.string().optional(),
  image: z.string().startsWith('/assets/').optional(),
  last_modified_at: z.coerce.date().optional(),
})
const posts = defineCollection({
  loader: glob({
    base: '.',
    pattern:
      process.env.MD_DRAFTS === '1' && process.env.NODE_ENV !== 'production'
        ? ['_posts/*.md', '_drafts/*.md']
        : ['_posts/*.md'],
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: common
    .extend({
      date: z.coerce.date().optional(),
      topic: label.optional(),
      tags: z.array(label).default([]),
      draft: z.boolean().default(false),
      hero_alt: label.optional(),
    })
    .refine((post) => !post.hero_alt || post.image, 'A hero requires an image'),
})
const manual = defineCollection({
  loader: glob({ base: './_manual', pattern: '*.md' }),
  schema: common.extend({
    description: label,
    date: z.coerce.date(),
    group: label,
    order: z.number().int(),
    icon: z.enum(['monitor', 'chip', 'disk', 'folder']).default('folder'),
    featured: z.boolean().default(false),
  }),
})
const design = defineCollection({
  loader: designLoader,
  schema: z.object({
    revision: label,
    kind: z.enum(['Spec', 'ADR']),
    number: label,
    url: label,
    heading: label,
    headingId: label,
    title: label,
    description: label,
    source: z.url(),
    modified: label,
    toc: z.array(z.object({ id: label, label })),
  }),
})
export const collections = { posts, manual, design }
