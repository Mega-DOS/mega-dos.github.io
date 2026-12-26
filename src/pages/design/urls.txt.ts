import { load } from 'cheerio'
import { design } from '../../lib/content'
export async function GET() {
  const urls = ['/design/', '/design/#decisions', '/design/#specifications']
  for (const doc of await design()) {
    const $ = load(doc.html, null, false)
    urls.push(doc.url, doc.url + '#' + doc.headingId)
    $('h2[id],h3[id],h4[id],h5[id],h6[id],section[id]').each((_, node) => {
      urls.push(doc.url + '#' + $(node).attr('id'))
    })
  }
  return new Response(urls.sort().join('\n') + '\n')
}
