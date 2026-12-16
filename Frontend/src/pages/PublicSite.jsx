import { useEffect, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import {
  ArrowRight, BookOpen, Building2, CalendarDays, ChevronRight, Clock3, Crosshair, History, LayoutDashboard,
  ListFilter, MapPin, Radio, RefreshCw, Search, Trophy, UserRound, Zap,
} from 'lucide-react'
import { useSession } from '../hooks/data'
import { usePublicBoard, usePublicResults } from '../hooks/public'
import { Brand, Load, Pager } from '../components/UI'
import { day, pick, stamp } from '../services/format'
import Skyline from '../assets/Skyline'
import Auth from './Auth'
import { HomeLive, NextResult } from './HomeLive'
import { HomeGuide, SiteFooter } from './HomeGuide'
import './PublicSite.css'
import './HomeSections.css'

const tabs = [['live', Radio, 'Live results'], ['cities', Building2, 'All cities'], ['history', History, 'Result history']]
const url = view => view === 'live' ? '/' : '/?view=' + view
const dashboard = me => me?.role === 'admin' ? '/admin/dashboard' : '/dashboard'
const historyUrl = (city, game) => '/?view=history&city=' + city + (game ? '&game=' + game : '')
const clockFormat = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })
function Time() {
  const [time, setTime] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])
  return <time><Clock3/>{clockFormat.format(time).toUpperCase()} IST</time>
}

function Header({ view, me }) {
  const { search } = useLocation()
  return <header className="site-head"><div className="site-wrap">
    <Link to="/" aria-label="CityPick home"><Brand /></Link>
    <div className="site-links" role="navigation" aria-label="Public pages">
      {tabs.map(([key, Icon, title]) => <Link key={key} to={url(key)} aria-current={key === view ? 'page' : undefined}><Icon/>{title}</Link>)}
      <Link className="guide-nav" to="/#guide"><BookOpen/>How to play</Link>
      <Link className="guide-nav" to="/#faq">FAQs</Link>
    </div>
    <div className="actions">{me ?
      <Link className="btn primary" to={dashboard(me)}><LayoutDashboard/>Dashboard</Link> : <>
        <Link className="btn outline-btn" to={'/login'+search}><UserRound/>Log in</Link>
        <Link className="btn gold" to={'/register'+search}>Sign up<ArrowRight/></Link>
      </>}</div>
  </div></header>
}

function Hero({ view, data, connected }) {
  const [first, last] = { live: ['Live city','results'], cities: ['All','cities'], history: ['Result','history'] }[view]
  return <section className="result-hero">
    <div className="hero-copy">
      <div className={'live-indicator ' + (connected ? '' : 'offline')}><i/>{connected ? 'Live updates' : 'Connecting'}</div>
      <h1>{first} <span>{last}</span></h1>
      {view === 'live' && <p className="cp-intro">Follow today’s numbers as each city announces its result.</p>}
      <div className="hero-date"><span><CalendarDays/>{day(data?.date)}</span><Time/></div>
    </div>
    <Skyline landscape />
  </section>
}

function Blank({ title, children, icon: Icon = Radio }) {
  return <div className="board-blank"><div className="radio-art"><Icon size={32} strokeWidth={1.65}/></div>
    <h3>{title}</h3><p>{children}</p>
  </div>
}

function Guide({ me }) {
  const { search } = useLocation()
  const admin = me?.role === 'admin'
  const instructions = admin ? [
    [Building2, 'Add a city', 'Enable it to list it on the public board.'],
    [Clock3, 'Set the schedule', 'Add a game and choose a result time.'],
    [Radio, 'Publish the number', 'Select a city, game and date before publishing.'],
  ] : [
    [MapPin, 'Choose a city', 'Check its games and daily timings.'],
    [Crosshair, 'Pick a number', 'Sign in to play with virtual credits.'],
    [Trophy, 'Follow the result', 'See the winning number here as soon as it’s published.'],
  ]
  return <section className="guide-box">
    <h2>{admin ? 'Set up the board' : 'How to play'}</h2>
    {instructions.map(([Icon, name, desc]) => <div className="guide-line" key={name}>
      <span><Icon size={20}/></span><div><strong>{name}</strong><p>{desc}</p></div></div>)}
    <Link className="btn primary" to={admin ? '/admin/cities' : me ? '/cities' : '/register'+search}>
      {admin ? 'Manage cities' : me ? 'Explore games' : 'Create free account'}<ArrowRight/></Link>
  </section>
}

