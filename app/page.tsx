"use client"

import { useEffect, useState } from "react"
import MarkdownEditor from "@/components/MarkdownEditor"

type Project = { id: string; name: string }

export default function Home() {
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedProject, setSelectedProject] = useState<string>("")
  const [files, setFiles] = useState<{ name: string; path: string; type: string }[]>([])
  const [selectedFile, setSelectedFile] = useState<string>("")
  const [content, setContent] = useState<string>("")
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    fetch("/api/projects")
      .then((r) => r.json())
      .then((d) => {
        setProjects(d.projects || [])
      })
  }, [])

  async function loadFiles(projectId: string) {
    setLoading(true)
    const res = await fetch("/api/files/list", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId }),
    })
    const data = await res.json()
    setFiles(data.files || [])
    setLoading(false)
  }

  async function loadFile(projectId: string, filePath: string) {
    setLoading(true)
    const res = await fetch("/api/files/read", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId, filePath }),
    })
    const data = await res.json()
    setContent(data.content || "")
    setLoading(false)
  }

  async function save() {
    if (!selectedProject || !selectedFile) return
    await fetch("/api/files/write", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ projectId: selectedProject, filePath: selectedFile, content }),
    })
  }

  return (
    <main className="p-6 space-y-6">
      <h1 className="text-2xl font-semibold">文件管理系統</h1>
      <div className="flex gap-4 items-center">
        <select
          className="border rounded p-2"
          value={selectedProject}
          onChange={async (e) => {
            const pid = e.target.value
            setSelectedProject(pid)
            setSelectedFile("")
            setContent("")
            if (pid) await loadFiles(pid)
          }}
        >
          <option value="">選擇專案</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          className="border rounded p-2"
          value={selectedFile}
          onChange={async (e) => {
            const fp = e.target.value
            setSelectedFile(fp)
            if (selectedProject && fp) await loadFile(selectedProject, fp)
          }}
          disabled={!selectedProject || loading}
        >
          <option value="">選擇檔案 (.md)</option>
          {files
            .filter((f) => f.type === "file" && /\.(md|mdx)$/i.test(f.name))
            .map((f) => (
              <option key={f.path} value={f.path}>
                {f.path}
              </option>
            ))}
        </select>

        <button
          className="px-3 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
          onClick={save}
          disabled={!selectedProject || !selectedFile}
        >
          儲存
        </button>
      </div>

      <MarkdownEditor value={content} onChange={setContent} />
    </main>
  )
}
