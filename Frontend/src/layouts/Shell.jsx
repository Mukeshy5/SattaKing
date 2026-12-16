import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Bell, Building2, Coins, Gamepad2, History, LayoutDashboard, LogOut, Megaphone, Menu, ScrollText, Settings, Trophy, UserRound, Users, X } from 'lucide-react'
import { useSession } from '../hooks/data'
import { Brand, Confirm } from '../components/UI'
import { day, number } from '../services/format'

export default function Shell({ children }) {
  const { me, logout } = useSession()
  const [show, setShow] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const { pathname } = useLocation()
  const admin = me.role === 'admin'
  const root = admin ? '/admin/' : '/'
  const links = [
    ['dashboard', 'Dashboard', LayoutDashboard], ['cities', admin ? 'Cities' : 'City games', Building2],
    admin ? ['games','Games',Gamepad2] : ['predictions','My predictions',History],
    ['results','Results',Trophy],
    ...(admin ? [['users','Users',Users], ['notifications','Announcements',Megaphone], ['activity-logs','Activity logs',ScrollText], ['settings','Settings',Settings]]
      : [['notifications','Notifications',Bell], ['profile','My profile',UserRound]])
  ]
  return <div className={'shell ' + (show ? 'nav-open' : '')}>
    {show && <button aria-label="Dismiss navigation" className="scrim" onClick={() => setShow(false)} />}
    <aside>
      <div className="spread"><Link aria-label="CityPick live results" to="/"><Brand /></Link><button onClick={() => setShow(false)} className="mobile icon-btn" aria-label="Close menu"><X /></button></div>
      <small className="eyebrow">{admin ? 'Administration' : 'Player menu'}</small>
      <nav>{links.map(([path, title, Icon]) =>
        <NavLink key={path} to={root+path} onClick={() => setShow(false)} className={({isActive}) => isActive || (path === 'cities' && pathname.startsWith('/city/')) ? 'selected' : ''}>
          <Icon />{title}{path === 'notifications' && me.unread > 0 && <b className="counter">{me.unread}</b>}
        </NavLink>)}</nav>
      <button className="logout" onClick={() => setLeaving(true)}><LogOut />Sign out</button>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <button className="icon-btn mobile" onClick={() => setShow(true)} aria-label="Open menu"><Menu /></button>
        <Link className="text-link mr-4" to="/">Live results</Link>
        <span className="desktop">{day(me.date)} <span className="muted"> · IST</span></span>
        <div className="actions ml-auto">
          {!admin && <Link to="/profile" className="credit"><Coins />{number(me.balance)} <span className="desktop">credits</span></Link>}
          <Link aria-label={admin ? 'Announcements' : 'Notifications'} className="icon-btn relative" to={root + 'notifications'}><Bell />{me.unread > 0 && <i/>}</Link>
          <Link className="account-link" to={root+(admin ? 'settings' : 'profile')}><span className="avatar">{me.fullName[0].toUpperCase()}</span>
            <span className="desktop">{admin ? 'Admin' : '@'+me.username}</span></Link>
        </div>
      </header>
      <main className="content" key={pathname}>{children}</main>
    </div>
    {leaving && <Confirm title="Sign out?" message="This will end your CityPick sessions on all devices." close={() => setLeaving(false)} action="Sign out" submit={logout} />}
  </div>
}
