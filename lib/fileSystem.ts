import fs from 'fs/promises'
import path from 'path'

export interface FileTreeItem {
  name: string
  path: string
  type: 'file' | 'directory'
  children?: FileTreeItem[]
}

export class FileManager {
  constructor(private basePath: string) {}

  async readFile(projectId: string, filePath: string): Promise<string> {
    const fullPath = this.getFullPath(projectId, filePath)
    return await fs.readFile(fullPath, 'utf-8')
  }

  async writeFile(projectId: string, filePath: string, content: string): Promise<void> {
    const fullPath = this.getFullPath(projectId, filePath)
    await fs.mkdir(path.dirname(fullPath), { recursive: true })
    await fs.writeFile(fullPath, content, 'utf-8')
  }

  async listFiles(projectId: string, dirPath: string = ''): Promise<FileTreeItem[]> {
    const fullPath = this.getFullPath(projectId, dirPath)
    return await this.scanDirectory(fullPath, dirPath)
  }

  private getFullPath(projectId: string, filePath: string): string {
    return path.join(this.basePath, projectId, filePath)
  }

  private async scanDirectory(absDirPath: string, relDirPath: string): Promise<FileTreeItem[]> {
    const items = await fs.readdir(absDirPath, { withFileTypes: true })
    const results: FileTreeItem[] = []
    for (const item of items) {
      if (item.name === '.git' || item.name === 'node_modules') continue
      const absPath = path.join(absDirPath, item.name)
      const relPath = path.join(relDirPath, item.name)
      if (item.isDirectory()) {
        results.push({ name: item.name, path: relPath, type: 'directory' })
      } else if (item.isFile()) {
        results.push({ name: item.name, path: relPath, type: 'file' })
      }
    }
    // Folders first, then files, alphabetical
    results.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'directory' ? -1 : 1
      return a.name.localeCompare(b.name)
    })
    return results
  }
}

export function getFileManager(): FileManager {
  const basePath = process.env.PROJECTS_PATH || '/app/projects'
  return new FileManager(basePath)
}



