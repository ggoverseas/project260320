import type { Project } from '../types/project'

interface ProjectTableProps {
  projects: Project[]
  onView?: (project: Project) => void
}

export default function ProjectTable({ projects, onView }: ProjectTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full bg-white rounded-lg">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-2 text-left">公司名称</th>
            <th className="px-4 py-2 text-left">项目负责人</th>
            <th className="px-4 py-2 text-left">主营业务</th>
            <th className="px-4 py-2 text-left">净利润</th>
            <th className="px-4 py-2 text-left">融资需求</th>
            <th className="px-4 py-2 text-left">操作</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="border-t hover:bg-gray-50">
              <td className="px-4 py-2">{project.company_name}</td>
              <td className="px-4 py-2">{project.project_lead}</td>
              <td className="px-4 py-2">{project.main_business}</td>
              <td className="px-4 py-2">
                {project.net_profit ? `¥${project.net_profit.toLocaleString()}` : '-'}
              </td>
              <td className="px-4 py-2">
                {project.financing_needs ? `¥${project.financing_needs.toLocaleString()}` : '-'}
              </td>
              <td className="px-4 py-2">
                <button
                  onClick={() => onView?.(project)}
                  className="text-blue-600 hover:underline"
                >
                  查看
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
