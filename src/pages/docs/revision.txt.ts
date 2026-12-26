// Command coverage uses the same local MD-Core checkout as scripts/check.mjs.
// Mega-DOS contributors and OpenAI Codex.
import { execFileSync } from 'node:child_process'

export function GET() {
  const root = process.env.MD_CORE
  const revision = root
    ? execFileSync('git', ['-C', root, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
    : 'unchecked'
  return new Response(revision + '\n')
}
