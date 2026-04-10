import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Project } from '../types/project'

export default function ProjectList() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [visible, setVisible] = useState(false)
  const pageSize = 20

  useEffect(() => {
    fetchProjects()
    setTimeout(() => setVisible(true), 100)
  }, [page])

  const fetchProjects = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/projects?page=${page}&page_size=${pageSize}`)
      if (!response.ok) throw new Error('获取项目列表失败')
      const data = await response.json()
      setProjects(data.items || [])
      setTotalPages(data.total_pages || 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : '未知错误')
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (value == null) return '-'
    return `${value.toLocaleString()} 万元`
  }

  const formatDate = (dateStr: string | null | undefined) => {
    if (!dateStr) return '-'
    return new Date(dateStr).toLocaleDateString('zh-CN')
  }

  const totalNetProfit = projects.reduce((sum, p) => sum + (p.net_profit || 0), 0)
  const totalFinancing = projects.reduce((sum, p) => sum + (p.financing_needs || 0), 0)

  if (loading && projects.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="apple-spinner mb-4" style={{ width: 32, height: 32 }} />
        <p className="text-[var(--apple-gray)] text-sm">加载中...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="apple-card p-8 text-center max-w-md">
          <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-[var(--apple-error)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">加载失败</h3>
          <p className="text-[var(--apple-gray)] mb-4">{error}</p>
          <button onClick={fetchProjects} className="apple-btn-primary">
            重试
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={`space-y-10 transition-all duration-700 ${visible ? 'opacity-100' : 'opacity-0 translate-y-4'}`}>
      <section className="hero-spacing pb-6">
        <div className="text-center mb-10">
          <h1 className="heading-1 mb-4">项目列表</h1>
          <p className="text-body max-w-2xl mx-auto">
            管理并查看所有入库项目信息，支持快速筛选与导出
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-stagger">
          <div className="apple-stat">
            <div className="apple-stat-value">{projects.length}</div>
            <div className="apple-stat-label">当前页项目</div>
          </div>
          <div className="apple-stat">
            <div className="apple-stat-value">
              {projects.length > 0 ? page : '-'}
            </div>
            <div className="apple-stat-label">当前页码</div>
          </div>
          <div className="apple-stat">
            <div className="apple-stat-value text-[var(--apple-blue)]">
              {formatCurrency(totalNetProfit).replace(' 万元', '')}
            </div>
            <div className="apple-stat-label">页总计净利润</div>
          </div>
          <div className="apple-stat">
            <div className="apple-stat-value text-[var(--apple-success)]">
              {formatCurrency(totalFinancing).replace(' 万元', '')}
            </div>
            <div className="apple-stat-label">页总融资需求</div>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="heading-3">全部项目</h2>
            <p className="text-sm text-[var(--apple-gray)] mt-1">
              共 {totalPages} 页，第 {page} 页
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/import" className="apple-btn-primary">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              导入项目
            </Link>
            <Link to="/search" className="apple-btn-secondary">
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              搜索筛选
            </Link>
          </div>
        </div>

        <div className="apple-card overflow-hidden">
          {loading ? (
            <div className="p-8 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex gap-4 items-center">
                  <div className="apple-skeleton h-5 w-1/4" />
                  <div className="apple-skeleton h-5 w-1/3" />
                  <div className="apple-skeleton h-5 w-1/6" />
                  <div className="apple-skeleton h-5 w-1/6" />
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="py-20 text-center">
              <div className="w-20 h-20 rounded-full bg-[var(--apple-bg)] flex items-center justify-center mx-auto mb-4">
                <svg className="w-10 h-10 text-[var(--apple-gray)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">暂无项目</h3>
              <p className="text-[var(--apple-gray)] mb-6">点击"导入项目"添加您的第一个项目</p>
              <Link to="/import" className="apple-btn-primary">
                导入项目
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="apple-table">
                <thead>
                  <tr>
                    <th>公司名称</th>
                    <th>主营业务</th>
                    <th>主要产品</th>
                    <th className="text-right">净利润</th>
                    <th className="text-right">融资需求</th>
                    <th className="text-center">导入时间</th>
                    <th className="text-center">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((project, index) => (
                    <tr
                      key={project.id}
                      style={{ animationDelay: `${index * 30}ms` }}
                      className="group"
                    >
                      <td className="font-medium text-[var(--apple-gray6)]">
                        {project.company_name || '-'}
                      </td>
                      <td className="text-[var(--apple-gray2)] max-w-xs truncate">
                        {project.main_business?.substring(0, 40)}
                        {project.main_business && project.main_business.length > 40 && '...'}
                      </td>
                      <td className="text-[var(--apple-gray2)]">
                        <div className="flex flex-wrap gap-1">
                          {project.products?.slice(0, 2).map((product, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-[rgba(0,113,227,0.08)] text-[var(--apple-blue)]"
                            >
                              {product}
                            </span>
                          ))}
                          {project.products && project.products.length > 2 && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs bg-[var(--apple-bg)] text-[var(--apple-gray)]">
                              +{project.products.length - 2}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="text-right font-medium text-[var(--apple-gray6)]">
                        {formatCurrency(project.net_profit)}
                      </td>
                      <td className="text-right">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-[rgba(52,199,89,0.1)] text-[var(--apple-success)]">
                          {formatCurrency(project.financing_needs)}
                        </span>
                      </td>
                      <td className="text-center text-[var(--apple-gray)] text-sm">
                        {formatDate(project.created_at)}
                      </td>
                      <td className="text-center">
                        <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-2 rounded-lg hover:bg-[rgba(0,113,227,0.08)] text-[var(--apple-blue)] transition-colors">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                            </svg>
                          </button>
                          <button className="p-2 rounded-lg hover:bg-[rgba(255,59,48,0.08)] text-[var(--apple-error)] transition-colors">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="apple-btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <svg className="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              上一页
            </button>
            <div className="flex items-center gap-2">
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let pageNum
                if (totalPages <= 5) {
                  pageNum = i + 1
                } else if (page <= 3) {
                  pageNum = i + 1
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i
                } else {
                  pageNum = page - 2 + i
                }
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-10 h-10 rounded-full text-sm font-medium transition-all ${
                      page === pageNum
                        ? 'bg-[var(--apple-gray6)] text-white'
                        : 'text-[var(--apple-gray2)] hover:bg-[rgba(0,0,0,0.04)]'
                    }`}
                  >
                    {pageNum}
                  </button>
                )
              })}
            </div>
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="apple-btn-secondary disabled:opacity-50 disabled:cursor-not-allowed"
            >
              下一页
              <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        )}
      </section>
    </div>
  )
}
