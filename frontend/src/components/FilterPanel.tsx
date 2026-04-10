import type { FilterPreset } from '../types/project'

interface FilterPanelProps {
  filters: Record<string, any>
  onFilterChange: (filters: Record<string, any>) => void
  presets?: FilterPreset[]
  onPresetSave?: (name: string, filters: Record<string, any>) => void
}

export default function FilterPanel({ filters, onFilterChange, presets }: FilterPanelProps) {
  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="font-semibold mb-4">筛选条件</h3>
      <div className="space-y-4">
        <div>
          <label className="block text-sm text-gray-600">行业</label>
          <input
            type="text"
            value={filters.industry || ''}
            onChange={(e) => onFilterChange({ ...filters, industry: e.target.value })}
            className="mt-1 w-full border rounded px-3 py-2"
            placeholder="输入行业关键词"
          />
        </div>
        <div>
          <label className="block text-sm text-gray-600">净利润范围</label>
          <div className="flex gap-2">
            <input
              type="number"
              value={filters.net_profit_min || ''}
              onChange={(e) => onFilterChange({ ...filters, net_profit_min: e.target.value })}
              className="mt-1 flex-1 border rounded px-3 py-2"
              placeholder="最小值"
            />
            <input
              type="number"
              value={filters.net_profit_max || ''}
              onChange={(e) => onFilterChange({ ...filters, net_profit_max: e.target.value })}
              className="mt-1 flex-1 border rounded px-3 py-2"
              placeholder="最大值"
            />
          </div>
        </div>
        {presets && presets.length > 0 && (
          <div>
            <label className="block text-sm text-gray-600">预设筛选</label>
            <select
              onChange={(e) => {
                const preset = presets.find(p => p.id === e.target.value)
                if (preset) onFilterChange(preset.filters)
              }}
              className="mt-1 w-full border rounded px-3 py-2"
            >
              <option value="">选择预设</option>
              {presets.map(preset => (
                <option key={preset.id} value={preset.id}>{preset.name}</option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  )
}
