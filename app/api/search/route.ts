import { NextRequest } from 'next/server'
import { searchDocuments } from '@/lib/search'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get('q') || ''
  const projectId = searchParams.get('projectId') || undefined
  if (!q) {
    return new Response(JSON.stringify({ error: 'q is required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }
  try {
    const results = await searchDocuments(q, projectId)
    return Response.json({ results })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Search failed', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


