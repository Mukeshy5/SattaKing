import { createContext, useContext } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { api } from '../services/api'

export const Session = createContext(null)
export const useSession = () => useContext(Session)
export function useData(path) {
  const { me } = useSession()
  return useQuery({
    queryKey: ['data', me?._id, path], queryFn: ({ signal }) => api(path, 'GET', undefined, signal),
    enabled: Boolean(path), refetchInterval: 60000,
  })
}
export function useAction() {
  const cache = useQueryClient()
  const { mutate, isPending } = useMutation({
    mutationFn: ({ path, method, body }) => api(path, method, body),
    onSuccess: async (data, { success, done }) => {
      if (success) toast.success(success)
      await cache.invalidateQueries()
      done?.(data)
    },
    onError: e => toast.error(e.message),
  })
  return { run: (path, method, body, success, done) => mutate({ path, method, body, success, done }), busy: isPending }
}
