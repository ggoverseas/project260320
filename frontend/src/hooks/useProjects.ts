import { useState, useEffect } from 'react'
import type { Project } from '../types/project'

export function useProjects() {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // TODO: fetch from API
  }, [])

  return { projects, setProjects, loading, setLoading, error, setError }
}
