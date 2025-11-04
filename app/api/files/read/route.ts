import { NextRequest } from 'next/server'
import { getFileManager } from '@/lib/fileSystem'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { projectId, filePath } = await req.json()
  if (!projectId || !filePath) {
    return new Response(JSON.stringify({ error: 'projectId and filePath are required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const fm = getFileManager()
    const content = await fm.readFile(projectId, filePath)
    return Response.json({ content })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to read file', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


