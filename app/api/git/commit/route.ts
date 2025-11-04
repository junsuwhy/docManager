import simpleGit from 'simple-git'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const { projectId, message, files } = await request.json()
  const basePath = process.env.PROJECTS_PATH || '/app/projects'
  if (!projectId || !message) {
    return new Response(JSON.stringify({ error: 'projectId and message are required' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    })
  }
  const projectPath = `${basePath}/${projectId}`
  try {
    const git = simpleGit(projectPath)
    if (Array.isArray(files) && files.length > 0) {
      await git.add(files)
    } else {
      await git.add('.')
    }
    await git.commit(message)
    const status = await git.status()
    return Response.json({ success: true, status: status.files })
  } catch (err) {
    return new Response(
      JSON.stringify({ error: 'Git commit failed', details: String(err) }),
      { status: 500, headers: { 'content-type': 'application/json' } }
    )
  }
}


