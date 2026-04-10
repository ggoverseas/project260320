import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import ProjectList from './pages/ProjectList'
import ProjectImport from './pages/ProjectImport'
import ProjectSearch from './pages/ProjectSearch'
import ProjectExport from './pages/ProjectExport'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/projects" replace />} />
          <Route path="projects" element={<ProjectList />} />
          <Route path="import" element={<ProjectImport />} />
          <Route path="search" element={<ProjectSearch />} />
          <Route path="export" element={<ProjectExport />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App
