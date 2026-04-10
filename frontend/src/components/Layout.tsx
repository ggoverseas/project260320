import { Outlet, Link, useLocation } from 'react-router-dom'
import { useState, useEffect } from 'react'

const navItems = [
  { path: '/projects', label: '项目列表' },
  { path: '/import', label: '导入项目' },
  { path: '/search', label: '搜索筛选' },
  { path: '/export', label: '导出推介书' },
]

export default function Layout() {
  const location = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [location.pathname])

  return (
    <div className="min-h-screen" style={{ background: 'var(--apple-bg)' }}>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? 'glass shadow-[0_2px_20px_rgba(0,0,0,0.06)]'
            : 'bg-transparent'
        }`}
      >
        <div className="container-apple">
          <div className="flex items-center justify-between h-16 md:h-20">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0071e3] to-[#5ac8fa] flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:shadow-xl group-hover:shadow-blue-500/30 transition-all duration-300">
                <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <span className="font-semibold text-lg text-[var(--apple-gray6)] tracking-tight hidden sm:block">
                并购项目储备库
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 ${
                      isActive
                        ? 'text-[var(--apple-gray6)] bg-[rgba(0,0,0,0.04)]'
                        : 'text-[var(--apple-gray2)] hover:text-[var(--apple-gray6)] hover:bg-[rgba(0,0,0,0.03)]'
                    }`}
                  >
                    {item.label}
                    {isActive && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[var(--apple-blue)]" />
                    )}
                  </Link>
                )
              })}
            </nav>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl hover:bg-[rgba(0,0,0,0.04)] transition-colors"
              aria-label="菜单"
            >
              <svg className="w-6 h-6 text-[var(--apple-gray6)]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden glass border-t border-[rgba(0,0,0,0.06)] animate-fade-in">
            <nav className="container-apple py-4 space-y-1">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`block px-4 py-3 rounded-xl text-base font-medium transition-all duration-200 ${
                      isActive
                        ? 'text-[var(--apple-blue)] bg-[rgba(0,113,227,0.08)]'
                        : 'text-[var(--apple-gray6)] hover:bg-[rgba(0,0,0,0.03)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
          </div>
        )}
      </header>

      <main className="pt-20 md:pt-24 pb-16">
        <div className="container-apple">
          <Outlet />
        </div>
      </main>

      <footer className="border-t border-[var(--apple-border-light)] py-8 mt-auto">
        <div className="container-apple">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-[var(--apple-gray)] text-sm">
            <p>© 2026 并购项目储备库. 保留所有权利.</p>
            <div className="flex items-center gap-6">
              <button className="hover:text-[var(--apple-gray6)] transition-colors">隐私政策</button>
              <button className="hover:text-[var(--apple-gray6)] transition-colors">使用条款</button>
              <button className="hover:text-[var(--apple-gray6)] transition-colors">联系我们</button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
