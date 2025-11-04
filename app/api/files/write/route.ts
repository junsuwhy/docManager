import { NextRequest } from 'next/server'
import { getFileManager } from '@/lib/fileSystem'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { projectId, filePath, content } = await req.json()
  if (!projectId || !filePath || typeof content !== 'string') {
    return new Response(
      JSON.stringify({ error: 'projectId, filePath and content are required' }),
      {
        status: 400,
        headers: { 'content-type': 'application/json' },
      }
    )
  }
  try {
    const fm = getFileManager()
    await fm.writeFile(projectId, filePath, content)
    return Response.json({ success: true })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to write file', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


