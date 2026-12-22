import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { packBackup, relinkNotes, unpackBackup } from './backup.js';

const state = { streak: 4, marks: { '42.3.16': 'yellow' }, quickNotes: [{ blocks: [{ type: 'image', uri: 'file:///data/user/0/old.app/files/notes/1-a.jpg' }] }] };
const files = { 'bibles/imp-x.json': strToU8('[[["In the beginning"]]]'), 'notes/1-a.jpg': new Uint8Array([255, 216, 1, 2]) };

const back = unpackBackup(packBackup(state, files));
assert.deepEqual(back.state, state);
assert.deepEqual(Object.keys(back.files).sort(), Object.keys(files).sort());
assert.deepEqual([...back.files['notes/1-a.jpg']], [255, 216, 1, 2]);

const moved = relinkNotes(back.state, '/data/user/0/com.bbotnics.myguide/files/notes');
assert.equal(moved.quickNotes[0].blocks[0].uri, 'file:///data/user/0/com.bbotnics.myguide/files/notes/1-a.jpg');
assert.equal(moved.marks['42.3.16'], 'yellow');

// Not a backup, a newer backup, and paths that try to leave our folders.
assert.throws(() => unpackBackup(strToU8('hello')), /not a Lamp backup/);
assert.throws(() => unpackBackup(zipSync({ 'other.txt': strToU8('x') })), /not a Lamp backup/);
assert.throws(() => unpackBackup(zipSync({ 'lamp.json': strToU8(JSON.stringify({ format: 'lamp-backup', version: 2, state: {} })) })), /newer Lamp/);
const evil = unpackBackup(zipSync({ 'lamp.json': strToU8(JSON.stringify({ format: 'lamp-backup', version: 1, state: {} })), 'notes/../x': strToU8('x'), 'other/y': strToU8('y') }));
assert.deepEqual(Object.keys(evil.files), []);
console.log('backup ok');
