import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { appwrite, AppwriteError, clearSession, readSession } from './appwrite'

// An account is only needed for things that run on a server (the assistant). Everything else
// in Her Space works signed out, and signing in sends none of her records anywhere.
export type AccountState =
  | { state: 'checking' }
  | { state: 'signedOut' }
  | { state: 'signedIn'; email: string }
  // A session is stored but Appwrite couldn't be reached to confirm it.
  | { state: 'unreachable' }

type Account = {
  account: AccountState
  refresh: () => Promise<void>
  sendCode: (email: string) => Promise<string>
  confirmCode: (userId: string, code: string) => Promise<void>
  signOut: () => Promise<void>
}

const AccountContext = createContext<Account | null>(null)

export const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)

// Plain words for the failures she can do something about.
export function accountErrorText(cause: unknown) {
  if (!(cause instanceof AppwriteError)) return 'Something went wrong. Try again.'
  if (cause.status === 0) return 'No connection. Check your internet and try again.'
  if (cause.status === 429) return 'Too many tries. Wait a few minutes, then try again.'
  if (cause.status === 401) return 'That code isn’t right or has expired. Check it, or send a new one.'
  if (cause.kind === 'user_blocked') return 'This account is blocked. Contact support.'
  if (cause.status >= 500) return 'The account service is having trouble. Try again shortly.'
  return 'That didn’t work. Check the details and try again.'
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<AccountState>({ state: 'checking' })

  const refresh = useCallback(async () => {
    if (!(await readSession())) {
      setAccount({ state: 'signedOut' })
      return
    }
    try {
      const user = await appwrite<{ email: string }>('/account')
      setAccount({ state: 'signedIn', email: user.email })
    } catch (cause) {
      if (cause instanceof AppwriteError && cause.status === 401) {
        await clearSession()
        setAccount({ state: 'signedOut' })
      } else {
        setAccount({ state: 'unreachable' })
      }
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const value = useMemo<Account>(
    () => ({
      account,
      refresh,
      sendCode: async (email) => {
        const token = await appwrite<{ userId: string }>('/account/tokens/email', {
          method: 'POST',
          body: { userId: 'unique()', email },
        })
        return token.userId
      },
      confirmCode: async (userId, code) => {
        await appwrite('/account/sessions/token', { method: 'POST', body: { userId, secret: code }, keepSession: true })
        await refresh()
      },
      signOut: async () => {
        try {
          await appwrite('/account/sessions/current', { method: 'DELETE' })
        } catch (cause) {
          // Offline: the phone still forgets the session; it expires on the server by itself.
          if (!(cause instanceof AppwriteError) || (cause.status !== 0 && cause.status !== 401)) throw cause
        }
        await clearSession()
        setAccount({ state: 'signedOut' })
      },
    }),
    [account, refresh],
  )

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>
}

export function useAccount() {
  const value = useContext(AccountContext)
  if (!value) throw new Error('useAccount needs AccountProvider')
  return value
}