function SearchBar({ value, onChange }) {
  return <div className="control has-icon city-search"><Search size={17}/>
    <input aria-label="Search cities or games" type="search" placeholder="Search cities or games" value={value} onChange={e => onChange(e.target.value)} /></div>
}
function matches(city, q, game) {
  return [city.name, city.code, game?.name].join(' ').toLowerCase().includes(q.trim().toLowerCase())
}
function NumberToken({ result }) {
  return <span className={'result-token' + (result ? '' : ' unannounced')} aria-label={result ? 'Winning number ' + pick(result.winningNumber) : 'Not published'}>
    {result ? pick(result.winningNumber) : '—'}
  </span>
}

function LiveBoard({ data, board, me }) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All')
  const rows = data.cities.flatMap(city => (city.games.length ? city.games : [null]).map(game => ({
    city, game, today: game?.last?.date === data.date ? game.last : null,
  })))
  const visible = rows.filter(({city,game,today}) => matches(city, search, game)
    && (filter === 'All' || (filter === 'Declared' ? today : game && !today)))
    .sort((a, b) => (b.today ? Date.parse(b.today.publishedAt) : 0) - (a.today ? Date.parse(a.today.publishedAt) : 0)
      || (a.game?.resultTime || '99').localeCompare(b.game?.resultTime || '99'))
  return <section className="public-panel cp-live-board">
    <div className="board-heading">
      <h2>Today’s results</h2>
      <div className="actions">
        <SearchBar value={search} onChange={setSearch}/>
        <button className="icon-btn" title="Refresh results" aria-label="Refresh results" onClick={() => board.refetch()} disabled={board.isFetching}>
          <RefreshCw className={board.isFetching ? 'animate-spin' : ''}/></button>
      </div>
    </div>
    {rows.length > 0 && <div className="result-filters">{['All','Declared','Waiting'].map(name =>
      <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>)}</div>}
    {!rows.length ? <Blank title="Waiting for the first game">City schedules and winning numbers will appear here automatically. No login needed.</Blank> :
      !visible.length ? <Blank title="No matching games" icon={ListFilter}>Try a different city or result filter.</Blank> :
      <div className="live-list" aria-live="polite">
        {visible.map(({ city, game, today }) => <div className="live-row" key={game?._id || city._id}>
          <div className="round-city"><span className="city-tile"><Building2/></span><div><h3>{city.name}</h3>
            <p>{game?.name || 'Schedule coming soon'}</p></div></div>
          <div className="round-schedule">{game && <>
            <span>{today ? 'Published' : 'Result time'}</span>
            <b>{today ? stamp(today.publishedAt).split(', ').at(-1) : game.resultTime} IST</b>
          </>}</div>
          <div className="round-number"><NumberToken result={today}/><div>
            <strong>{today ? 'Declared' : game ? 'Waiting' : 'Unscheduled'}</strong>
            {!today && game?.last && <small>Last · {pick(game.last.winningNumber)} · {day(game.last.date)}</small>}
          </div></div>
          <div className="round-links">
            {game?.state === 'Open' && me?.role === 'user' && <Link className="text-link" to={'/city/'+city._id+'?game='+game._id}>Play</Link>}
            <Link to={historyUrl(city._id, game?._id)} className="icon-btn" aria-label={city.name + ' ' + (game?.name || '') + ' result history'}><ChevronRight/></Link>
          </div>
        </div>)}
      </div>}
    {rows.length > 0 && <div className="cp-board-end"><span><Radio size={16}/> Automatic updates</span>
      <Link className="text-link" to={url('history')}>Result history <ArrowRight/></Link></div>}
  </section>
}

function Directory({ data, me }) {
  const [search, setSearch] = useState('')
  const cities = data.cities.filter(c => matches(c, search) || c.games.some(g => matches(c, search, g)))
  return <section className="public-panel">
    <div className="board-heading"><h2>City schedules</h2><SearchBar value={search} onChange={setSearch}/></div>
    {!cities.length ? <Blank icon={Building2} title={search ? 'No matching cities' : 'No cities listed yet'}>
      {search ? 'Check the city or game name.' : 'Cities will appear here as soon as they are enabled.'}</Blank> :
      <div className="directory">{cities.map(c => <article key={c._id}>
        <div className="spread"><h3 className="row"><MapPin size={19}/>{c.name}</h3>
          <Link className="text-link" to={historyUrl(c._id)}>History <ArrowRight/></Link></div>
        {!c.games.length && <p>Schedule coming soon</p>}
        {c.games.map(g => <div className="directory-game" key={g._id}>
          <div><strong>{g.name}</strong>
            <p>{g.openTime} – {g.closeTime} IST · Deadline {g.deadline}</p>
            <p>Result at {g.resultTime} IST</p>
            {g.last && <small>Latest · {day(g.last.date)} · <b>{pick(g.last.winningNumber)}</b></small>}</div>
          {me?.role === 'user' && g.state === 'Open' ? <Link className="btn gold" to={'/city/'+c._id+'?game='+g._id}>Play</Link> :
            <Link className="icon-btn" aria-label={'View '+g.name+' history'} to={historyUrl(c._id, g._id)}><ChevronRight/></Link>}
        </div>)}
      </article>)}</div>}
  </section>
}

