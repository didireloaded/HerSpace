import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'

// Appwrite project for Her Space. The endpoint and project ID are public identifiers, not secrets.
// No API key belongs in the app: anything that needs one runs in an Appwrite Function.
// Requests go straight to Appwrite's REST API so the session can live in the Keychain or
// Keystore, and so the app needs no extra native modules.
const ENDPOINT = 'https://fra.cloud.appwrite.io/v1'
const PROJECT = '6b1693c20008feaf4210'
const BUNDLE = 'com.herspace.app'
const SESSION_COOKIE = `a_session_${PROJECT}`
const TIMEOUT_MS = 15_000

const SESSION_KEY = 'her-space.account-session.v1'
const sessionOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

export class AppwriteError extends Error {
  // 0 means the request never reached Appwrite (offline or timed out).
  readonly status: number
  readonly kind: string
  constructor(message: string, status: number, kind = '') {
    super(message)
    this.name = 'AppwriteError'
    this.status = status
    this.kind = kind
  }
}

export const readSession = () => SecureStore.getItemAsync(SESSION_KEY, sessionOptions)
export const clearSession = () => SecureStore.deleteItemAsync(SESSION_KEY, sessionOptions)

type Options = { method?: 'GET' | 'POST' | 'DELETE'; body?: Record<string, unknown>; keepSession?: boolean }

export async function appwrite<T>(path: string, { method = 'GET', body, keepSession }: Options = {}): Promise<T> {
  const session = await readSession()
  const headers: Record<string, string> = {
    'X-Appwrite-Project': PROJECT,
    Origin: `appwrite-${Platform.OS}://${BUNDLE}`,
  }
  if (body) headers['content-type'] = 'application/json'
  if (session) headers['X-Appwrite-Session'] = session

  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), TIMEOUT_MS)
  let response: Response
  try {
    response = await fetch(`${ENDPOINT}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      // The session is sent in a header from the Keychain, never from the system cookie jar.
      credentials: 'omit',
      signal: abort.signal,
    })
  } catch {
    throw new AppwriteError('No connection', 0)
  } finally {
    clearTimeout(timer)
  }

  const text = await response.text()
  let data: unknown = undefined
  try {
    data = text ? JSON.parse(text) : undefined
  } catch {
    data = undefined
  }
  if (!response.ok) {
    const info = (data ?? {}) as { message?: string; type?: string }
    throw new AppwriteError(info.message ?? 'Request failed', response.status, info.type)
  }

  if (keepSession) {
    const secret = sessionSecret(response.headers.get('X-Fallback-Cookies'))
    if (!secret) throw new AppwriteError('Appwrite did not return a session', response.status)
    await SecureStore.setItemAsync(SESSION_KEY, secret, sessionOptions)
  }
  return data as T
}

function sessionSecret(header: string | null) {
  if (!header) return ''
  try {
    const value = (JSON.parse(header) as Record<string, unknown>)[SESSION_COOKIE]
    return typeof value === 'string' ? value : ''
  } catch {
    return ''
  }
}
