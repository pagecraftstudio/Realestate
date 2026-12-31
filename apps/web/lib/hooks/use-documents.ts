'use client'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export type RelatedType = 'CUSTOMER' | 'DEAL'
export interface DocumentRow { id: string; name: string; fileSizeBytes: number | null; createdAt: string }

export const useDocuments = (type: RelatedType, id: string, enabled: boolean) =>
  useQuery({
    queryKey: ['documents', type, id],
    queryFn: async () => (await api.get<DocumentRow[]>(`/api/v1/documents/${type}/${id}`)).data,
    enabled,
  })

export function useUploadDocument(type: RelatedType, id: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => {
      const body = new FormData()
      // Fields go before the file: the server only reads the ones that arrive first.
      body.append('relatedType', type)
      body.append('relatedId', id)
      body.append('name', file.name.slice(0, 255))
      body.append('file', file)
      return api.post('/api/v1/documents/upload', body, { headers: { 'Content-Type': 'multipart/form-data' } })
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', type, id] }),
  })
}

export function useDeleteDocument() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/api/v1/documents/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  })
}

export async function openDocument(id: string) {
  // Opened before the request so tablet browsers do not block it as a pop-up.
  const tab = window.open('', '_blank')
  try {
    const { data } = await api.get<{ url: string }>(`/api/v1/documents/${id}/download`)
    if (tab) { tab.opener = null; tab.location.href = data.url }
    else window.location.href = data.url
  } catch (error) {
    tab?.close()
    throw error
  }
}
