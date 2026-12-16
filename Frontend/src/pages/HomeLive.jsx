import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, CalendarPlus, ChevronLeft, ChevronRight, MapPin, Radio, Timer } from 'lucide-react'
import { CityArt } from '../assets/CityArt'
import { day, pick } from '../services/format'
import { Badge } from '../components/UI'

const history = (city, game) => '/?view=history&city=' + city._id + (game ? '&game=' + game._id : '')
const localDate = (date, time) => new Date(date + 'T' + time + ':00+05:30')
const pad = n => String(n).padStart(2, '0')

function Countdown({ target }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(interval)
  }, [])
  const delta = Math.ceil((target - now) / 1000)
  if (delta <= 0) return <div className="cp-await"><Radio size={19}/> Awaiting publication</div>
  return <div className="cp-countdown" role="timer">
    {[[Math.floor(delta/3600),'Hrs'], [Math.floor(delta/60)%60,'Min'], [delta%60,'Sec']].map(([n, label]) =>
      <div key={label}><b>{pad(n)}</b><span>{label}</span></div>)}
  </div>
}

export function NextResult({ data }) {
  const open = data.cities.flatMap(city => city.games.filter(g => g.state !== 'Published').map(game => ({city, game})))
    .sort((a,b) => a.game.resultTime.localeCompare(b.game.resultTime))
  const { city, game } = open.find(r => r.game.resultTime > data.time) || open[0]
  return <section className="cp-next public-panel">
    <h2 className="row"><Timer size={21}/> Next result</h2>
    <div className="cp-next-line"><div><h3>{city.name}</h3><p>{game.name}</p></div><span>{game.resultTime} IST</span></div>
    <Countdown target={localDate(data.date,game.resultTime).getTime()}/>
    <a href="#schedules" className="text-link">See daily schedules <ArrowRight/></a>
  </section>
}

function calendarEntry(city, game, date, time) {
  const today = localDate(date, game.resultTime)
  if (time >= game.resultTime || game.state === 'Published') today.setUTCDate(today.getUTCDate()+1)
  const format = date => date.toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z'
  const escape = value => value.replace(/[\\,;]/g, c => '\\' + c)
  const text = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//CityPick//City results//EN','BEGIN:VEVENT',
    'UID:'+game._id+'-'+format(today)+'@citypick', 'DTSTAMP:'+format(localDate(date,time)),
    'DTSTART:'+format(today), 'DTEND:'+format(new Date(today.getTime()+600000)),
    'SUMMARY:CityPick result - '+escape(city.name)+' / '+escape(game.name),
    'DESCRIPTION:Check the CityPick board for the published number.',
    'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:CityPick result due','TRIGGER:-PT5M','END:VALARM',
    'END:VEVENT','END:VCALENDAR','',
  ].join('\r\n')
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(text)
}

function Schedule({ city, data, me }) {
  const [id, setId] = useState('')
  const game = city.games.find(g => g._id === id) || city.games[0]
  if (!game) return <div className="cp-no-round spread wrap">
    <div><h3>{city.name}</h3><p>The schedule will appear here when this city’s first game is enabled.</p></div>
    {me?.role === 'admin' && <Link className="text-link" to={'/admin/games?city='+city._id}>Add a game <ArrowRight/></Link>}
  </div>
  const steps = [
    ['Opens', game.openTime],['Prediction deadline', game.deadline],
    ['Closes', game.closeTime],['Scheduled result', game.resultTime],
  ]
  const tomorrow = data.time >= game.resultTime || game.state === 'Published'
  return <div className="cp-schedule">
    <div className="spread wrap">
      <div className="row wrap"><h3>{city.name} · {game.name}</h3><Badge value={game.state}/></div>
      {city.games.length > 1 && <select aria-label={'Select a game in '+city.name} value={game._id} onChange={e => setId(e.target.value)}>
        {city.games.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}
      </select>}
    </div>
    <ol className="cp-timeline">{steps.map(([title, at],i) =>
      <li key={title} className={(data.time >= at ? 'passed ' : '')+(i<3 && steps[i+1][1]<=data.time ? 'filled' : '')}>
        <span>{title}</span><strong>{at} <small>IST</small></strong>
      </li>)}</ol>
    <div className="cp-schedule-foot">
      <p>Pick <b>{pick(game.minNumber)}–{pick(game.maxNumber)}</b> · Correct picks earn <b>{game.multiplier}×</b> points</p>
      <div className="row wrap">
        <a className="text-link" href={calendarEntry(city,game,data.date,data.time)} download={'citypick-'+city.code+'-result.ics'}>
          <CalendarPlus/>Add {tomorrow ? 'tomorrow’s' : 'today’s'} result to calendar</a>
        <Link className="text-link" to={history(city,game)}>History <ArrowUpRight/></Link>
      </div>
    </div>
  </div>
}

