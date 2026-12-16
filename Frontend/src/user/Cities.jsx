import { useState } from 'react'
import { Link, useParams, useSearchParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Clock3, Coins, MapPin, Search } from 'lucide-react'
import { useData, useAction, useSession } from '../hooks/data'
import { Badge, Confirm, Empty, Field, Load, PageTitle, Submit } from '../components/UI'
import { day, number, pick, values } from '../services/format'
import History from '../pages/History'

export function GameCards({ rows }) {
  if (!rows.length) return <div className="panel"><Empty title="No games available" icon={Building2}><p>City games appear here when the administrator enables them.</p></Empty></div>
  return <div className="cards">{rows.map(g =>
    <Link className="panel game-card" key={g._id} to={'/city/' + g.cityId + '?game=' + g._id}>
      <div className="spread"><div className="row"><div className="icon-tile"><Building2/></div><div><h3>{g.city.name}</h3><p>{g.name}</p></div></div><Badge value={g.state}/></div>
      <div className="schedule">
        <span><Clock3/>{g.openTime} – {g.closeTime} IST</span>
        <span><CalendarDays/>Deadline {g.deadline} · Result {g.resultTime}</span>
      </div>
      <div className="spread border-top"><div className="row">Latest result <b>{pick(g.latest?.winningNumber)}</b></div>
        <span className="text-link">{g.state === 'Open' ? 'Play now' : 'View game'}<ArrowRight/></span></div>
    </Link>)}</div>
}
export function Cities() {
  const games = useData('/games')
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  return <>
    <PageTitle title="City games" sub="Select a city game to view the schedule and make a prediction." />
    <div className="row wrap">
      <div className="control has-icon search"><Search size={18}/><input type="search" placeholder="Find a city or game" aria-label="Find a city or game" value={q} onChange={e => setQ(e.target.value)}/></div>
      <select className="compact" aria-label="Game status" value={status} onChange={e => setStatus(e.target.value)}>
        <option value="">All statuses</option>{['Open','Upcoming','Locked','Closed','Published'].map(s => <option key={s}>{s}</option>)}</select>
    </div>
    <Load state={games}>{data => <GameCards rows={data.filter(g => (!status || status === g.state) && (g.city.name+' '+g.name+' '+g.city.code).toLowerCase().includes(q.trim().toLowerCase()))}/>}</Load>
  </>
}

function Predict({ game }) {
  const { me } = useSession()
  const { run, busy } = useAction()
  const [selected, setSelected] = useState('')
  const [points, setPoints] = useState('')
  const [review, setReview] = useState(null)
  const navigate = useNavigate()
  const size = game.maxNumber - game.minNumber + 1
  function verify(e) {
    e.preventDefault()
    setReview({ cityId: game.cityId, gameId: game._id, date: values(e.currentTarget).date, selectedNumber: Number(selected), points: Number(points) })
  }
  if (game.state !== 'Open') return <Empty title={game.state === 'Published' ? 'Result published' : 'Predictions are closed'} icon={Clock3}>
    <p>{game.state === 'Upcoming' ? 'This game opens at ' + game.openTime + ' IST.' : 'The next round opens tomorrow at ' + game.openTime + ' IST.'}</p>
  </Empty>
  return <form className="stack" onSubmit={verify}>
    <h2>Make a prediction</h2>
    <div className="form-grid">
      <Field label="Game date" type="date" key={game.today} name="date" defaultValue={game.today} min={game.today} max={game.today} />
      <Field label={'Number (' + game.minNumber + '–' + game.maxNumber + ')'} type="number" placeholder="Your pick" min={game.minNumber} max={game.maxNumber}
        value={selected} onChange={e => setSelected(e.target.value)} />
    </div>
    {size <= 100 && <div className="picker">{Array.from({length: size}, (_,i) => i + game.minNumber).map(n =>
      <button key={n} type="button" aria-pressed={selected !== '' && Number(selected) === n} onClick={() => setSelected(String(n))}>{pick(n)}</button>)}</div>}
    <Field label={'Virtual points · ' + number(me.balance) + ' available'} icon={Coins} type="number" min={1} max={Math.min(me.balance,1000000)}
      placeholder="Enter points" value={points} onChange={e => setPoints(e.target.value)}/>
    <p className="hint">Points are deducted on submission. A correct pick earns {game.multiplier}× your points{points > 0 ? ' (' + number(game.multiplier * points) + ' credits)' : ''}.</p>
    <Submit className="gold" busy={busy} disabled={!me.balance}>Review prediction <ArrowRight /></Submit>
    {review && <Confirm title="Confirm prediction" action="Submit prediction" close={() => setReview(null)} busy={busy}
      message={'Use ' + number(review.points) + ' credits to pick ' + pick(review.selectedNumber) + ' for ' + game.city.name + ' · ' + game.name + ' on ' + day(review.date) + '?'}
      submit={() => run('/predictions', 'POST', review, 'Prediction submitted', () => navigate('/predictions'))}/>}
  </form>
}
export function City() {
  const { id } = useParams()
  const [params, change] = useSearchParams()
  const games = useData('/games')
  const list = games.data?.filter(g => g.cityId === id) || []
  const active = list.find(g => g._id === params.get('game')) || list[0]
  return <><Link to="/cities" className="text-link"><ArrowLeft/> All city games</Link>
    <Load state={games}>{active ? <>
      <PageTitle title={active.city.name} sub={active.city.code}>
        <select className="compact" value={active._id} aria-label="Select game" onChange={e => change({game:e.target.value})}>
          {list.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}</select>
      </PageTitle>
      <div className="split">
        <div className="panel padded stack">
          <div className="spread"><h2 className="row"><MapPin/>{active.name}</h2><Badge value={active.state}/></div>
          {[['Opening',active.openTime+' IST'],['Deadline',active.deadline+' IST'],['Closing',active.closeTime+' IST'],['Result declaration',active.resultTime+' IST'],['Scoring',active.multiplier+'×']].map(([label,value]) =>
            <div key={label} className="spread"><span className="muted">{label}</span><b>{value}</b></div>)}
          <div className="review"><span className="ball">{pick(active.latest?.winningNumber)}</span><div><h3>Latest result</h3><p>{active.latest ? day(active.latest.date) : 'No results yet'}</p></div></div>
        </div>
        <div className="panel padded"><Predict key={active._id} game={active}/></div>
      </div>
      <History city={id} results/>
    </> : <Empty title="This city is unavailable"/>}</Load>
  </>
}
