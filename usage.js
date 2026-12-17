// One service per day, one region per service in this export.
export function clean(rows) {
  const notes = []
  const seen = new Map()
  const data = []
  for (const row of rows) {
    const {date, service, requests, errors, region, p95_ms, cost_usd} = row
    const label = date + ' · ' + service
    if (!service?.trim() || !/^\d{4}-\d\d-\d\d$/.test(date) ||
        !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date ||
        !Number.isSafeInteger(requests) || !Number.isSafeInteger(errors) ||
        requests < 0 || errors < 0 || errors > requests) {
      notes.push(label + ' — skipped invalid date, service or counts.')
      continue
    }
    const name = service.trim().toLowerCase()
    const key = date + ':' + name
    // Prefer the canonical spelling when two labels collide, regardless of input order.
    if (name !== service && rows.some(r => r.date === date && r.service === name)) {
      notes.push(label + ' — excluded because a separate ' + name + ' row exists. The service identity is uncertain.')
      continue
    }
    const signature = JSON.stringify([region, requests, errors, p95_ms, cost_usd])
    if (seen.has(key)) {
      if (seen.get(key) !== signature) throw Error('Conflicting daily totals for ' + label)
      notes.push(label + ' — counted an identical row only once.')
      continue
    }
    seen.set(key, signature)
    const latency = Number.isFinite(p95_ms) && p95_ms >= 0 ? p95_ms : null
    if (latency === null) notes.push(label + ' — p95 unavailable. Request and error counts retained.')
    if (cost_usd < 0) notes.push(label + ' — negative cost flagged for review. Cost is unused in reliability metrics.')
    data.push({date, service:name, region, requests, errors, p95_ms:latency})
  }
  if (!data.length) throw Error('No valid service records')
  return {data:data.sort((a,b) => a.date.localeCompare(b.date)), notes}
}
