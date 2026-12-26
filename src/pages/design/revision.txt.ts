import { design } from '../../lib/content'
export async function GET() {
  return new Response((await design())[0].revision + '\n')
}