function Archive({ data }) {
  const [params, setParams] = useSearchParams()
  const city = data.cities.find(c => c._id === params.get('city'))
  const game = city?.games.find(g => g._id === params.get('game'))
  const date = params.get('date') || ''
  const page = Number(params.get('page')) || 1
  const state = usePublicResults({ cityId: city?._id, gameId: game?._id, date, page })
  function change(fields) {
    const next = new URLSearchParams({ view: 'history' })
    for (const [key, value] of Object.entries({ city: city?._id, game: game?._id, date, ...fields })) {
      if (value) next.set(key, value)
    }
    setParams(next, { replace: true })
  }
  return <section className="public-panel">
    <div className="board-heading"><h2>Published numbers</h2></div>
    <div className="archive-fields">
      <select value={city?._id || ''} aria-label="Select a city" onChange={e => change({city:e.target.value,game:''})}>
        <option value="">All cities</option>{data.cities.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
      <select value={game?._id || ''} aria-label="Select a game" disabled={!city} onChange={e => change({game:e.target.value})}>
        <option value="">All games</option>{city?.games.map(g => <option key={g._id} value={g._id}>{g.name}</option>)}</select>
      <input type="date" aria-label="Game date" value={date} max={data.date} onChange={e => change({date:e.target.value})}/>
      <Link to={url('history')} className="text-link">Clear</Link>
    </div>
    <Load state={state}>{list => list.items.length ? <>
      <div className="live-list">{list.items.map(r => <div className="published-row" key={r._id}>
        <NumberToken result={r}/><div><h3>{r.cityName}</h3><p>{r.gameName} · {day(r.date)}</p></div>
        <div className="ml-auto text-right"><small>Published (IST)</small>{stamp(r.publishedAt)}</div>
      </div>)}</div><Pager data={list} setPage={n => change({page:n})}/>
    </> : <Blank icon={History} title="No results found">Only published winning numbers appear in this history.</Blank>}</Load>
  </section>
}

function Latest({ me, data, live }) {
  const results = usePublicResults({})
  if (live && data.cities.some(c => c.games.some(g => g.state !== 'Published'))) return <NextResult data={data}/>
  if (!results.data?.items.length) return <Guide me={me}/>
  return <section className="public-panel latest-box">
    <h2 className="row"><Zap size={19}/>Latest numbers</h2>
    {results.data.items.slice(0,5).map(r => <Link key={r._id} className="spread" to={historyUrl(r.cityId, r.gameId)}>
      <div><strong>{r.cityName}</strong><p>{r.gameName} · {day(r.date)}</p></div><NumberToken result={r}/></Link>)}
    <Link to={url('history')} className="text-link">View full history <ArrowRight/></Link>
  </section>
}

export default function PublicSite() {
  const { me } = useSession()
  const { pathname, hash } = useLocation()
  const [params] = useSearchParams()
  const view = tabs.find(([key]) => key === params.get('view'))?.[0] || 'live'
  const { board, connected } = usePublicBoard()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [view, hash, board.isSuccess])
  return <div className="public-site" id="top">
    <Header me={me} view={view}/>
    <main className="site-wrap site-main">
      <Hero view={view} data={board.data} connected={connected}/>
      <Load state={board}>{data => <><div className="board-layout">
        {view === 'live' ? <LiveBoard data={data} board={board} me={me}/> :
          view === 'cities' ? <Directory data={data} me={me}/> : <Archive data={data}/>}
        {view === 'history' ? <Guide me={me}/> : <Latest me={me} data={data} live={view==='live'}/>}
      </div>
        {view === 'live' && <HomeLive data={data} me={me}/>}
      </>}</Load>
      {view === 'live' && <HomeGuide data={board.data} me={me}/>}
    </main>
    <SiteFooter data={board.data} me={me}/>
    {!me && pathname !== '/' && <Auth key={pathname} register={pathname === '/register'}/>}
  </div>
}
