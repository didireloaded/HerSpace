const { withAppDelegate } = require('@expo/config-plugins');

// Her Space keeps its encrypted database, photos and voice notes in the app's documents
// folder. iOS backs that folder up unless it is marked as excluded. The database key is
// stored "this device only", so a restored copy could not be opened anyway; excluding the
// folder keeps the photos out of iCloud and device backups too, as the export screen says.
const ANCHOR = 'let delegate = ReactNativeDelegate()';
const SNIPPET = `// Keep Her Space's documents folder out of iCloud and device backups.
    var documents = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    var backupSettings = URLResourceValues()
    backupSettings.isExcludedFromBackup = true
    try? documents.setResourceValues(backupSettings)

    `;

module.exports = function withExcludeDocumentsFromBackup(config) {
  return withAppDelegate(config, (mod) => {
    if (mod.modResults.language !== 'swift') {
      throw new Error('withExcludeDocumentsFromBackup expects a Swift AppDelegate.');
    }
    const source = mod.modResults.contents;
    if (source.includes('isExcludedFromBackup')) return mod;
    if (!source.includes(ANCHOR)) {
      throw new Error(`withExcludeDocumentsFromBackup: could not find "${ANCHOR}" in AppDelegate.swift.`);
    }
    mod.modResults.contents = source.replace(ANCHOR, `${SNIPPET}${ANCHOR}`);
    return mod;
  });
};
