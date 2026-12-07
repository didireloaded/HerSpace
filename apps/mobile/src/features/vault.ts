export const vaultTypes = ['Certificate', 'Contract', 'Letter', 'Household', 'Other'] as const
export type VaultType = (typeof vaultTypes)[number]
export const isVaultType = (v: string): v is VaultType => (vaultTypes as readonly string[]).includes(v)
