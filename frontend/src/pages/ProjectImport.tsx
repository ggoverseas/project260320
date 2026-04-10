import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'

type UploadStatus = 'idle' | 'uploading' | 'parsing' | 'extracting' | 'anonymizing' | 'completed' | 'error'

interface ProcessingStep {
  status: UploadStatus
  message: string
}

const statusLabels: Record<UploadStatus, string> = {
  idle: '等待上传',
  uploading: '正在上传',
  parsing: '正在解析文档',
  extracting: '正在提取信息',
  anonymizing: '正在生成匿名报告',
  completed: '处理完成',
  error: '处理失败',
}

const fileIcons: Record<string, string> = {
  pdf: '📕',
  docx: '📘',
  pptx: '📙',
}

export default function ProjectImport() {
  const [files, setFiles] = useState<File[]>([])
  const [dragging, setDragging] = useState(false)
  const [processingStatus, setProcessingStatus] = useState<ProcessingStep>({
    status: 'idle',
    message: '',
  })
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState<{success: number; failed: number; details: string[]}>({
    success: 0,
    failed: 0,
    details: [],
  })
  const navigate = useNavigate()

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const droppedFiles = Array.from(e.dataTransfer.files).filter(file =>
      ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint'].includes(file.type) ||
      file.name.endsWith('.pdf') || file.name.endsWith('.docx') || file.name.endsWith('.pptx')
    )
    setFiles(prev => [...prev, ...droppedFiles])
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const selectedFiles = Array.from(e.target.files).filter(file =>
        ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/vnd.ms-powerpoint'].includes(file.type) ||
        file.name.endsWith('.pdf') || file.name.endsWith('.docx') || file.name.endsWith('.pptx')
      )
      setFiles(prev => [...prev, ...selectedFiles])
    }
  }

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index))
  }

  const clearAllFiles = () => {
    setFiles([])
    setProcessingStatus({ status: 'idle', message: '' })
    setResults({ success: 0, failed: 0, details: [] })
    setProgress(0)
  }

  const uploadFiles = async () => {
    if (files.length === 0) return

    setProcessingStatus({ status: 'uploading', message: '正在上传文件...' })
    setProgress(10)

    const successFiles: string[] = []
    const failedFiles: string[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const fileProgress = 10 + (i / files.length) * 90

      try {
        setProcessingStatus({ status: 'uploading', message: `上传文件 ${file.name}...` })
        setProgress(fileProgress)

        const formData = new FormData()
        formData.append('file', file)

        const uploadResponse = await fetch('/api/projects/upload', {
          method: 'POST',
          body: formData,
        })

        if (!uploadResponse.ok) {
          throw new Error(`上传失败: ${file.name}`)
        }

        await uploadResponse.json()

        setProcessingStatus({ status: 'parsing', message: `解析文档 ${file.name}...` })
        setProgress(fileProgress + 5)

        setProcessingStatus({ status: 'extracting', message: `提取信息 ${file.name}...` })
        setProgress(fileProgress + 15)

        setProcessingStatus({ status: 'anonymizing', message: `生成匿名报告 ${file.name}...` })
        setProgress(fileProgress + 25)

        successFiles.push(file.name)
      } catch (err) {
        failedFiles.push(`${file.name}: ${err instanceof Error ? err.message : '未知错误'}`)
      }
    }

    setProgress(100)
    setProcessingStatus({ status: 'completed', message: '处理完成' })
    setResults({
      success: successFiles.length,
      failed: failedFiles.length,
      details: [...successFiles.map(f => `✓ ${f}`), ...failedFiles.map(f => `✗ ${f}`)],
    })
  }

  const getFileIcon = (filename: string) => {
    if (filename.endsWith('.pdf')) return fileIcons.pdf
    if (filename.endsWith('.docx')) return fileIcons.docx
    return fileIcons.pptx
  }

  return (
    <div className="space-y-10">
      <section className="hero-spacing pb-6">
        <div className="text-center mb-10">
          <h1 className="heading-1 mb-4">导入项目</h1>
          <p className="text-body max-w-2xl mx-auto">
            上传商业计划书文档，系统将自动解析并提取项目信息
          </p>
        </div>

        <div
          className={`relative border-2 border-dashed rounded-3xl p-12 text-center transition-all duration-300 ${
            dragging
              ? 'border-[var(--apple-blue)] bg-[rgba(0,113,227,0.04)] scale-[1.02]'
              : 'border-[var(--apple-border)] hover:border-[var(--apple-gray)] bg-white hover:bg-[var(--apple-bg-secondary)]'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            type="file"
            multiple
            accept=".pdf,.docx,.pptx"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
          />
          <label htmlFor="file-upload" className="cursor-pointer">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[var(--apple-blue)] to-[#5ac8fa] flex items-center justify-center mx-auto mb-6 shadow-lg shadow-blue-500/20">
              <svg className="w-10 h-10 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
              </svg>
            </div>
            <div className="text-xl font-semibold text-[var(--apple-gray6)] mb-2">
              拖拽文件到此处，或点击选择文件
            </div>
            <div className="text-sm text-[var(--apple-gray)]">
              支持 PDF、Word (.docx)、PowerPoint (.pptx) 格式
            </div>
          </label>

          {dragging && (
            <div className="absolute inset-0 rounded-3xl border-2 border-dashed border-[var(--apple-blue)] bg-[rgba(0,113,227,0.02)] flex items-center justify-center pointer-events-none animate-pulse">
              <span className="text-[var(--apple-blue)] font-medium">释放文件以上传</span>
            </div>
          )}
        </div>
      </section>

      {files.length > 0 && processingStatus.status === 'idle' && (
        <section className="space-y-6 animate-fade-in-up">
          <div className="apple-card">
            <div className="flex items-center justify-between p-6 border-b border-[var(--apple-border-light)]">
              <div>
                <h2 className="text-lg font-semibold text-[var(--apple-gray6)]">
                  已选择 {files.length} 个文件
                </h2>
                <p className="text-sm text-[var(--apple-gray)] mt-1">
                  {files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024 > 0
                    ? `总计 ${(files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024).toFixed(2)} MB`
                    : `总计 ${(files.reduce((sum, f) => sum + f.size, 0) / 1024).toFixed(0)} KB`}
                </p>
              </div>
              <button
                onClick={clearAllFiles}
                className="apple-btn-tertiary text-[var(--apple-error)]"
              >
                清空列表
              </button>
            </div>
            <div className="p-6 space-y-3 max-h-80 overflow-y-auto">
              {files.map((file, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 rounded-2xl bg-[var(--apple-bg)] hover:bg-[var(--apple-bg-secondary)] transition-colors group"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">{getFileIcon(file.name)}</span>
                    <div>
                      <div className="font-medium text-[var(--apple-gray6)]">{file.name}</div>
                      <div className="text-sm text-[var(--apple-gray)]">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFile(index)}
                    className="p-2 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-[rgba(255,59,48,0.08)] text-[var(--apple-gray)] hover:text-[var(--apple-error)] transition-all"
                  >
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
            <div className="p-6 pt-0">
              <button
                onClick={uploadFiles}
                className="w-full apple-btn-primary py-4 text-base"
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                </svg>
                开始处理
              </button>
            </div>
          </div>
        </section>
      )}

      {processingStatus.status !== 'idle' && processingStatus.status !== 'completed' && (
        <section className="animate-fade-in-up">
          <div className="apple-card p-8">
            <div className="flex items-center gap-6 mb-6">
              <div className="w-14 h-14 rounded-2xl bg-[rgba(0,113,227,0.1)] flex items-center justify-center">
                <div className="apple-spinner" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-[var(--apple-gray6)]">
                  {statusLabels[processingStatus.status]}
                </h3>
                <p className="text-sm text-[var(--apple-gray)]">{processingStatus.message}</p>
              </div>
              <div className="text-2xl font-semibold text-[var(--apple-blue)]">
                {Math.round(progress)}%
              </div>
            </div>
            <div className="apple-progress h-2">
              <div
                className="apple-progress-bar"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-6 flex items-center gap-3 text-sm text-[var(--apple-gray)]">
              <svg className="w-4 h-4 text-[var(--apple-blue)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              处理过程包括：上传文件 → 解析文档 → 提取信息 → 生成匿名报告
            </div>
          </div>
        </section>
      )}

      {processingStatus.status === 'completed' && (
        <section className="animate-scale-in">
          <div className="apple-card p-8">
            <div className="text-center mb-8">
              <div className="w-20 h-20 rounded-full bg-[rgba(52,199,89,0.1)] flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-[var(--apple-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-[var(--apple-gray6)]">处理完成</h2>
              <p className="text-[var(--apple-gray)] mt-2">文件已成功处理并添加到项目库</p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="p-6 rounded-2xl bg-[rgba(52,199,89,0.08)] text-center">
                <div className="text-4xl font-semibold text-[var(--apple-success)] mb-1">
                  {results.success}
                </div>
                <div className="text-sm text-[var(--apple-gray)]">成功</div>
              </div>
              <div className="p-6 rounded-2xl bg-[rgba(255,59,48,0.08)] text-center">
                <div className="text-4xl font-semibold text-[var(--apple-error)] mb-1">
                  {results.failed}
                </div>
                <div className="text-sm text-[var(--apple-gray)]">失败</div>
              </div>
            </div>

            {results.details.length > 0 && (
              <div className="mb-6 p-4 rounded-2xl bg-[var(--apple-bg)] max-h-48 overflow-y-auto">
                <ul className="space-y-2">
                  {results.details.map((detail, i) => (
                    <li
                      key={i}
                      className={`text-sm ${detail.startsWith('✓') ? 'text-[var(--apple-success)]' : 'text-[var(--apple-error)]'}`}
                    >
                      {detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-4">
              <button
                onClick={() => navigate('/projects')}
                className="flex-1 apple-btn-primary py-4"
              >
                <svg className="w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
                查看项目列表
              </button>
              <button
                onClick={clearAllFiles}
                className="flex-1 apple-btn-secondary py-4"
              >
                继续导入
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="apple-card p-6 hover-lift">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(0,113,227,0.1)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-[var(--apple-blue)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">智能解析</h3>
            <p className="text-sm text-[var(--apple-gray)]">自动识别文档中的关键信息，包括公司概况、财务数据、融资需求等</p>
          </div>
          <div className="apple-card p-6 hover-lift">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(52,199,89,0.1)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-[var(--apple-success)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">隐私保护</h3>
            <p className="text-sm text-[var(--apple-gray)]">自动生成匿名化报告，保护商业机密，支持定向推介</p>
          </div>
          <div className="apple-card p-6 hover-lift">
            <div className="w-12 h-12 rounded-2xl bg-[rgba(255,149,0,0.1)] flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-[var(--apple-warning)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">高效便捷</h3>
            <p className="text-sm text-[var(--apple-gray)]">批量处理多个文件，一键生成项目推介材料</p>
          </div>
        </div>
      </section>
    </div>
  )
}
