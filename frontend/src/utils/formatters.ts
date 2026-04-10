import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number | null): string {
  if (value === null) return '-'
  return `¥${value.toLocaleString()}`
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('zh-CN')
}
