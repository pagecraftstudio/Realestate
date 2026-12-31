'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type TemplateKind = 'contract' | 'reservation'
export type Templates = Record<TemplateKind, { name: string; uploadedAt: string } | null>

export const useTemplates = () =>
  useQuery({ queryKey: ['templates'], queryFn: async () => (await api.get<Templates>('/api/v1/templates')).data })

export function useSaveTemplate(kind: TemplateKind) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      body.append('file', file)
      return api.post(`/api/v1/templates/${kind}`, body, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  })
}

export function useRemoveTemplate(kind: TemplateKind) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.delete(`/api/v1/templates/${kind}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['templates'] }),
  })
}

/** Downloads need the signed-in request, so a plain link will not do. Resolves to an error message or ''. */
export async function downloadDocx(url: string, filename: string): Promise<string> {
  try {
    const { data } = await api.get<Blob>(url, { responseType: 'blob' })
    const href = URL.createObjectURL(data)
    const a = Object.assign(document.createElement('a'), { href, download: filename })
    a.click()
    setTimeout(() => URL.revokeObjectURL(href), 10_000)
    return ''
  } catch (error) {
    const body = (error as { response?: { data?: Blob } }).response?.data
    const text = body ? await body.text() : ''
    try { return (JSON.parse(text) as { message?: string }).message || 'Error' } catch { return 'Error' }
  }
}
