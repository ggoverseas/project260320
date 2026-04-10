import { useState } from 'react'

interface FileUploadProps {
  onUpload: (file: File) => void
  accept?: string
  loading?: boolean
}

export default function FileUpload({ onUpload, accept = '.pdf,.doc,.docx', loading }: FileUploadProps) {
  const [dragOver, setDragOver] = useState(false)

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) onUpload(file)
  }

  return (
    <div
      className={`border-2 border-dashed rounded-lg p-8 text-center ${dragOver ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}`}
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept={accept}
        onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])}
        className="hidden"
        id="file-upload"
      />
      <label htmlFor="file-upload" className="cursor-pointer">
        <div className="text-gray-600">
          {loading ? (
            <span>上传中...</span>
          ) : (
            <>
              <p className="text-lg">点击或拖拽文件到此区域</p>
              <p className="text-sm text-gray-400 mt-2">支持 {accept} 格式</p>
            </>
          )}
        </div>
      </label>
    </div>
  )
}
