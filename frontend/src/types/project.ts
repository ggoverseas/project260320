export interface Project {
  id: string
  company_name: string
  project_lead: string
  main_business: string
  products: string[]
  industry_outlook: string
  net_profit: number | null
  financial_forecasts: Record<string, any>
  financing_needs: number | null
  raw_text: string
  original_file_path: string
  anonymous_pdf_path: string | null
  created_at: string
  updated_at: string
}

export interface FilterPreset {
  id: string
  name: string
  filters: Record<string, any>
  created_at: string
}
