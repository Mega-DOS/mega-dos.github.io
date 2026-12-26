// One grouping operation supplies the archive pages, directory counts and filtered feeds.
export const directories = ['topics', 'tags'] as const
export type Directory = (typeof directories)[number]
export function archivePath(directory: Directory, name: string) {
  const slug = name
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
  if (!slug) throw Error('Choose a name with letters or numbers: ' + name)
  return '/blog/' + directory + '/' + slug + '/'
}

export function groupPosts<T extends { topic?: string; tags: string[]; url: string }>(posts: T[]) {
  const paths = new Set<string>()
  for (const post of posts) {
    if (paths.has(post.url)) throw Error('Duplicate post URL ' + post.url)
    paths.add(post.url)
    if (new Set(post.tags).size !== post.tags.length) throw Error('Repeated tag on ' + post.url)
  }
  return directories.flatMap((directory) => {
    const groups = new Map<
      string,
      {
        name: string
        directory: Directory
        url: string
        title: string
        description: string
        posts: T[]
      }
    >()
    for (const post of posts) {
      const names = directory === 'tags' ? post.tags : post.topic ? [post.topic] : []
      for (const name of names) {
        const url = archivePath(directory, name)
        const phrase = directory === 'tags' ? 'tagged “' + name + '”' : 'in “' + name + '”'
        const group = groups.get(url) ?? {
          name,
          directory,
          url,
          title: 'Posts ' + phrase,
          description: 'Read the Mega-DOS development blog posts ' + phrase + ', newest first.',
          posts: [] as T[],
        }
        if (group.name !== name) throw Error(group.name + ' and ' + name + ' both generate ' + url)
        group.posts.push(post)
        groups.set(url, group)
      }
    }
    return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name, 'en'))
  })
}
