import {summarize} from './metrics.js'

const $ = id => document.getElementById(id)
const fmt = n => n.toLocaleString('en-US')
const pct = n => n == null ? '—' : n.toFixed(2) + '%'
const short = date => new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'})
const ms = row => row?.p95_ms == null ? '—' : fmt(row.p95_ms) + ' ms'
const text = (id, value) => $(id).textContent = value
const service = $('service'), from = $('from'), to = $('to')
let data, services, days

function chart(daily, count) {
  const max = Math.max(0.1, Math.ceil(Math.max(...daily.map(d => d.rate))*10)/10)
  const root = $('chart')
  root.replaceChildren()
  for (let i=0; i<=4; i++) {
    const line = document.createElement('span')
    line.style.bottom = i*25+'%'
    line.textContent = pct(max*i/4)
    root.append(line)
  }
  for (const [i,d] of daily.entries()) {
    const bar = document.createElement('button')
    const info = short(d.date) + ' · ' + pct(d.rate) + (d.coverage<count ? ' (partial)' : '')
    bar.setAttribute('aria-label',info)
    bar.title = info
    bar.style.setProperty('--height', (100*d.rate/max)+'%')
    if (d.coverage<count) bar.className='partial'
    if (i % Math.ceil(daily.length/5) === 0) bar.dataset.label = short(d.date)
    bar.onmouseenter = bar.onfocus = bar.onclick = () => text('point',info)
    root.append(bar)
  }
  text('point',root.lastChild.title)
}

function table(rows, length) {
  const body = document.querySelector('tbody')
  body.replaceChildren()
  for (const s of rows) {
    if (!s.service.includes($('search').value.trim().toLowerCase())) continue
    const row = body.insertRow()
    const link = document.createElement('button')
    link.textContent = s.service
    link.onclick = () => select(s.service)
    row.insertCell().append(link)
    if (s.count < length) row.cells[0].append(' · '+s.count+'/'+length+' days')
    const delta = s.change == null ? '—' : (s.change>0?'+':'') + s.change.toFixed(2)+' pp'
    for (const value of [s.count?fmt(s.requests):'—',s.count?fmt(s.errors):'—',pct(s.rate),delta,ms(s.latest)]) {
      row.insertCell().textContent = value
    }
    if (s.change >= 0.25) row.cells[4].className='alert'
  }
  $('empty').hidden = !!body.rows.length
}

function select(name) {
  service.value=name
  $('search').value=''
  render()
  window.scrollTo(0,0)
}

function render() {
  const dates = days.filter(d => d>=from.value && d<=to.value)
  const names = service.value ? [service.value] : services
  const rows = data.filter(r => dates.includes(r.date) && names.includes(r.service))
  $('results').hidden = !rows.length
  $('message').hidden = !!rows.length
  if (!rows.length) {
    text("period","No matching records")
    text('message', !dates.length ? 'Choose a valid date range within the export.' : 'No records for this selection. Try another date or service.')
    return
  }
  const stats = summarize(rows, dates, names)
  const top = stats.rising || stats.byService[0]
  const expected = dates.length*names.length
  text('period',short(dates[0])+' – '+short(dates.at(-1))+', '+dates[0].slice(0,4)+'  ·  '+names.length+' service'+(names.length===1?'':'s'))
  text('requests',fmt(stats.requests))
  text('errors',fmt(stats.errors))
  text('rate',pct(stats.rate))
  text('coverage',rows.length+' of '+expected+' service-days recorded')
  text('impact',fmt(Math.round(stats.errors/dates.length))+' errors per calendar day')
  chart(stats.daily,names.length)
  text('badge',stats.rising?'↑   Rising error rate':'Error review')
  text('title',top.service)
  const detail = stats.rising
    ? 'Error rate rose from '+pct(top.previous)+' to '+pct(top.current)+' across the last two weeks.'
    : fmt(top.errors)+' errors in the selected period.'+(names.length>1?' Highest error count in this view.':'')
  text('reason',detail + (top.latest?.p95_ms != null ? ' On '+short(dates.at(-1))+', p95 latency was '+ms(top.latest)+'.':''))
  text('inspect',service.value?'All services →':'Inspect service →')
  $('inspect').onclick = () => select(service.value?'':top.service)
  $('search').oninput = () => table(stats.byService,dates.length)
  table(stats.byService,dates.length)
}

async function start() {
  const response = await fetch('/api/usage')
  if (!response.ok) throw Error('Usage unavailable')
  const result = await response.json()
  data = result.data
  services = [...new Set(data.map(r => r.service))].sort()
  days = []
  for (let t=Date.parse(data[0].date); t<=Date.parse(data.at(-1).date); t+=86400000) {
    days.push(new Date(t).toISOString().slice(0,10))
  }
  for (const name of services) {
    service.add(new Option(name,name))
    for (const date of days) {
      if (!data.some(r => r.date===date && r.service===name)) result.notes.push(date+' · '+name+' — missing. No values inferred.')
    }
  }
  text('notes','Data notes ('+result.notes.length+')')
  text('summary',data.length+' usable records across '+services.length+' services in the full export.')
  for (const note of result.notes.sort()) {
    const li = document.createElement('li')
    li.textContent=note
    document.querySelector('ul').append(li)
  }
  $('notes').onclick=()=>document.querySelector('dialog').showModal()
  for (const input of [from,to]) {
    input.min=days[0]
    input.max=days.at(-1)
    input.onchange=render
  }
  service.onchange=()=>select(service.value)
  $('reset').onclick=()=>{
    from.value=days[0]
    to.value=days.at(-1)
    select('')
  }
  $('reset').click()
}
start().catch(error=>{
  console.error(error)
  text('message','Could not load usage. Check the server and refresh.')
})
