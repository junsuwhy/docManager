"use client"

import { useState, useEffect } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

interface MarkdownEditorProps {
  value: string
  onChange: (next: string) => void
}

export default function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const [text, setText] = useState(value)

  useEffect(() => {
    setText(value)
  }, [value])

  return (
    <div className="grid grid-cols-2 gap-4 h-full">
      <textarea
        className="w-full h-[80vh] p-3 border rounded font-mono text-sm"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          onChange(e.target.value)
        }}
      />
      <div className="prose max-w-none overflow-auto h-[80vh] p-3 border rounded">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{text}</ReactMarkdown>
      </div>
    </div>
  )
}



