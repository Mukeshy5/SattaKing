import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bell, Check, LockKeyhole, Megaphone, Power, Send } from 'lucide-react'
import toast from 'react-hot-toast'
import { Badge, Confirm, Empty, Field, Load, Modal, Pager, PageTitle, Submit, Table } from '../components/UI'
import { day, number, stamp, values } from '../services/format'
import { useAction, useData, useSession } from '../hooks/data'
import History from './History'

function Ledger({ id }) {
  const [page, setPage] = useState(1)
  const state = useData((id ? '/admin/users/' + id : '/wallet') + '/transactions?page=' + page)
  return <section className="panel">
    <h2 className="panel-header">Credit history</h2>
    <Load state={state}>{data => <>
      <Table rows={data.items} headers={['Transaction','Date (IST)','Change','Balance']}>
        {t => <><td>{t.reason}</td><td>{stamp(t.createdAt)}</td><td className={t.amount > 0 ? 'green' : ''}>{t.amount > 0 ? '+' : ''}{number(t.amount)}</td><td>{number(t.balanceAfter)}</td></>}
      </Table><Pager data={data} setPage={setPage}/>
    </>}</Load>
  </section>
}
function Details({ user, id }) {
  const [modal, setModal] = useState('')
  const { run, busy } = useAction()
  const close = () => setModal('')
  const change = id ? 'Reset password' : 'Change password'
  const status = user.active ? 'Deactivate' : 'Activate'
  function reset(e) {
    e.preventDefault()
    const { confirm, ...input } = values(e.currentTarget)
    if (input.password !== confirm) return toast.error('Passwords do not match.')
    run(id ? '/admin/users/' + id + '/password' : '/auth/password', 'PATCH', input, 'Password updated', close)
  }
  return <>
    <div className="panel padded stack">
      <div className="row"><div className="avatar big">{user.fullName[0].toUpperCase()}</div><div><h2>{user.fullName}</h2>
        <p>{user.username ? '@'+user.username : 'Administrator'}</p></div><Badge value={user.active ? 'Active' : 'Inactive'} /></div>
      <div className="details">{[['Email',user.email],['Mobile',user.mobile],['Joined',day(user.createdAt)],['Virtual credits',user.username && number(user.balance)]].map(([k,v]) =>
        v && <div key={k}><small>{k}</small><b>{v}</b></div>)}</div>
      <div className="actions wrap">
        <button className="btn outline-btn" onClick={() => setModal('password')}><LockKeyhole/>{change}</button>
        {id && <button className="btn outline-btn" onClick={() => setModal('status')}><Power/>{status}</button>}
      </div>
    </div>
    {modal === 'password' && <Modal title={change} close={close}>
      <form className="stack" onSubmit={reset}>
        {!id && <Field type="password" name="currentPassword" autoComplete="current-password" label="Current password"/>}
        <Field type="password" name="password" autoComplete="new-password" label="New password" minLength={8} maxLength={72} placeholder="At least 8 characters"/>
        <Field type="password" name="confirm" autoComplete="new-password" label="Confirm new password" minLength={8} maxLength={72}/>
        <p className="hint">This will end all other sessions for this account.</p><Submit busy={busy}>{change}</Submit>
      </form>
    </Modal>}
    {modal === 'status' && <Confirm title={status + ' account?'} close={close} busy={busy} action={status}
      danger={user.active} message={user.active ? user.fullName + ' will lose access immediately.' : user.fullName + ' will be able to sign in again.'}
      submit={() => run('/admin/users/'+id+'/status','PATCH',{ active: !user.active }, 'Account updated',close)}/>}
  </>
}
export function Profile() {
  const { id } = useParams()
  const { me } = useSession()
  const account = useData(id ? '/admin/users/' + id : null)
  const admin = me.role === 'admin'
  return <>
    {id && <Link to="/admin/users" className="text-link"><ArrowLeft/> All users</Link>}
    <PageTitle title={id ? 'Player profile' : admin ? 'Settings' : 'My profile'} />
    {id ? <Load state={account}>{u => <Details user={u} id={id}/>}</Load> : <Details user={me}/>}
    {id && <History userId={id}/>}
    {(!admin || id) && <Ledger id={id}/>}
    {admin && !id && <section className="panel padded stack"><h2>Game settings</h2>
      <p>All rounds use Indian Standard Time. Set each game’s schedule, number range and reward multiplier in Games.</p>
      <Link to="/admin/games" className="text-link">Manage games →</Link></section>}
  </>
}

export function Notes({ items, admin = false }) {
  const { run, busy } = useAction()
  if (!items.length) return <Empty title={admin ? 'No announcements sent' : 'You’re all caught up'} icon={Bell}/>
  return <div className="list">{items.map(n => <div className="notice" key={n._id}>
    <span className={'icon-tile ' + (n.read || admin ? 'faded' : '')}>{n.type === 'announcement' ? <Megaphone/> : <Bell/>}</span>
    <div className="grow"><strong>{n.title}</strong><p>{n.message}</p><small>{stamp(n.createdAt)} IST</small></div>
    {!admin && !n.read && <button className="icon-btn" title="Mark as read" aria-label="Mark as read" disabled={busy}
      onClick={() => run('/notifications/'+n._id+'/read', 'PATCH', {})}><Check/></button>}
  </div>)}</div>
}
export function Notifications() {
  const { me } = useSession()
  const admin = me.role === 'admin'
  const { run, busy } = useAction()
  const [page, setPage] = useState(1)
  const [message, setMessage] = useState(null)
  const state = useData('/notifications?page='+page)
  function submit(e) { e.preventDefault(); setMessage(values(e.currentTarget)) }
  return <>
    <PageTitle title={admin ? 'Announcements' : 'Notifications'} sub={admin ? 'Send an update to every player.' : me.unread+' unread'}/>
    {admin && <form id="noteForm" className="panel padded stack" onSubmit={submit}>
      <Field label="Title" name="title" minLength={2} maxLength={100}/>
      <Field label="Message"><textarea name="message" rows="3" required minLength={2} maxLength={600}/></Field>
      <div><Submit busy={busy}><Send/>Send announcement</Submit></div>
    </form>}
    <div className="panel"><Load state={state}>{data => <><Notes items={data.items} admin={admin}/><Pager data={data} setPage={setPage}/></>}</Load></div>
    {message && <Confirm title="Send to all players?" message={message.title} close={() => setMessage(null)} action="Send" busy={busy}
      submit={() => run('/admin/notifications','POST', message, 'Announcement sent', () => {
        document.getElementById('noteForm')?.reset()
        setMessage(null)
        setPage(1)
      })}/>}
  </>
}
export function Logs() {
  const [page, setPage] = useState(1)
  const data = useData('/admin/activity-logs?page=' + page)
  return <>
    <PageTitle title="Activity logs" sub="Administrative actions and publication records."/>
    <div className="panel"><Load state={data}>{list => <>
      <Table rows={list.items} headers={['Action','Details','Admin','Date (IST)']}>{row =>
        <><td><strong>{row.action}</strong></td><td className="wrap-cell">{row.details}</td><td>{row.adminId?.email}</td><td>{stamp(row.createdAt)}</td></>}</Table>
      <Pager data={list} setPage={setPage}/></>}</Load>
    </div>
  </>
}
