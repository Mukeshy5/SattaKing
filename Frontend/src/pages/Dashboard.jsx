import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, Building2, Coins, Crosshair, Gamepad2, Plus, Trophy, UserCheck, Users } from 'lucide-react'
import { useData, useSession } from '../hooks/data'
import { Empty, Load, PageTitle } from '../components/UI'
import { day, number, pick, stamp } from '../services/format'
import { GameCards } from '../user/Cities'
import { Records } from './History'
import { Notes } from './Account'
import Skyline from '../assets/Skyline'

function Section({ title, to, children }) {
  return <section className="panel"><div className="panel-header spread"><h2>{title}</h2>
    {to && <Link className="text-link" to={to}>View all <ArrowRight/></Link>}</div>{children}</section>
}
function Trend({ data }) {
  return <Section title="Predictions · last 7 days">
    <div className="chart"><ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <AreaChart data={data} margin={{ right: 14, top: 15, bottom: 5 }}>
        <defs><linearGradient id="shade" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#5479b6" stopOpacity=".3"/><stop offset="1" stopColor="#5479b6" stopOpacity="0"/></linearGradient></defs>
        <CartesianGrid vertical={false} strokeDasharray="4 4" stroke="#e0e7f0"/>
        <XAxis dataKey="date" tickFormatter={d => day(d).split(' ')[0]} tickLine={false} axisLine={false} />
        <YAxis width={35} allowDecimals={false} tickLine={false} axisLine={false} />
        <Tooltip labelFormatter={day} />
        <Area type="monotone" dataKey="predictions" name="Predictions" fill="url(#shade)" stroke="#244e89" strokeWidth={3} dot={{r:3}} />
        <Area type="monotone" dataKey="won" name="Correct" fill="none" stroke="#e5aa32" strokeWidth={2} />
      </AreaChart></ResponsiveContainer></div>
    <div className="chart-key"><span>Predictions</span><span>Correct</span></div>
  </Section>
}
function Stats({ list }) {
  return <div className="stats">{list.map(([Icon, title, count, to]) => <Link className="panel stat" key={title} to={to}>
    <div className="icon-tile"><Icon/></div><div><small>{title}</small><h2>{number(count)}</h2></div></Link>)}</div>
}
function Overview({ data, games }) {
  const { me } = useSession()
  const admin = me.role === 'admin'
  const base = admin ? '/admin/' : '/'
  const open = games.filter(g => g.state === 'Open')
  const results = <Section title="Latest results" to={base+'results'}>
    {data.results.length ? <div className="list">{data.results.map(r =>
      <div className="spread" key={r._id}><div><strong>{r.cityName}</strong><small>{r.gameName} · {day(r.date)}</small></div><span className="ball mini">{pick(r.winningNumber)}</span></div>)}</div> :
      <Empty title="No published results" icon={Trophy}/>}
  </Section>
  if (admin) return <>
    <PageTitle title="Admin dashboard" sub="Today’s games and player activity.">
      <Link className="btn gold" to={!data.cities ? '/admin/cities' : !games.length ? '/admin/games' : '/admin/results'}><Plus/>
        {!data.cities ? 'Manage cities' : !games.length ? 'Set up games' : 'Manage results'}</Link>
    </PageTitle>
    <Stats list={[[Users,'Registered users',data.users,'/admin/users'],[UserCheck,'Active users',data.activeUsers,'/admin/users'],
      [Building2,'Total cities',data.cities,'/admin/cities'],[Gamepad2,'Active games',data.games,'/admin/games'],
      [Crosshair,'Predictions today',data.predictions,'/admin/users'],[Coins,'Total virtual credits',data.credits,'/admin/users']]}/>
    <div className="dashboard-grid"><Trend data={data.series}/>{results}</div>
    <Section title="Recent activity" to="/admin/activity-logs">
      {data.activity.length ? <div className="list">{data.activity.map(a => <div className="spread wrap" key={a._id}>
        <div><strong>{a.action}</strong><p>{a.details}</p></div><small>{stamp(a.createdAt)}</small></div>)}</div> : <Empty title="No activity yet"/>}
    </Section>
  </>
  return <>
    <div className="banner"><div>
      <span>@{me.username}</span><h1>Welcome, {me.fullName.split(' ')[0]}!</h1>
      <Link to="/cities" className="btn gold">Explore city games <ArrowRight /></Link></div><Skyline/></div>
    <Stats list={[[Coins,'Virtual credits',me.balance,'/profile'],[Gamepad2,'Active games',games.length,'/cities'],
      [Crosshair,'My picks today',data.predictions,'/predictions'],[Trophy,'Results today',data.resultCount,'/results?today=1']]}/>
    <div className="spread"><h2>City games</h2><Link className="text-link" to="/cities">View all <ArrowRight/></Link></div>
    <GameCards rows={[...open, ...games.filter(g => g.state !== 'Open')].slice(0,3)}/>
    <div className="dashboard-grid"><Trend data={data.series}/>{results}</div>
    <Section title="Recent predictions" to="/predictions"><Records rows={data.recent}/></Section>
    <Section title="Notifications" to="/notifications"><Notes items={data.notifications}/></Section>
  </>
}
export default function Dashboard() {
  const stats = useData('/dashboard')
  const games = useData('/games')
  return <Load state={stats}>{data => <Load state={games}>{rows => <Overview data={data} games={rows}/>}</Load>}</Load>
}
