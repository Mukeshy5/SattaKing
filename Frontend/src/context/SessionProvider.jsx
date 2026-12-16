import { useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { api, origin } from '../services/api'
import { Session } from '../hooks/data'
import { Busy, ErrorBox } from '../components/UI'

export function SessionProvider({ children }) {
  const cache = useQueryClient()
  const session = useQuery({ queryKey: ['me'], queryFn: async ({ signal }) => {
    try { return await api('/auth/me', 'GET', undefined, signal) }
    catch (error) {
      if (error.status === 401) return null
      if ([502,503,504].includes(error.status) || error.message?.startsWith('Unable to reach') || error.message === 'The API is unavailable. Try again shortly.') return null
      throw error
    }
  }, refetchInterval: q => q.state.data ? 45000 : false })
  const me = session.data
  const lastUnread = useRef(null)
  useEffect(() => {
    if (!me?._id) {
      lastUnread.current = null
      cache.removeQueries({ queryKey: ['data'] })
      return
    }
    const socket = io(origin || window.location.origin, { withCredentials: true })
    let timer
    const refresh = () => {
      clearTimeout(timer)
      timer = setTimeout(() => cache.invalidateQueries(), 150)
    }
    socket.on('refresh', refresh)
    socket.on('disconnect', reason => {
      if (reason === 'io server disconnect') { refresh(); socket.connect() }
    })
    window.addEventListener('session-expired', refresh)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('session-expired', refresh)
      socket.disconnect()
    }
  }, [me?._id, cache])
  useEffect(() => {
    if (lastUnread.current != null && me?.unread > lastUnread.current) toast('New notification received', { icon: '🔔' })
    lastUnread.current = me?.unread
  }, [me?.unread])
  if (session.isPending) return <Busy full />
  if (session.isError && !me) return <div className="grid min-h-dvh place-items-center"><ErrorBox state={session} /></div>
  async function authenticate(path, body) {
    await api('/auth/' + path, 'POST', body)
    cache.removeQueries({ queryKey: ['data'] })
    await cache.invalidateQueries({ queryKey: ['me'] })
  }
  async function logout() {
    try { await api('/auth/logout', 'POST', {}) }
    catch (error) { if (error.status !== 401) return toast.error(error.message) }
    await cache.cancelQueries()
    cache.setQueryData(['me'], null)
  }
  return <Session.Provider value={{ me, authenticate, logout }}>{children}</Session.Provider>
}
