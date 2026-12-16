import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Eye, EyeOff, Inbox, LoaderCircle, RotateCcw, X } from 'lucide-react'

export const number = n => Number(n ?? 0).toLocaleString('en-IN')
export const pick = n => n == null ? '—' : String(n).padStart(2, '0')
export const day = d => d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—'
export const stamp = d => d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '—'
export const values = form => Object.fromEntries(new FormData(form))

export function Brand() {
  return <span className="brand"><img src="/favicon.svg" alt="" />City<span>Pick</span></span>
}
export function Busy({ full }) {
  return <div className={'center ' + (full ? 'min-h-dvh' : 'p-10')} role="status"><LoaderCircle className="animate-spin" size={24} /> Loading…</div>
}
export function ErrorBox({ state }) {
  return <div className="empty" role="alert"><p>{state.error?.message}</p>
    <button className="btn outline-btn" onClick={() => state.refetch()}><RotateCcw />Try again</button></div>
}
export function Load({ state, children }) {
  if (state.isPending) return <Busy />
  if (state.isError) return <ErrorBox state={state} />
  return typeof children === 'function' ? children(state.data) : children
}
export function Empty({ title = 'Nothing here yet', children, icon: Icon = Inbox }) {
  return <div className="empty"><div className="icon-tile"><Icon /></div><h3>{title}</h3>{children}</div>
}
export function PageTitle({ title, sub, children }) {
  return <div className="page-title"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</div>
}
export function Badge({ value }) {
  return <span className={'badge ' + value?.toLowerCase()}>{value}</span>
}
export function Field({ label, icon: Icon, children, wide, ...props }) {
  const [show, toggle] = useState(false)
  const secret = props.type === 'password'
  return <label className={'field ' + (wide ? 'wide' : '')}><span>{label}</span>
    <span className={'control ' + (Icon ? 'has-icon' : '')}>
      {Icon && <Icon size={18} />}
      {children || <input required {...props} type={secret && show ? 'text' : props.type} />}
      {secret && <button className="eye" type="button" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => toggle(!show)}>
        {show ? <EyeOff size={19} /> : <Eye size={19} />}</button>}
    </span></label>
}
export function Submit({ busy, children, className = 'primary', disabled }) {
  return <button type="submit" className={'btn ' + className} disabled={busy || disabled}>
    {busy ? <><LoaderCircle className="animate-spin" /> Please wait…</> : children}</button>
}
export function Modal({ title, close, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return <dialog aria-label={title} ref={ref} onCancel={e => { e.preventDefault(); close() }}
    onClick={e => { if (e.target === ref.current) close() }}>
    <div className="modal-body"><div className="spread mb-5"><h2>{title}</h2><button type="button" aria-label="Close" className="icon-btn" onClick={close}><X /></button></div>
    {children}</div></dialog>
}
export function Confirm({ title, message, close, submit, busy, action = 'Confirm', danger = false, children }) {
  return <Modal title={title} close={close}><p>{message}</p>{children}
    <div className="actions mt-6"><button className="btn outline-btn" onClick={close}>Cancel</button>
      <button className={'btn ' + (danger ? 'danger' : 'primary')} onClick={submit} disabled={busy}>{busy ? 'Saving…' : action}</button></div></Modal>
}
export function Table({ headers, rows, children, empty }) {
  if (!rows?.length) return <Empty title={empty} />
  return <div className="table-wrap"><table><thead><tr>{headers.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map(r => <tr key={r._id}>{children(r)}</tr>)}</tbody></table></div>
}
export function Pager({ data, setPage }) {
  if (!data || data.pages < 2) return null
  return <div className="pager spread"><span>{data.total} records</span><div className="center">
    <button className="icon-btn" aria-label="Previous page" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}><ChevronLeft /></button>
    {data.page} / {data.pages}
    <button className="icon-btn" aria-label="Next page" disabled={data.page >= data.pages} onClick={() => setPage(data.page + 1)}><ChevronRight /></button>
  </div></div>
}
