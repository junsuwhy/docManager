import { NextRequest } from 'next/server'
import { scanProjects } from '@/lib/projectScanner'

export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest) {
  const rootPath = process.env.PROJECTS_PATH || '/app/projects'
  try {
    const projects = await scanProjects(rootPath)
    return Response.json({ projects })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to scan projects', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


