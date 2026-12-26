// Prints the version history entry for one version, as release notes.
import { CHANGELOG } from '../../public/js/changelog.js';

const entry = CHANGELOG.find(e => e.ver === process.argv[2]);
if (!entry) throw new Error(`no history entry for ${process.argv[2]}`);
console.log(entry.items.map(item => `- ${item}`).join('\n'));
