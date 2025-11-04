# 🚀 個人專案文件管理系統 - 技術建議

## 📦 **推薦技術堆疊**

### **方案一：全端 Next.js（推薦給個人專案）**

```yaml
前端框架: Next.js 15 (App Router)
UI 框架: shadcn/ui + Tailwind CSS
Markdown 編輯器: Novel.sh / Milkdown / TipTap
Markdown 渲染: react-markdown + remark/rehype plugins
Git 整合: simple-git (Node.js)
搜尋引擎: FlexSearch / MiniSearch (前端) 或 FTS5 SQLite (後端)
資料庫: SQLite (存 metadata、索引)
容器化: Docker + docker-compose
檔案監控: chokidar (監聽文件變更)
```

**優點**：
- 前後端統一技術棧，開發快速
- Next.js API Routes 處理文件系統操作
- 部署簡單（單一容器）
- TypeScript 全端型別安全

---

### **方案二：前後端分離（適合未來擴展）**

```yaml
前端: React 18 + Vite
後端: Fastify / Hono (輕量 Node.js 框架)
編輯器: TipTap v2 (最成熟的 WYSIWYG)
API: RESTful + WebSocket (即時同步)
資料庫: SQLite + Prisma ORM
Git: simple-git + nodegit (複雜操作)
搜尋: Elasticsearch (如果專案量大) 或 FTS5
```

---

## 🏗️ **系統架構設計**

### **目錄結構**

```
/app
├── docker-compose.yml
├── Dockerfile
├── /src
│   ├── /app                    # Next.js App Router
│   │   ├── /api
│   │   │   ├── /projects       # 專案列表 API
│   │   │   ├── /files          # 文件 CRUD API
│   │   │   ├── /git            # Git 操作 API
│   │   │   └── /search         # 搜尋 API
│   │   ├── /[project]          # 動態路由：專案頁面
│   │   └── /[project]/[...path] # 文件瀏覽/編輯頁面
│   ├── /components
│   │   ├── MarkdownEditor.tsx  # 編輯器組件
│   │   ├── FileTree.tsx        # 檔案樹
│   │   └── GitPanel.tsx        # Git 操作面板
│   ├── /lib
│   │   ├── git.ts              # Git 操作封裝
│   │   ├── fileSystem.ts       # 檔案系統操作
│   │   └── db.ts               # SQLite 操作
│   └── /types
└── /projects                    # Bind mount 掛載點
    ├── /project-a
    │   ├── .git/
    │   ├── README.md
    │   └── /docs
    │       └── guide.md
    └── /project-b
        └── ...
```

---

## 🎨 **核心功能架構**

### **1. 專案掃描與索引**

```typescript
// lib/projectScanner.ts
import fs from 'fs/promises'
import path from 'path'
import simpleGit from 'simple-git'

interface Project {
  id: string
  name: string
  path: string
  gitStatus: 'clean' | 'dirty' | 'no-git'
  lastModified: Date
  fileCount: number
}

export async function scanProjects(rootPath: string): Promise<Project[]> {
  const dirs = await fs.readdir(rootPath, { withFileTypes: true })
  const projects = await Promise.all(
    dirs
      .filter(d => d.isDirectory())
      .map(async (dir) => {
        const projectPath = path.join(rootPath, dir.name)
        const git = simpleGit(projectPath)
        
        return {
          id: dir.name,
          name: dir.name,
          path: projectPath,
          gitStatus: await checkGitStatus(git),
          lastModified: await getLastModified(projectPath),
          fileCount: await countMarkdownFiles(projectPath)
        }
      })
  )
  
  return projects
}
```

---

### **2. Markdown 編輯器選擇**

#### **選項 A: Novel.sh (最推薦)**
```tsx
import { Editor } from "novel"

export function MarkdownEditor({ content, onChange }) {
  return (
    <Editor
      defaultValue={content}
      onUpdate={({ editor }) => {
        onChange(editor.storage.markdown.getMarkdown())
      }}
      storageKey="doc-editor"
    />
  )
}
```
**優點**：
- 開箱即用的 Notion 風格編輯器
- 支援 Slash Commands
- 內建 AI 整合（可選）
- Markdown 雙向轉換

