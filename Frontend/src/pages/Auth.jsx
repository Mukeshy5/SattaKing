import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useSession } from '../hooks/data'
import { Brand, Field, Modal, Submit } from '../components/UI'
import { values } from '../services/format'
import Skyline from '../assets/Skyline'

export default function Auth({ admin = false, register = false }) {
  const { search } = useLocation()
  const navigate = useNavigate()
  const { authenticate } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit(e) {
    e.preventDefault()
    const data = values(e.currentTarget)
    if (register && data.password !== data.confirmPassword) return setError('Passwords do not match.')
    setBusy(true)
    setError('')
    try {
      await authenticate(register ? 'register' : 'login', register ? data : { ...data, role: admin ? 'admin' : 'user' })
    } catch (err) { setError(err.message) }
    finally { setBusy(false) }
  }
  const form = <div className={'auth-inner ' + (register ? 'signup' : '')}>
        {admin && <h1>Admin login</h1>}
        <p>{register ? 'Join CityPick to make your first prediction.' : admin ? 'Sign in to manage your city games.' : 'Sign in to your CityPick account.'}</p>
        <form onSubmit={submit} className={register ? 'form-grid' : 'stack'}>
          {register ? <>
            <Field label="Full name" name="fullName" autoComplete="name" placeholder="Full name" maxLength={80} />
            <Field label="Username" name="username" autoComplete="username" placeholder="Choose a username" pattern="[A-Za-z0-9_]{3,30}" />
            <Field label="Email" name="email" type="email" autoComplete="email" placeholder="you@example.com" />
            <Field label="Mobile number" name="mobile" type="tel" autoComplete="tel" placeholder="10–15 digits" pattern="[+]?[0-9]{10,15}" />
          </> : <Field icon={admin ? Mail : UserRound} label={admin ? 'Admin email' : 'Email or username'} name="identifier"
            type={admin ? 'email' : 'text'} placeholder={admin ? 'Enter your admin email' : 'Enter your email or username'} autoComplete="username" />}
          <Field icon={register ? null : LockKeyhole} label="Password" name="password" placeholder={register ? '8+ characters' : 'Enter your password'}
            type="password" minLength={8} maxLength={72} autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" />}
          {error && <p role="alert" className="wide error">{error}</p>}
          <Submit className="gold wide" busy={busy}>{register ? 'Create account' : admin ? 'Sign in as admin' : 'Sign in'}<ArrowRight /></Submit>
        </form>
        <div className="auth-alt">{admin ? <Link to="/">Back to live results</Link> : register ? <>Already a member? <Link replace to={'/login'+search}>Log in</Link></> :
          <>New to CityPick? <Link replace to={'/register'+search}>Sign up</Link></>}</div>
      </div>
  if (!admin) return <Modal title={register ? 'Create account' : 'Welcome back'} close={() => navigate('/'+search, {replace:true})}>{form}</Modal>
  return <main className="auth">
    <section className="night">
      <Link to="/"><Brand /></Link>
      <div className="intro">
        <h1>Your city.<br/><span>Your number.</span></h1>
        <p>Manage city games, publish results and review player activity.</p>
      </div>
      <Skyline />
    </section>
    <section className="sign-in">
      <header><Brand /><Link className="switch" to="/login"><UserRound />Player login<ArrowUpRight /></Link></header>
      {form}
      <footer><ShieldCheck size={16}/> Virtual credits only <span>•</span> No cash value</footer>
    </section>
  </main>
}
