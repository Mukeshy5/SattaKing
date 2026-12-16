import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, RotateCcw } from 'lucide-react'
import { useSession, useData } from '../hooks/data'
import { query } from '../services/api'
import { Badge, Load, PageTitle, Pager, Table } from '../components/UI'
import { day, number, pick, stamp } from '../services/format'
import Publish from '../admin/Publish'

export function Records({ rows, results, admin }) {
  const headers = results ? ['City & game','Game date','Winning number','Status','Declared (IST)',...(admin ? ['Admin'] : [])] :
    ['City & game','Game date','Your pick','Points','Result','Status','Reward']
  if (admin && !results) headers[2] = 'Pick'
  return <Table rows={rows} headers={headers} empty={results ? 'No results to show' : 'No predictions to show'}>
    {r => <><td><strong>{r.cityName}</strong><small>{r.gameName}</small></td><td>{day(r.date)}</td>
      {results ? <><td><span className={'ball mini ' + (!r.publishedAt ? 'blank' : '')}>{pick(r.winningNumber)}</span></td>
        <td><Badge value={r.status}/></td><td>{stamp(r.publishedAt)}</td>{admin && <td>{r.adminId?.email || '—'}</td>}</> :
        <><td><strong>{pick(r.selectedNumber)}</strong></td><td>{number(r.points)}</td><td>{pick(r.resultId?.winningNumber)}</td>
        <td><Badge value={r.status}/></td><td>{r.reward ? '+' + number(r.reward) : '—'}</td></>}
    </>}
  </Table>
}

export default function History({ results = false, userId, city = '' }) {
  const { me } = useSession()
  const admin = me.role === 'admin'
  const [params] = useSearchParams()
  const [filter, setFilter] = useState({ cityId: city, date: results && params.get('today') ? me.date : '' })
  const [page, setPage] = useState(1)
  const [adding, setAdding] = useState(false)
  const cities = useData('/cities')
  const games = useData('/games')
  const path = results ? '/results' : admin ? '/admin/predictions' : '/predictions/my'
  const state = useData(query(path, { ...filter, userId, page }))
  function update(key, value) {
    setPage(1)
    setFilter(prev => ({ ...prev, ...(key === 'cityId' && { gameId: '' }), [key]: value }))
  }
  const inline = userId || city
  return <>
    {!inline && <PageTitle title={results ? 'Result history' : 'My predictions'}
      sub={results ? 'Browse published numbers or check rounds with pending predictions.' : 'Track your picks and virtual rewards.'}>
      {results && admin && <button className="btn gold" disabled={!games.data?.length} onClick={() => setAdding(true)}><Plus/>Publish result</button>}
      {!results && <Link to="/cities" className="btn gold"><Plus/>New prediction</Link>}
    </PageTitle>}
    {admin && results && games.data?.length === 0 && <Link className="hint" to="/admin/games">Set up a city and game before publishing a result →</Link>}
    <div className="panel">
      {inline && <h2 className="panel-header">{results ? 'Result history' : 'Prediction history'}</h2>}
      <div className="filters">
        {!city && <select aria-label="Filter city" value={filter.cityId || ''} onChange={e => update('cityId', e.target.value)}>
          <option value="">All cities</option>{cities.data?.map(c => <option value={c._id} key={c._id}>{c.name}</option>)}</select>}
        <select aria-label="Filter game" value={filter.gameId || ''} onChange={e => update('gameId', e.target.value)}>
          <option value="">All games</option>{games.data?.filter(g => !filter.cityId || filter.cityId === g.cityId).map(g =>
            <option value={g._id} key={g._id}>{g.city.name} · {g.name}</option>)}</select>
        <input type="date" aria-label="Filter date" max={me.date} value={filter.date || ''} onChange={e => update('date', e.target.value)}/>
        <select aria-label="Filter status" value={filter.status || ''} onChange={e => update('status', e.target.value)}>
          {results ? <><option value="">Published</option><option>Pending</option></> : <><option value="">All statuses</option><option>Pending</option><option>Won</option><option>Lost</option></>}
        </select>
        <button aria-label="Reset filters" title="Reset filters" className="icon-btn" onClick={() => { setPage(1); setFilter({cityId: city}) }}><RotateCcw /></button>
      </div>
      <Load state={state}>{data => <><Records rows={data.items} admin={admin} results={results}/><Pager data={data} setPage={setPage}/></>}</Load>
    </div>
    {adding && <Publish cities={cities.data || []} games={games.data || []} close={() => setAdding(false)}/>}
  </>
}
