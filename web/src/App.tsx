import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { api } from './api'
import type { CordageJob, JobStatus, LineType, SpliceType } from './types'

const STATUSES: JobStatus[] = [
  'quoted',
  'measuring',
  'splicing',
  'whipping',
  'ready',
  'delivered',
]

function formatDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T12:00:00`))
}

function statusLabel(status: JobStatus): string {
  return status
}

export default function App() {
  const [jobs, setJobs] = useState<CordageJob[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [statusFilter, setStatusFilter] = useState<JobStatus | ''>('')
  const [query, setQuery] = useState('')

  const [code, setCode] = useState('')
  const [customer, setCustomer] = useState('')
  const [vessel, setVessel] = useState('')
  const [lineType, setLineType] = useState<LineType>('dock')
  const [spliceType, setSpliceType] = useState<SpliceType>('eye')
  const [diameterMm, setDiameterMm] = useState(12)
  const [lengthM, setLengthM] = useState(15)
  const [dueOn, setDueOn] = useState(new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [tags, setTags] = useState('')

  const selected = useMemo(
    () => jobs.find((job) => job.id === selectedId) ?? null,
    [jobs, selectedId],
  )

  async function refreshList(preferId?: string) {
    const list = await api.listJobs({
      status: statusFilter || undefined,
      q: query.trim() || undefined,
    })
    setJobs(list)
    const nextId =
      preferId && list.some((job) => job.id === preferId)
        ? preferId
        : (list[0]?.id ?? null)
    setSelectedId(nextId)
    return nextId
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoading(true)
        setError(null)
        await refreshList()
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [statusFilter])

  async function runAction(action: () => Promise<void>) {
    try {
      setBusy(true)
      setError(null)
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed')
    } finally {
      setBusy(false)
    }
  }

  async function onSearch(event: FormEvent) {
    event.preventDefault()
    await runAction(async () => {
      await refreshList(selectedId ?? undefined)
    })
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault()
    await runAction(async () => {
      const job = await api.createJob({
        code,
        customer,
        vessel,
        lineType,
        spliceType,
        diameterMm,
        lengthM,
        dueOn,
        notes: notes || undefined,
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      })
      setCode('')
      setCustomer('')
      setVessel('')
      setNotes('')
      setTags('')
      await refreshList(job.id)
    })
  }

  async function onAdvance() {
    if (!selected) return
    await runAction(async () => {
      await api.advance(selected.id)
      await refreshList(selected.id)
    })
  }

  async function onRemove() {
    if (!selected) return
    await runAction(async () => {
      await api.removeJob(selected.id)
      await refreshList()
    })
  }

  return (
    <div className="page">
      <div className="atmosphere" aria-hidden="true" />

      <header className="hero">
        <p className="brand">Cordloft</p>
        <h1>Splice board for lines in the loft</h1>
        <p className="lede">
          Measure, splice, and whip dock lines, sheets, and halyards — one
          ticket from quote to delivery.
        </p>
        <a className="cta" href="#board">
          Open the board
        </a>
      </header>

      <main id="board" className="board">
        <div className="board-bar">
          <h2>Cordage jobs</h2>
          <form className="filters" onSubmit={onSearch}>
            <label>
              Status
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter((e.target.value || '') as JobStatus | '')
                }
              >
                <option value="">All</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </select>
            </label>
            <label className="grow">
              Search
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Code, customer, vessel…"
              />
            </label>
            <button type="submit" disabled={busy}>
              Apply
            </button>
          </form>
        </div>

        {error ? <p className="banner error">{error}</p> : null}
        {loading ? <p className="banner">Loading jobs…</p> : null}

        <div className="layout">
          <section className="rail" aria-label="Job list">
            {jobs.length === 0 && !loading ? (
              <p className="empty">No jobs match these filters.</p>
            ) : (
              <ul className="job-list">
                {jobs.map((job) => (
                  <li key={job.id}>
                    <button
                      type="button"
                      className={
                        job.id === selectedId ? 'job-item active' : 'job-item'
                      }
                      onClick={() => setSelectedId(job.id)}
                    >
                      <span className="job-code">{job.code}</span>
                      <span className="job-title">{job.vessel}</span>
                      <span className={`pill status-${job.status}`}>
                        {statusLabel(job.status)}
                      </span>
                      <span className="job-meta">
                        {job.lineType} · Ø{job.diameterMm} mm · {job.lengthM} m
                        · Due {formatDate(job.dueOn)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="detail" aria-label="Job detail">
            {selected ? (
              <>
                <div className="detail-head">
                  <div>
                    <p className="eyebrow">{selected.code}</p>
                    <h3>{selected.vessel}</h3>
                    <p className="muted">{selected.customer}</p>
                  </div>
                  <span className={`pill status-${selected.status}`}>
                    {statusLabel(selected.status)}
                  </span>
                </div>

                <dl className="facts">
                  <div>
                    <dt>Line</dt>
                    <dd>{selected.lineType}</dd>
                  </div>
                  <div>
                    <dt>Splice</dt>
                    <dd>{selected.spliceType}</dd>
                  </div>
                  <div>
                    <dt>Diameter</dt>
                    <dd>{selected.diameterMm} mm</dd>
                  </div>
                  <div>
                    <dt>Length</dt>
                    <dd>{selected.lengthM} m</dd>
                  </div>
                  <div>
                    <dt>Due</dt>
                    <dd>{formatDate(selected.dueOn)}</dd>
                  </div>
                  <div>
                    <dt>Tags</dt>
                    <dd>
                      {selected.tags.length ? selected.tags.join(', ') : '—'}
                    </dd>
                  </div>
                </dl>

                {selected.notes ? (
                  <p className="notes">{selected.notes}</p>
                ) : null}

                <div className="actions">
                  <button
                    type="button"
                    onClick={onAdvance}
                    disabled={busy || selected.status === 'delivered'}
                  >
                    Advance status
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={onRemove}
                    disabled={busy}
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <p className="empty">Select a job to see the ticket.</p>
            )}
          </section>

          <section className="compose" aria-label="New job">
            <h3>New splice job</h3>
            <form className="form" onSubmit={onCreate}>
              <label>
                Code
                <input
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="CL-210"
                />
              </label>
              <label>
                Customer
                <input
                  required
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                />
              </label>
              <label>
                Vessel
                <input
                  required
                  value={vessel}
                  onChange={(e) => setVessel(e.target.value)}
                />
              </label>
              <div className="row">
                <label>
                  Line type
                  <select
                    value={lineType}
                    onChange={(e) => setLineType(e.target.value as LineType)}
                  >
                    <option value="dock">Dock</option>
                    <option value="sheet">Sheet</option>
                    <option value="halyard">Halyard</option>
                    <option value="anchor">Anchor</option>
                    <option value="mooring">Mooring</option>
                  </select>
                </label>
                <label>
                  Splice
                  <select
                    value={spliceType}
                    onChange={(e) =>
                      setSpliceType(e.target.value as SpliceType)
                    }
                  >
                    <option value="eye">Eye</option>
                    <option value="end">End</option>
                    <option value="short">Short</option>
                  </select>
                </label>
              </div>
              <div className="row">
                <label>
                  Diameter (mm)
                  <input
                    type="number"
                    min={4}
                    max={40}
                    required
                    value={diameterMm}
                    onChange={(e) => setDiameterMm(Number(e.target.value))}
                  />
                </label>
                <label>
                  Length (m)
                  <input
                    type="number"
                    min={1}
                    max={200}
                    required
                    value={lengthM}
                    onChange={(e) => setLengthM(Number(e.target.value))}
                  />
                </label>
              </div>
              <label>
                Due on
                <input
                  type="date"
                  required
                  value={dueOn}
                  onChange={(e) => setDueOn(e.target.value)}
                />
              </label>
              <label>
                Tags
                <input
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                  placeholder="marina, rush"
                />
              </label>
              <label>
                Notes
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </label>
              <button type="submit" disabled={busy}>
                Add to board
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  )
}
