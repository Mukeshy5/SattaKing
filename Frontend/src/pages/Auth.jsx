import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, LockKeyhole, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useSession } from '../hooks/data'
import { Brand, Field, Submit, values } from '../components/UI'
import Skyline from '../assets/Skyline'

export default function Auth({ admin = false, register = false }) {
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
  return <main className="auth">
    <section className="night">
      <Brand />
      <div className="intro">
        <h1>Your city.<br/><span>Your number.</span></h1>
        <p>Pick a number, follow live results and earn virtual credits in daily city games.</p>
      </div>
      <Skyline />
    </section>
    <section className="sign-in">
      <header><Brand /><Link className="switch" to={admin || register ? '/login' : '/admin/login'}>
        {admin || register ? <UserRound /> : <ShieldCheck />}{admin || register ? 'Player login' : 'Admin login'}<ArrowUpRight /></Link></header>
      <div className={'auth-inner ' + (register ? 'signup' : '')}>
        <h1>{register ? 'Create account' : admin ? 'Admin login' : 'Welcome back'}</h1>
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
        <div className="auth-alt">{admin ? <Link to="/login">Back to player login</Link> : register ? <>Already a member? <Link to="/login">Sign in</Link></> :
          <>New to CityPick? <Link to="/register">Create account</Link></>}</div>
      </div>
      <footer><ShieldCheck size={16}/> Virtual credits only <span>•</span> No cash value</footer>
    </section>
  </main>
}
