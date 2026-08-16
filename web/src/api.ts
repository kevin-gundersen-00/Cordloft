import type { CordageJob, JobStatus, LineType, SpliceType } from './types'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  })

  if (!response.ok) {
    let detail = `Request failed (${response.status})`
    try {
      const body = (await response.json()) as { message?: string | string[] }
      if (Array.isArray(body.message)) {
        detail = body.message.join(', ')
      } else if (body.message) {
        detail = body.message
      }
    } catch {
      // keep default detail
    }
    throw new Error(detail)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export const api = {
  listJobs: (params?: {
    status?: JobStatus
    line?: LineType
    splice?: SpliceType
    tag?: string
    q?: string
  }) => {
    const query = new URLSearchParams()
    if (params?.status) query.set('status', params.status)
    if (params?.line) query.set('line', params.line)
    if (params?.splice) query.set('splice', params.splice)
    if (params?.tag) query.set('tag', params.tag)
    if (params?.q) query.set('q', params.q)
    const suffix = query.toString() ? `?${query}` : ''
    return request<CordageJob[]>(`/api/jobs${suffix}`)
  },
  createJob: (payload: {
    code: string
    customer: string
    vessel: string
    lineType: LineType
    spliceType: SpliceType
    diameterMm: number
    lengthM: number
    dueOn: string
    notes?: string
    tags?: string[]
  }) =>
    request<CordageJob>('/api/jobs', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  removeJob: (id: string) =>
    request<void>(`/api/jobs/${id}`, { method: 'DELETE' }),
  advance: (id: string) =>
    request<CordageJob>(`/api/jobs/${id}/advance`, { method: 'POST' }),
}