#### **選項 B: TipTap (最靈活)**
```tsx
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Markdown from 'tiptap-markdown'

export function MarkdownEditor({ content, onChange }) {
  const editor = useEditor({
    extensions: [StarterKit, Markdown],
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.storage.markdown.getMarkdown())
    }
  })

  return <EditorContent editor={editor} />
}
```

#### **選項 C: Milkdown (最輕量)**
- 體積小，效能好
- 插件化架構
- 適合對編輯器有客製化需求

---

### **3. Git 整合架構**

```typescript
// app/api/git/commit/route.ts
import simpleGit from 'simple-git'

export async function POST(request: Request) {
  const { projectPath, message, files } = await request.json()
  
  const git = simpleGit(projectPath)
  
  // 添加文件
  await git.add(files)
  
  // 提交
  await git.commit(message)
  
  // 取得最新狀態
  const status = await git.status()
  
  return Response.json({ 
    success: true, 
    status: status.files 
  })
}
```

**Git 功能清單**：
- ✅ Commit (自動或手動)
- ✅ 查看 Diff
- ✅ 檔案歷史記錄
- ✅ 回復特定版本
- ⚠️ Branch 操作（選配）
- ⚠️ Remote Push/Pull（選配，看是否需要）

---

### **4. 檔案系統操作**

```typescript
// lib/fileSystem.ts
import fs from 'fs/promises'
import path from 'path'

export class FileManager {
  constructor(private basePath: string) {}

  async readFile(projectId: string, filePath: string) {
    const fullPath = this.getFullPath(projectId, filePath)
    return await fs.readFile(fullPath, 'utf-8')
  }

  async writeFile(projectId: string, filePath: string, content: string) {
    const fullPath = this.getFullPath(projectId, filePath)
    await fs.writeFile(fullPath, content, 'utf-8')
  }

  async listFiles(projectId: string, dirPath: string = '') {
    const fullPath = this.getFullPath(projectId, dirPath)
    return await this.scanDirectory(fullPath)
  }

  private getFullPath(projectId: string, filePath: string) {
    return path.join(this.basePath, projectId, filePath)
  }

  private async scanDirectory(dirPath: string) {
    // 遞迴掃描，過濾 .git, node_modules 等
    // 返回檔案樹結構
  }
}
```

---

### **5. 搜尋功能架構**

#### **方案 A: SQLite FTS5（推薦）**

```typescript
// lib/search.ts
import Database from 'better-sqlite3'

const db = new Database('search.db')

db.exec(`
  CREATE VIRTUAL TABLE IF NOT EXISTS documents USING fts5(
    project_id,
    file_path,
    title,
    content,
    tokenize='porter unicode61'
  )
`)

export function indexDocument(projectId: string, filePath: string, content: string) {
  const stmt = db.prepare(`
    INSERT INTO documents (project_id, file_path, title, content)
    VALUES (?, ?, ?, ?)
  `)
  
  stmt.run(projectId, filePath, extractTitle(content), content)
}

export function searchDocuments(query: string, projectId?: string) {
  const stmt = db.prepare(`
    SELECT * FROM documents 
    WHERE documents MATCH ? 
    ${projectId ? 'AND project_id = ?' : ''}
    ORDER BY rank
  `)
  
  return projectId 
    ? stmt.all(query, projectId) 
    : stmt.all(query)
}
```

#### **方案 B: 前端搜尋 (FlexSearch)**
適合檔案數量不多（< 1000個）時使用

---

## 🐳 **Docker 配置**

### **Dockerfile**

```dockerfile
FROM node:20-alpine AS base

# 安裝 git (用於 git 操作)
RUN apk add --no-cache git

WORKDIR /app

# Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci

# Builder
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

# Runner
FROM base AS runner
ENV NODE_ENV=production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
```

