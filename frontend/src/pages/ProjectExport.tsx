import { useState, useEffect } from 'react'
import { useSearchParams, Link } from 'react-router-dom'
import { Project } from '../types/project'

export default function ProjectExport() {
  const [searchParams] = useSearchParams()
  const [projects, setProjects] = useState<Project[]>([])
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [previewProject, setPreviewProject] = useState<Project | null>(null)

  useEffect(() => {
    const ids = searchParams.get('ids')
    if (ids) {
      const idList = ids.split(',')
      setSelectedIds(idList)
      fetchProjects(idList)
    } else {
      setLoading(false)
    }
  }, [searchParams])

  const fetchProjects = async (ids: string[]) => {
    try {
      const projectPromises = ids.map(async (id) => {
        const response = await fetch(`/api/projects/${id}`)
        if (response.ok) {
          return await response.json()
        }
        return null
      })

      const results = await Promise.all(projectPromises)
      const validProjects = results.filter(p => p !== null) as Project[]
      setProjects(validProjects)
    } catch (err) {
      console.error('获取项目失败', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleSelect = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(i => i !== id)
        : [...prev, id]
    )
  }

  const selectAll = () => {
    if (selectedIds.length === projects.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(projects.map(p => p.id))
    }
  }

  const handleExport = async () => {
    if (selectedIds.length === 0) {
      alert('请选择要导出的项目')
      return
    }

    setExporting(true)
    try {
      const response = await fetch('/api/projects/export/merged-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedIds),
      })

      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = '项目推介书.pdf'
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
      } else {
        alert('导出失败')
      }
    } catch (err) {
      alert('导出失败')
    } finally {
      setExporting(false)
    }
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (value == null) return '-'
    return `${value.toLocaleString()} 万元`
  }

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="apple-spinner mb-4" style={{ width: 32, height: 32 }} />
        <p className="text-[var(--apple-gray)]">加载中...</p>
      </div>
    )
  }

  return (
    <div className="space-y-10">
      <section className="hero-spacing pb-6">
        <div className="text-center mb-10">
          <h1 className="heading-1 mb-4">导出推介书</h1>
          <p className="text-body max-w-2xl mx-auto">
            选择目标项目，一键生成合并的匿名化推介材料
          </p>
        </div>

        <div className="apple-card p-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-[var(--apple-gray)]">已选择</span>
                <span className="text-2xl font-semibold text-[var(--apple-blue)]">
                  {selectedIds.length}
                </span>
                <span className="text-[var(--apple-gray)]">/ {projects.length} 个项目</span>
              </div>
              {selectedIds.length > 0 && (
                <span className="hidden sm:inline-flex items-center px-3 py-1 rounded-full text-sm bg-[rgba(52,199,89,0.1)] text-[var(--apple-success)]">
                  已选择 {selectedIds.length} 个项目
                </span>
              )}
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={selectAll}
                className="apple-btn-secondary"
              >
                {selectedIds.length === projects.length ? '取消全选' : '全选'}
              </button>
              <button
                onClick={handleExport}
                disabled={selectedIds.length === 0 || exporting}
                className="apple-btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {exporting ? (
                  <>
                    <div className="apple-spinner w-4 h-4 mr-2" />
                    导出中...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    导出合并 PDF
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {projects.length === 0 ? (
        <section className="animate-fade-in">
          <div className="apple-card p-12 text-center">
            <div className="w-20 h-20 rounded-full bg-[var(--apple-bg)] flex items-center justify-center mx-auto mb-4">
              <svg className="w-10 h-10 text-[var(--apple-gray)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">没有可导出的项目</h3>
            <p className="text-[var(--apple-gray)] mb-6">请先在搜索筛选页面选择项目</p>
            <Link to="/search" className="apple-btn-primary">
              前往搜索筛选
            </Link>
          </div>
        </section>
      ) : (
        <section className="animate-fade-in-up">
          <div className="apple-card overflow-hidden">
            <table className="apple-table">
              <thead>
                <tr>
                  <th className="w-16 text-center">
                    <span className="sr-only">选择</span>
                  </th>
                  <th>公司名称</th>
                  <th>主营业务</th>
                  <th className="text-right">净利润</th>
                  <th className="text-right">融资需求</th>
                  <th className="text-center">操作</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr
                    key={project.id}
                    className={`transition-all duration-200 ${
                      selectedIds.includes(project.id)
                        ? 'bg-[rgba(0,113,227,0.04)]'
                        : ''
                    }`}
                  >
                    <td className="text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(project.id)}
                        onChange={() => toggleSelect(project.id)}
                        className="w-5 h-5 rounded border-[var(--apple-border)] text-[var(--apple-blue)] focus:ring-[var(--apple-blue)] cursor-pointer"
                      />
                    </td>
                    <td className="font-semibold text-[var(--apple-gray6)]">
                      {project.company_name || '-'}
                    </td>
                    <td className="text-[var(--apple-gray2)] max-w-md truncate">
                      {project.main_business?.substring(0, 60)}
                      {project.main_business && project.main_business.length > 60 && '...'}
                    </td>
                    <td className="text-right font-medium text-[var(--apple-gray6)]">
                      {formatCurrency(project.net_profit)}
                    </td>
                    <td className="text-right">
                      <span className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-[rgba(52,199,89,0.1)] text-[var(--apple-success)]">
                        {formatCurrency(project.financing_needs)}
                      </span>
                    </td>
                    <td className="text-center">
                      <button
                        onClick={() => setPreviewProject(project)}
                        className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--apple-blue)] hover:bg-[rgba(0,113,227,0.08)] transition-colors"
                      >
                        预览
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 flex justify-center">
            <Link to="/search" className="apple-btn-tertiary">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              返回搜索筛选
            </Link>
          </div>
        </section>
      )}

      {previewProject && (
        <div
          className="apple-modal-overlay animate-fade-in"
          onClick={() => setPreviewProject(null)}
        >
          <div
            className="apple-modal max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-6 border-b border-[var(--apple-border-light)]">
              <h3 className="text-xl font-semibold text-[var(--apple-gray6)]">项目预览</h3>
              <button
                onClick={() => setPreviewProject(null)}
                className="p-2 rounded-xl hover:bg-[rgba(0,0,0,0.04)] transition-colors"
              >
                <svg className="w-5 h-5 text-[var(--apple-gray)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-6 space-y-6 max-h-[60vh] overflow-y-auto">
              <div>
                <h4 className="text-2xl font-semibold text-[var(--apple-gray6)] mb-1">
                  {previewProject.company_name || '-'}
                </h4>
                <p className="text-sm text-[var(--apple-gray)]">项目编号: {previewProject.id}</p>
              </div>

              <div>
                <h5 className="text-sm font-semibold text-[var(--apple-gray)] uppercase tracking-wide mb-2">
                  主营业务
                </h5>
                <p className="text-[var(--apple-gray2)]">
                  {previewProject.main_business || '-'}
                </p>
              </div>

              <div>
                <h5 className="text-sm font-semibold text-[var(--apple-gray)] uppercase tracking-wide mb-2">
                  主要产品
                </h5>
                <div className="flex flex-wrap gap-2">
                  {previewProject.products?.map((product, i) => (
                    <span
                      key={i}
                      className="px-3 py-1.5 rounded-full text-sm bg-[rgba(0,113,227,0.08)] text-[var(--apple-blue)]"
                    >
                      {product}
                    </span>
                  )) || <span className="text-[var(--apple-gray)]">-</span>}
                </div>
              </div>

              <div>
                <h5 className="text-sm font-semibold text-[var(--apple-gray)] uppercase tracking-wide mb-2">
                  行业前景
                </h5>
                <p className="text-[var(--apple-gray2)]">
                  {previewProject.industry_outlook || '-'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-[var(--apple-bg)]">
                  <div className="text-sm text-[var(--apple-gray)] mb-1">净利润</div>
                  <div className="text-2xl font-semibold text-[var(--apple-gray6)]">
                    {formatCurrency(previewProject.net_profit)}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-[rgba(52,199,89,0.08)]">
                  <div className="text-sm text-[var(--apple-gray)] mb-1">融资需求</div>
                  <div className="text-2xl font-semibold text-[var(--apple-success)]">
                    {formatCurrency(previewProject.financing_needs)}
                  </div>
                </div>
              </div>

              {previewProject.financial_forecasts && Object.keys(previewProject.financial_forecasts).length > 0 && (
                <div>
                  <h5 className="text-sm font-semibold text-[var(--apple-gray)] uppercase tracking-wide mb-3">
                    财务预测
                  </h5>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(previewProject.financial_forecasts).map(([year, value]) => (
                      <div key={year} className="p-3 rounded-xl bg-[var(--apple-bg)] text-center">
                        <div className="text-sm text-[var(--apple-gray)]">{year}年</div>
                        <div className="font-semibold text-[var(--apple-gray6)]">{value}万元</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="p-6 border-t border-[var(--apple-border-light)] bg-[var(--apple-bg)]">
              <button
                onClick={() => setPreviewProject(null)}
                className="w-full apple-btn-secondary py-3"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
