export function totals(rows) {
  let requests = 0, errors = 0
  for (const row of rows) {
    requests += row.requests
    errors += row.errors
  }
  return { requests, errors, rate: requests ? 100 * errors / requests : null }
}

export function summarize(rows, days, services) {
  const daily = days.map(date => {
    const records = rows.filter(row => row.date === date)
    return {date, ...totals(records), coverage: records.length}
  })
  const byService = services.map(service => {
    const records = rows.filter(row => row.service === service)
    const latest = records.find(row => row.date === days.at(-1))
    const week = days.slice(-7)
    const prev = days.slice(-14,-7)
    function weeklyRate(dates) {
      const group = records.filter(row => dates.includes(row.date))
      return group.length === 7 ? totals(group).rate : null
    }
    const current = weeklyRate(week)
    const previous = weeklyRate(prev)
    const change = current === null || previous === null ? null : current - previous
    return {service, ...totals(records), latest, previous, current, change, count:records.length}
  }).sort((a,b) => b.errors - a.errors)
  const rising = byService.filter(s => s.change >= 0.25).sort((a,b) => b.change - a.change)[0]
  return {...totals(rows), byService, daily, rising}
}
