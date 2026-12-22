// Full backup: settings, notes, highlights, bookmarks, plan and streak, plus imported Bibles and note photos and
// recordings, in one zip saved to Download. Restore reads it back on a new phone.
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

const fs = () => require('@dr.pogodin/react-native-fs');
const FORMAT = 'lamp-backup';

// Pure: state + { 'bibles/x.json': Uint8Array, 'notes/y.jpg': Uint8Array } -> zip bytes.
export function packBackup(state, files) {
  const entries = { 'lamp.json': strToU8(JSON.stringify({ format: FORMAT, version: 1, made: new Date().toISOString(), state })) };
  for (const [name, bytes] of Object.entries(files)) entries[name] = /^notes\//.test(name) ? [bytes, { level: 0 }] : bytes; // photos and audio are already compressed
  return zipSync(entries, { level: 6 });
}

// Pure: zip bytes -> { state, files }. Throws a readable error for anything that is not a Lamp backup.
export function unpackBackup(zipBytes) {
  let all;
  try {
    all = unzipSync(zipBytes);
  } catch {
    throw new Error('This file is not a Lamp backup.');
  }
  const head = all['lamp.json'] && JSON.parse(strFromU8(all['lamp.json']));
  if (head?.format !== FORMAT || typeof head.state !== 'object') throw new Error('This file is not a Lamp backup.');
  if (head.version > 1) throw new Error('This backup was made by a newer Lamp. Update Lamp first, then restore.');
  const files = {};
  for (const [name, bytes] of Object.entries(all)) {
    if (/^(bibles|notes)\/[\w.-]+$/.test(name)) files[name] = bytes; // only plain names in our two folders
  }
  return { state: head.state, made: head.made, files };
}

// Note blocks keep absolute file:// paths; point them at this phone's notes folder.
export function relinkNotes(state, notesDir) {
  return JSON.parse(JSON.stringify(state).replace(/file:\/\/[^"]*?\/notes\/([\w.-]+)/g, (_, f) => `file://${notesDir}/${f}`));
}

const toBytes = (b64) => Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function readFolder(RNFS, folder, prefix, files) {
  if (!(await RNFS.exists(folder))) return;
  for (const f of await RNFS.readDir(folder)) {
    if (f.isFile()) files[`${prefix}/${f.name}`] = toBytes(await RNFS.readFile(f.path, 'base64'));
  }
}

// Writes the backup to Download and returns its file name.
export async function saveBackup(state) {
  const RNFS = fs();
  const files = {};
  await readFolder(RNFS, `${RNFS.DocumentDirectoryPath}/bibles`, 'bibles', files);
  await readFolder(RNFS, `${RNFS.DocumentDirectoryPath}/notes`, 'notes', files);
  const name = `Lamp backup ${new Date().toISOString().slice(0, 10)}.zip`;
  await RNFS.writeFile(`${RNFS.DownloadDirectoryPath}/${name}`, toBase64(packBackup(state, files)), 'base64');
  return name;
}

// Asks for a backup file, writes its Bibles and note files into place and returns the saved state
// (or null if the user cancelled). Existing files with the same names are replaced; others are left alone.
export async function restoreBackup() {
  const DocumentPicker = require('expo-document-picker');
  const res = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
  if (res.canceled || !res.assets?.[0]) return null;
  const RNFS = fs();
  const path = decodeURI(res.assets[0].uri.replace(/^file:\/\//, ''));
  try {
    const { state, made, files } = unpackBackup(toBytes(await RNFS.readFile(path, 'base64')));
    const notesDir = `${RNFS.DocumentDirectoryPath}/notes`;
    await RNFS.mkdir(`${RNFS.DocumentDirectoryPath}/bibles`);
    await RNFS.mkdir(notesDir);
    for (const [name, bytes] of Object.entries(files)) await RNFS.writeFile(`${RNFS.DocumentDirectoryPath}/${name}`, toBase64(bytes), 'base64');
    return { state: relinkNotes(state, notesDir), made };
  } finally {
    await RNFS.unlink(path).catch(() => {}); // the picker's temporary copy
  }
}
