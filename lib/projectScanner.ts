import fs from 'fs/promises'
import path from 'path'
import simpleGit, { SimpleGit } from 'simple-git'

export type GitStatusType = 'clean' | 'dirty' | 'no-git'

export interface ProjectInfo {
  id: string
  name: string
  path: string
  gitStatus: GitStatusType
  lastModified: string
  fileCount: number
}

export async function scanProjects(rootPath: string): Promise<ProjectInfo[]> {
  const entries = await fs.readdir(rootPath, { withFileTypes: true })
  const directories = entries.filter((e) => e.isDirectory())

  const projects = await Promise.all(
    directories.map(async (dir) => {
      const projectPath = path.join(rootPath, dir.name)
      const git = simpleGit({ baseDir: projectPath })

      return {
        id: dir.name,
        name: dir.name,
        path: projectPath,
        gitStatus: await checkGitStatus(git, projectPath),
        lastModified: (await getLastModified(projectPath)).toISOString(),
        fileCount: await countMarkdownFiles(projectPath),
      } as ProjectInfo
    })
  )

  return projects.sort((a, b) => b.lastModified.localeCompare(a.lastModified))
}

async function checkGitStatus(git: SimpleGit, projectPath: string): Promise<GitStatusType> {
  const hasGit = await exists(path.join(projectPath, '.git'))
  if (!hasGit) return 'no-git'
  try {
    const status = await git.status()
    return status.isClean() ? 'clean' : 'dirty'
  } catch {
    return 'no-git'
  }
}

async function getLastModified(dirPath: string): Promise<Date> {
  let latest = 0
  async function walk(p: string) {
    const stats = await fs.stat(p)
    if (stats.isDirectory()) {
      const children = await fs.readdir(p)
      await Promise.all(children.map((c) => walk(path.join(p, c))))
    } else {
      latest = Math.max(latest, stats.mtimeMs)
    }
  }
  await walk(dirPath)
  return new Date(latest || Date.now())
}

async function countMarkdownFiles(dirPath: string): Promise<number> {
  let count = 0
  async function walk(p: string) {
    const entries = await fs.readdir(p, { withFileTypes: true })
    for (const entry of entries) {
      if (entry.name === '.git' || entry.name === 'node_modules') continue
      const full = path.join(p, entry.name)
      if (entry.isDirectory()) {
        await walk(full)
      } else if (entry.isFile() && /\.(md|mdx)$/i.test(entry.name)) {
        count += 1
      }
    }
  }
  await walk(dirPath)
  return count
}

async function exists(p: string): Promise<boolean> {
  try {
    await fs.access(p)
    return true
  } catch {
    return false
  }
}



