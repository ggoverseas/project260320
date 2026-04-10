import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Project } from '../types/project'

interface FilterState {
  industry: string
  netProfitMin: string
  netProfitMax: string
  financingNeedsMin: string
  financingNeedsMax: string
  keywords: string
}

const defaultFilters: FilterState = {
  industry: '',
  netProfitMin: '',
  netProfitMax: '',
  financingNeedsMin: '',
  financingNeedsMax: '',
  keywords: '',
}

const exampleQueries = [
  '医药行业项目',
  '人工智能行业，年净利润超过1000万元',
  '融资需求在5000万以下的项目',
]

export default function ProjectSearch() {
  const [nlQuery, setNlQuery] = useState('')
  const [filters, setFilters] = useState<FilterState>(defaultFilters)
  const [useNaturalLanguage, setUseNaturalLanguage] = useState(true)
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [presets, setPresets] = useState<{id: string; name: string; filters: FilterState}[]>([])
  const [showExamples, setShowExamples] = useState(true)

  useEffect(() => {
    fetchPresets()
  }, [])

  const fetchPresets = async () => {
    try {
      const response = await fetch('/api/projects/presets')
      if (response.ok) {
        const data = await response.json()
        setPresets(data)
      }
    } catch (err) {
      console.error('获取预设失败', err)
    }
  }

  const handleNlSearch = async () => {
    if (!nlQuery.trim()) return

    setLoading(true)
    setSearched(true)
    setShowExamples(false)
    try {
      const response = await fetch(`/api/projects/search/nl?query=${encodeURIComponent(nlQuery)}`)
      if (response.ok) {
        const data = await response.json()
        setProjects(data.projects || [])
      }
    } catch (err) {
      console.error('搜索失败', err)
    } finally {
      setLoading(false)
    }
  }

  const handleFilterSearch = async () => {
    setLoading(true)
    setSearched(true)
    setShowExamples(false)

    const filterParams: Record<string, any> = {}
    if (filters.industry) filterParams.industry_filter = filters.industry
    if (filters.netProfitMin) filterParams.net_profit_min = parseFloat(filters.netProfitMin)
    if (filters.netProfitMax) filterParams.net_profit_max = parseFloat(filters.netProfitMax)
    if (filters.financingNeedsMin) filterParams.financing_needs_min = parseFloat(filters.financingNeedsMin)
    if (filters.financingNeedsMax) filterParams.financing_needs_max = parseFloat(filters.financingNeedsMax)
    if (filters.keywords) filterParams.keywords = filters.keywords.split(',').map(k => k.trim())

    try {
      const response = await fetch('/api/projects/search/filters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(filterParams),
      })
      if (response.ok) {
        const data = await response.json()
        setProjects(data.projects || [])
      }
    } catch (err) {
      console.error('筛选失败', err)
    } finally {
      setLoading(false)
    }
  }

  const handleSavePreset = async () => {
    const name = prompt('请输入预设名称：')
    if (!name) return

    try {
      const response = await fetch('/api/projects/presets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, filters }),
      })
      if (response.ok) {
        alert('预设保存成功')
        fetchPresets()
      }
    } catch (err) {
      alert('保存失败')
    }
  }

  const loadPreset = (preset: {id: string; name: string; filters: FilterState}) => {
    setFilters(preset.filters)
    setUseNaturalLanguage(false)
  }

  const resetFilters = () => {
    setFilters(defaultFilters)
    setNlQuery('')
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (value == null) return '-'
    return `${value.toLocaleString()} 万元`
  }

  const hasActiveFilters = filters.industry || filters.netProfitMin || filters.netProfitMax ||
    filters.financingNeedsMin || filters.financingNeedsMax || filters.keywords

  return (
    <div className="space-y-10">
      <section className="hero-spacing pb-6">
        <div className="text-center mb-10">
          <h1 className="heading-1 mb-4">搜索筛选</h1>
          <p className="text-body max-w-2xl mx-auto">
            使用自然语言或精确筛选条件，快速找到目标项目
          </p>
        </div>

        <div className="apple-card p-8">
          <div className="flex items-center gap-2 mb-6">
            <button
              onClick={() => setUseNaturalLanguage(true)}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                useNaturalLanguage
                  ? 'bg-[var(--apple-gray6)] text-white'
                  : 'text-[var(--apple-gray2)] hover:bg-[rgba(0,0,0,0.04)]'
              }`}
            >
              自然语言搜索
            </button>
            <button
              onClick={() => setUseNaturalLanguage(false)}
              className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                !useNaturalLanguage
                  ? 'bg-[var(--apple-gray6)] text-white'
                  : 'text-[var(--apple-gray2)] hover:bg-[rgba(0,0,0,0.04)]'
              }`}
            >
              精确筛选
            </button>
          </div>

          {useNaturalLanguage && (
            <div className="space-y-4">
              <div className="apple-search">
                <input
                  type="text"
                  value={nlQuery}
                  onChange={(e) => setNlQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleNlSearch()}
                  placeholder="输入自然语言查询，例如：医药行业项目"
                  className="text-base"
                />
              </div>

              {showExamples && (
                <div className="animate-fade-in">
                  <p className="text-sm text-[var(--apple-gray)] mb-3">示例查询：</p>
                  <div className="flex flex-wrap gap-2">
                    {exampleQueries.map((query, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          setNlQuery(query)
                          setShowExamples(true)
                        }}
                        className="apple-pill hover:text-[var(--apple-blue)] hover:border-[var(--apple-blue)]"
                      >
                        {query}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={handleNlSearch}
                disabled={loading || !nlQuery.trim()}
                className="apple-btn-primary"
              >
                {loading ? (
                  <>
                    <div className="apple-spinner w-4 h-4 mr-2" />
                    搜索中...
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    开始搜索
                  </>
                )}
              </button>
            </div>
          )}

          {!useNaturalLanguage && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-[var(--apple-gray6)] mb-2">
                    行业关键词
                  </label>
                  <input
                    type="text"
                    value={filters.industry}
                    onChange={(e) => setFilters({...filters, industry: e.target.value})}
                    placeholder="如：医药、人工智能"
                    className="apple-input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[var(--apple-gray6)] mb-2">
                    关键词（逗号分隔）
                  </label>
                  <input
                    type="text"
                    value={filters.keywords}
                    onChange={(e) => setFilters({...filters, keywords: e.target.value})}
                    placeholder="如：机器人,AI"
                    className="apple-input"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--apple-gray6)] mb-3">
                  净利润范围（万元）
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    value={filters.netProfitMin}
                    onChange={(e) => setFilters({...filters, netProfitMin: e.target.value})}
                    placeholder="最小值"
                    className="apple-input flex-1"
                  />
                  <span className="text-[var(--apple-gray)]">至</span>
                  <input
                    type="number"
                    value={filters.netProfitMax}
                    onChange={(e) => setFilters({...filters, netProfitMax: e.target.value})}
                    placeholder="最大值"
                    className="apple-input flex-1"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--apple-gray6)] mb-3">
                  融资需求范围（万元）
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="number"
                    value={filters.financingNeedsMin}
                    onChange={(e) => setFilters({...filters, financingNeedsMin: e.target.value})}
                    placeholder="最小值"
                    className="apple-input flex-1"
                  />
                  <span className="text-[var(--apple-gray)]">至</span>
                  <input
                    type="number"
                    value={filters.financingNeedsMax}
                    onChange={(e) => setFilters({...filters, financingNeedsMax: e.target.value})}
                    placeholder="最大值"
                    className="apple-input flex-1"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={handleFilterSearch}
                  disabled={loading}
                  className="apple-btn-primary"
                >
                  {loading ? (
                    <>
                      <div className="apple-spinner w-4 h-4 mr-2" />
                      筛选中...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                      </svg>
                      开始筛选
                    </>
                  )}
                </button>
                {hasActiveFilters && (
                  <>
                    <button
                      onClick={handleSavePreset}
                      className="apple-btn-secondary"
                    >
                      <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                      </svg>
                      保存为预设
                    </button>
                    <button
                      onClick={resetFilters}
                      className="apple-btn-tertiary"
                    >
                      重置
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {presets.length > 0 && (
        <section className="animate-fade-in">
          <div className="apple-card p-6">
            <h3 className="text-sm font-semibold text-[var(--apple-gray)] uppercase tracking-wide mb-4">
              已保存的预设
            </h3>
            <div className="flex flex-wrap gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => loadPreset(preset)}
                  className="apple-pill"
                >
                  {preset.name}
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {searched && (
        <section className="animate-fade-in-up">
          <div className="apple-card overflow-hidden">
            <div className="px-6 py-4 border-b border-[var(--apple-border-light)] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg font-semibold text-[var(--apple-gray6)]">
                  搜索结果
                </span>
                <span className="px-3 py-1 rounded-full text-sm font-medium bg-[rgba(0,113,227,0.1)] text-[var(--apple-blue)]">
                  {projects.length} 个项目
                </span>
              </div>
              {projects.length > 0 && (
                <Link
                  to={`/export?ids=${projects.map(p => p.id).join(',')}`}
                  className="apple-btn-primary text-sm"
                >
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  导出推介书
                </Link>
              )}
            </div>

            {loading ? (
              <div className="p-12 text-center">
                <div className="apple-spinner mx-auto mb-4" style={{ width: 32, height: 32 }} />
                <p className="text-[var(--apple-gray)]">正在搜索...</p>
              </div>
            ) : projects.length === 0 ? (
              <div className="py-16 text-center">
                <div className="w-16 h-16 rounded-full bg-[var(--apple-bg)] flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-[var(--apple-gray)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-[var(--apple-gray6)] mb-2">没有找到匹配的项目</h3>
                <p className="text-[var(--apple-gray)] mb-6">尝试调整搜索条件或关键词</p>
                <button onClick={resetFilters} className="apple-btn-secondary">
                  清除筛选条件
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="apple-table">
                  <thead>
                    <tr>
                      <th className="w-12">
                        <span className="sr-only">选择</span>
                      </th>
                      <th>公司名称</th>
                      <th>主营业务</th>
                      <th className="text-right">净利润</th>
                      <th className="text-right">融资需求</th>
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((project) => (
                      <tr key={project.id} className="group">
                        <td>
                          <input
                            type="checkbox"
                            defaultChecked
                            className="w-4 h-4 rounded border-[var(--apple-border)] text-[var(--apple-blue)] focus:ring-[var(--apple-blue)]"
                          />
                        </td>
                        <td className="font-medium text-[var(--apple-gray6)]">
                          {project.company_name || '-'}
                        </td>
                        <td className="text-[var(--apple-gray2)] max-w-md truncate">
                          {project.main_business?.substring(0, 50)}
                          {project.main_business && project.main_business.length > 50 && '...'}
                        </td>
                        <td className="text-right font-medium text-[var(--apple-gray6)]">
                          {formatCurrency(project.net_profit)}
                        </td>
                        <td className="text-right">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-sm font-medium bg-[rgba(52,199,89,0.1)] text-[var(--apple-success)]">
                            {formatCurrency(project.financing_needs)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