function CitySchedules({ data, me }) {
  const [chosen, setChosen] = useState('')
  const { cities } = data
  const active = cities.find(c => c._id === chosen) || cities.find(c => c.games.length) || cities[0]
  if (!active) return null
  const start = Math.floor(cities.indexOf(active)/4)*4
  const visible = cities.slice(start,start+4)
  return <section id="schedules" className="home-section">
    <div className="home-heading">
      <div><h2>Explore city schedules</h2><p>Choose a city to see when the game opens and when to check back.</p></div>
      <div className="row">{cities.length > 4 && <>
        <button aria-label="Previous cities" className="icon-btn" disabled={!start} onClick={() => setChosen(cities[start-4]._id)}><ChevronLeft/></button>
        <button aria-label="Next cities" className="icon-btn" disabled={start+4>=cities.length} onClick={() => setChosen(cities[start+4]._id)}><ChevronRight/></button>
      </>}<Link className="text-link" to="/?view=cities">All cities <ArrowRight/></Link></div>
    </div>
    <div className="cp-postcards">
      {visible.map(c => <button key={c._id} className={'cp-postcard '+(/delhi|दिल्ली/i.test(c.name) ? 'sunset' : /vanarasi|varanasi|banaras|kashi|वाराणसी|बनारस/i.test(c.name) ? 'dusk' : 'bay')}
        aria-pressed={c._id === active._id} onClick={() => setChosen(c._id)}>
        <CityArt city={c.name}/>
        <span className="cp-city-copy">
          <span><MapPin size={14}/> {c.code}</span><strong>{c.name}</strong>
          <span>{c.games.length ? c.games.length+' daily game'+(c.games.length===1 ? '' : 's') : 'Schedule coming soon'}</span>
        </span>
      </button>)}
    </div>
    <Schedule city={active} data={data} me={me}/>
  </section>
}

function Week({ data }) {
  const rows = data.cities.flatMap(city => city.games.map(game => ({ city, game })))
  if (!rows.some(({game}) => game.recent?.some(n => n != null))) return null
  return <section className="home-section" id="weekly">
    <div className="home-heading"><div><h2>Seven days of results</h2>
      <p>Read across a game’s row to compare published numbers. A dash means no result was published for that date.</p></div>
      <Link className="text-link" to="/?view=history">Full history <ArrowRight/></Link>
    </div>
    <div className="cp-week public-panel table-wrap"><table>
      <thead><tr><th>City and game</th>{data.days.map(d =>
        <th key={d}>{d === data.date ? 'Today' : day(d).split(' ').slice(0,2).join(' ')}</th>)}</tr></thead>
      <tbody>{rows.map(({ city,game }) => <tr key={game._id}>
        <td><Link to={history(city,game)}>{city.name}<small>{game.name}</small></Link></td>
        {game.recent.map((n,i) => <td key={data.days[i]}>{n == null ? '—' :
          <Link aria-label={city.name+' '+game.name+', '+day(data.days[i])+', result '+pick(n)}
            to={history(city,game)+'&date='+data.days[i]}>{pick(n)}</Link>}</td>)}
      </tr>)}</tbody>
    </table></div>
  </section>
}

export function HomeLive({ data, me }) {
  return <><CitySchedules data={data} me={me}/><Week data={data}/></>
}
