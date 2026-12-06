import { getRandomBytes } from 'expo-crypto'
import * as SecureStore from 'expo-secure-store'
import { Platform } from 'react-native'
import type { SQLiteDatabase } from 'expo-sqlite'

// The on-phone database is encrypted with SQLCipher (expo-sqlite `useSQLCipher`).
// Its key is 32 random bytes made on first launch and kept in the iOS Keychain or Android
// Keystore, readable only while the phone is unlocked and never copied to another device.
// The key never leaves SecureStore except to open the database.

const KEY_NAME = 'her-space.db-key.v1'
const keyOptions: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
}

const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')

async function databaseKey() {
  const existing = await SecureStore.getItemAsync(KEY_NAME, keyOptions)
  if (existing && /^[0-9a-f]{64}$/.test(existing)) return existing
  const created = toHex(getRandomBytes(32))
  await SecureStore.setItemAsync(KEY_NAME, created, keyOptions)
  return created
}

export class LockedDatabaseError extends Error {
  constructor() {
    super('Her Space can’t open its data on this phone. The encryption key is missing or doesn’t match.')
    this.name = 'LockedDatabaseError'
  }
}

// Must run before any other statement on the connection. On the web preview there is no
// SQLCipher, so the database stays in browser storage unencrypted; the web build is for
// development only and is not shipped.
export async function unlockDatabase(db: SQLiteDatabase) {
  if (Platform.OS === 'web') return
  const key = await databaseKey()
  await db.execAsync(`PRAGMA key = "x'${key}'"`)
  try {
    await db.getFirstAsync('SELECT count(*) FROM sqlite_master')
  } catch {
    throw new LockedDatabaseError()
  }
}
