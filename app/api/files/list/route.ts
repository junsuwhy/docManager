import { NextRequest } from 'next/server'
import { getFileManager } from '@/lib/fileSystem'

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const { projectId, dirPath = '' } = await req.json()
  if (!projectId) {
    return new Response(JSON.stringify({ error: 'projectId is required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const fm = getFileManager()
    const tree = await fm.listFiles(projectId, dirPath)
    return Response.json({ files: tree })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Failed to list files', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


