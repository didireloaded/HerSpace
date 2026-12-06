const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// expo-sqlite on web runs SQLite as WebAssembly and needs cross-origin isolation
// for SharedArrayBuffer. These headers only affect the local web dev server.
config.resolver.assetExts.push('wasm')
config.server.enhanceMiddleware = (middleware) => (req, res, next) => {
  res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless')
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin')
  middleware(req, res, next)
}

module.exports = config