### **docker-compose.yml**

```yaml
version: '3.8'

services:
  doc-manager:
    build: .
    ports:
      - "3000:3000"
    volumes:
      # 掛載專案資料夾
      - ./projects:/app/projects:rw
      # SQLite 資料庫持久化
      - ./data:/app/data
    environment:
      - PROJECTS_PATH=/app/projects
      - DATABASE_PATH=/app/data/search.db
      - NODE_ENV=production
    restart: unless-stopped

  # 選配：如果需要全文搜尋
  # meilisearch:
  #   image: getmeili/meilisearch:v1.5
  #   ports:
  #     - "7700:7700"
  #   volumes:
  #     - ./meili_data:/meili_data
```

---

## 🎯 **系統架構圖**

```
┌─────────────────────────────────────────────────────────┐
│                    Browser (前端)                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │  File Tree   │  │   Editor     │  │  Git Panel   │  │
│  │  Component   │  │  (Novel/     │  │              │  │
│  │              │  │   TipTap)    │  │              │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
└────────────────────────┬────────────────────────────────┘
                         │ API Calls
                         ↓
┌─────────────────────────────────────────────────────────┐
│              Next.js API Routes (後端)                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │  /api/files │  │  /api/git   │  │ /api/search │    │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘    │
│         │                │                 │            │
│         ↓                ↓                 ↓            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐    │
│  │ FileSystem  │  │ simple-git  │  │  SQLite FTS │    │
│  │   Module    │  │   Module    │  │             │    │
│  └─────────────┘  └─────────────┘  └─────────────┘    │
└────────────────────────┬────────────────────────────────┘
                         │ File I/O
                         ↓
┌─────────────────────────────────────────────────────────┐
│             Docker Volume (Bind Mount)                   │
│                                                          │
│  /app/projects/                                          │
│  ├── project-a/                                          │
│  │   ├── .git/                                           │
│  │   ├── README.md                                       │
│  │   └── docs/                                           │
│  └── project-b/                                          │
│      └── ...                                             │
└─────────────────────────────────────────────────────────┘
```

---

## ⚡ **開發階段建議**

### **MVP 階段（1-2週）**
1. ✅ 專案掃描和列表顯示
2. ✅ 單一檔案瀏覽和編輯
3. ✅ 基本 Markdown 渲染
4. ✅ 檔案儲存（不含 Git）
5. ✅ Docker 建置

### **迭代 v1.1（1週）**
6. ✅ Git 自動 commit
7. ✅ 檔案樹導航
8. ✅ WYSIWYG 編輯器整合

### **迭代 v1.2（1週）**
9. ✅ 全文搜尋
10. ✅ Git 歷史查看
11. ✅ 檔案 Diff 顯示

---

## 🔧 **技術細節建議**

### **Markdown 編輯器功能需求**
```typescript
interface EditorFeatures {
  // 基礎
  bold: boolean
  italic: boolean
  strikethrough: boolean
  code: boolean
  codeBlock: boolean
  
  // 結構
  heading: boolean
  bulletList: boolean
  orderedList: boolean
  blockquote: boolean
  
  // 進階
  table: boolean
  image: boolean
  link: boolean
  taskList: boolean // [ ] Todo
  
  // 特殊
  mermaid: boolean // 流程圖
  math: boolean    // LaTeX
  emoji: boolean
}
```

### **效能優化建議**
- 使用虛擬滾動 (react-window) 處理大量文件列表
- Markdown 預覽用 Web Worker 渲染
- 檔案變更用 debounce 防抖
- 實作文件緩存機制

---

## 🎁 **額外功能建議（選配）**

1. **即時協作**：WebSocket + CRDT (Yjs)
2. **版本對比**：Monaco Diff Editor
3. **快捷鍵**：類 Vim 操作
4. **主題切換**：亮色/暗色模式
5. **匯出功能**：PDF, HTML, DOCX
6. **模板系統**：快速建立文件
7. **Tag 系統**：文件分類

