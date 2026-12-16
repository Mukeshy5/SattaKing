import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Pencil, Plus, Power, Trash2 } from 'lucide-react'
import { Badge, Confirm, Field, Load, Modal, PageTitle, Submit, Table } from '../components/UI'
import { values } from '../services/format'
import { useAction, useData } from '../hooks/data'

const initialGame = { openTime: '09:00', deadline: '17:55', closeTime: '18:00', resultTime: '18:15', minNumber: 0, maxNumber: 99, multiplier: 2, active: true }
function payload(item, games) {
  const allowed = games ? [...Object.keys(initialGame), 'name', 'cityId'] : ['name','code','active']
  return Object.fromEntries(allowed.map(k => [k, item[k]]))
}

function Editor({ games, item, cities, save, busy, close }) {
  const title = (item._id ? 'Edit ' : 'Add ') + (games ? 'game' : 'city')
  function submit(e) {
    e.preventDefault()
    const data = values(e.currentTarget)
    data.active = data.active === 'on'
    if (games) {
      data.cityId = item._id ? item.cityId : data.cityId
      for (const k of ['minNumber','maxNumber','multiplier']) data[k] = Number(data[k])
    }
    save(data, item._id)
  }
  return <Modal title={title} close={close}><form onSubmit={submit} className="form-grid">
    {games && <Field wide label="City"><select name="cityId" required defaultValue={item.cityId || ''} disabled={!!item._id}>
      <option value="">Select a city</option>{cities.map(c => <option value={c._id} key={c._id}>{c.name} ({c.code})</option>)}</select></Field>}
    <Field wide={games} label={games ? 'Game name' : 'City name'} name="name" defaultValue={item.name} minLength={2} maxLength={60}/>
    {games ? <>
      {[['openTime','Opens'],['deadline','Prediction deadline'],['closeTime','Closes'],['resultTime','Declaration']].map(([k,l]) =>
        <Field key={k} name={k} label={l+' (IST)'} type="time" defaultValue={item[k]} />)}
      <Field label="Minimum number" type="number" name="minNumber" min={0} max={9999} defaultValue={item.minNumber}/>
      <Field label="Maximum number" type="number" name="maxNumber" min={1} max={9999} defaultValue={item.maxNumber}/>
      <Field wide label="Reward multiplier (1–100×)" type="number" name="multiplier" min={1} max={100} defaultValue={item.multiplier}/>
      <p className="hint wide">Daily, same-day rounds. Existing predictions keep their original multiplier.</p>
    </> : <Field name="code" label="City code" defaultValue={item.code} pattern="[a-zA-Z0-9\-]{2,12}" maxLength={12}/>}
    <label className="wide check"><input type="checkbox" name="active" defaultChecked={item.active}/> Enabled</label>
    <Submit className="primary wide" busy={busy}>{item._id ? 'Save changes' : title}</Submit>
  </form></Modal>
}

export default function Manage({ games = false }) {
  const cities = useData('/cities')
  const rounds = useData('/games')
  const [params, setParams] = useSearchParams()
  const [editing, setEditing] = useState(games && params.has('city') ? { ...initialGame, cityId: params.get('city') } : null)
  const [confirm, setConfirm] = useState(null)
  const [search, setSearch] = useState('')
  const { run, busy } = useAction()
  const base = games ? '/admin/games' : '/admin/cities'
  function close() { setEditing(null); setConfirm(null); if (params.size) setParams({}, {replace: true}) }
  function save(data, id) {
    run(base + (id ? '/' + id : ''), id ? 'PUT' : 'POST', data, 'Changes saved', close)
  }
  const filtered = (games ? rounds : cities).data?.filter(r => [r.name, r.code, r.city?.name].join(' ').toLowerCase().includes(search.toLowerCase()))
  return <>
    <PageTitle title={games ? 'Games' : 'Cities'} sub={games ? 'Configure daily rounds, deadlines and scoring.' : 'Add a city, then set up its games.'}>
      {games && !cities.data?.length ? <Link to="/admin/cities" className="btn gold"><Plus/>Add city first</Link> :
        <button className="btn gold" onClick={() => setEditing(games ? initialGame : {active:true})}><Plus/>Add {games ? 'game' : 'city'}</button>}
    </PageTitle>
    <div className="panel">
      <div className="filters"><input type="search" aria-label="Search" placeholder={games ? 'Search games or cities' : 'Search cities or codes'} value={search} onChange={e => setSearch(e.target.value)}/></div>
      <Load state={cities}><Load state={rounds}>
        <Table rows={filtered} empty={search ? 'No matches' : games ? 'No games yet' : 'No cities yet'} headers={games ? ['Game','Schedule (IST)','Deadline','Result','Range · reward','Status','Actions'] : ['City','Code','Games','Status','Actions']}>
          {r => <>
            <td><strong>{r.name}</strong>{games && <small>{r.city.name}</small>}</td>
            {games ? <><td>{r.openTime} – {r.closeTime}</td><td>{r.deadline}</td><td>{r.resultTime}</td><td>{r.minNumber}–{r.maxNumber} · {r.multiplier}×</td></> :
              <><td>{r.code}</td><td>{rounds.data?.filter(g => g.cityId === r._id).length} <Link className="text-link ml-2" to={'/admin/games?city=' + r._id}>Add game <ArrowRight/></Link></td></>}
            <td><Badge value={r.active ? 'Enabled' : 'Inactive'}/></td>
            <td><div className="actions">
              <button className="icon-btn" title="Edit" aria-label={'Edit ' + r.name} onClick={() => setEditing(r)}><Pencil/></button>
              <button className="icon-btn" title={r.active ? 'Disable' : 'Enable'} aria-label="Toggle status" onClick={() => setConfirm({ r })}><Power/></button>
              {!games && <button className="icon-btn red" aria-label={'Remove ' + r.name} onClick={() => setConfirm({r, remove:true})}><Trash2/></button>}
            </div></td>
          </>}
        </Table>
      </Load></Load>
    </div>
    {editing && cities.data && <Editor games={games} item={editing} cities={cities.data} save={save} busy={busy} close={close}/>}
    {confirm && <Confirm title={(confirm.remove ? 'Remove ' : confirm.r.active ? 'Disable ' : 'Enable ') + confirm.r.name + '?'}
      message={confirm.remove ? 'The city and games will be archived. Results and credit history will be kept.' : 'This changes availability for all players.'}
      danger={confirm.remove} close={close} busy={busy} submit={() => confirm.remove ? run(base + '/' + confirm.r._id, 'DELETE', {}, 'City removed', close) :
        save({ ...payload(confirm.r, games), active: !confirm.r.active }, confirm.r._id)} />}
  </>
}
