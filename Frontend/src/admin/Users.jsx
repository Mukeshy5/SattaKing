import { useState } from 'react'
import { ArrowRight, Search } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Load, Pager, PageTitle, Table } from '../components/UI'
import { number } from '../services/format'
import { useData } from '../hooks/data'
import { query } from '../services/api'
export default function Users() {
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const data = useData(query('/admin/users', { q, page }))
  return <>
    <PageTitle title="Users" sub="View profiles, manage access and review credit activity."/>
    <div className="panel">
      <div className="filters"><div className="control has-icon search"><Search size={18}/><input type="search" aria-label="Search users" placeholder="Name, username or email" value={q}
        onChange={e => { setQ(e.target.value); setPage(1) }}/></div></div>
      <Load state={data}>{list => <>
        <Table rows={list.items} headers={['Player','Email','Mobile','Credits','Status','Profile']} empty={q ? 'No matching users' : 'No registered players yet'}>
          {u => <><td><strong>{u.fullName}</strong><small>@{u.username}</small></td><td>{u.email}</td><td>{u.mobile}</td>
            <td>{number(u.balance)}</td><td><Badge value={u.active ? 'Active' : 'Inactive'}/></td>
            <td><Link to={'/admin/users/'+u._id} className="text-link">View <ArrowRight/></Link></td></>}
        </Table><Pager data={list} setPage={setPage}/>
      </>}</Load>
    </div>
  </>
}
