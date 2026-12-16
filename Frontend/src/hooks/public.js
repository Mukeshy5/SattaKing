import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { io } from 'socket.io-client'
import { api, origin, query } from '../services/api'

export function usePublicBoard() {
  const cache = useQueryClient()
  const [connected, setConnected] = useState(false)
  const board = useQuery({
    queryKey: ['public', 'board'],
    queryFn: ({ signal }) => api('/public/board', 'GET', undefined, signal),
    refetchInterval: 30000,
    refetchOnWindowFocus: 'always',
  })
  useEffect(() => {
    const socket = io(origin + '/public', { withCredentials: false })
    const refresh = () => cache.invalidateQueries({ queryKey: ['public'] })
    socket.on('connect', () => { setConnected(true); refresh() })
    socket.on('board:changed', refresh)
    socket.on('disconnect', () => setConnected(false))
    return () => { socket.removeAllListeners(); socket.disconnect() }
  }, [cache])
  return { board, connected: connected && board.isSuccess }
}

export function usePublicResults(filter) {
  const path = query('/public/results', filter)
  return useQuery({
    queryKey: ['public','results',path],
    queryFn: ({ signal }) => api(path, 'GET', undefined, signal),
    refetchInterval: 30000,
  })
}
