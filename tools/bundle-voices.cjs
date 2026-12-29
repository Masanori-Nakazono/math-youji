#!/usr/bin/env node
/* Validate immutable generated audio before publishing, then embed only the
   small index in the app. The larger recordings are downloaded on demand. */
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '..');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: node tools/bundle-voices.cjs INPUT OUTPUT');
const source = path.join(root, 'src/voices');
// GitHub refuses a push with a file over 100 MiB. generate-voices.py splits a voice
// at the same 60 MiB; this stops a build long before a push would be the one to fail.
const MAX_FILE = 60 * 1048576;
for (const file of fs.readdirSync(source)){
  const { size } = fs.statSync(path.join(source, file));
  if (size > MAX_FILE) throw new Error('src/voices/' + file + ' is ' + (size / 1048576).toFixed(1)
    + ' MiB, over the ' + MAX_FILE / 1048576 + ' MiB kept clear of GitHub\'s 100 MiB limit.'
    + ' Delete it if the manifest no longer names it; otherwise run: python3 tools/generate-voices.py --repack');
}
const manifest = JSON.parse(fs.readFileSync(path.join(source, 'manifest.json'), 'utf8'));
const corpus = JSON.parse(fs.readFileSync(path.join(source, 'phrases.json'), 'utf8'));
const phrases = new Set(corpus.phrases.map(p => p.key));
const expectedIds = new Set(['nemo-female1', 'nemo-female2', 'nemo-male1']);
if (manifest.version !== 2 || manifest.voices.length !== expectedIds.size || !phrases.size) throw new Error('Incomplete natural voice packs');
const ids = new Set();
for (const voice of manifest.voices){
  if (!expectedIds.has(voice.id) || ids.has(voice.id)) throw new Error('Invalid voice id');
  ids.add(voice.id);
  const recorded = Object.keys(voice.clips);
  if (recorded.length !== phrases.size || recorded.some(key => !phrases.has(key))) throw new Error('Voice corpus is incomplete or out of date: ' + voice.id);
  // offsets run on through the files of a voice; no recording may lie across two
  const ends = [];
  let total = 0;
  const audios = [];
  for (const part of voice.files){
    if (!new RegExp('^voices/' + voice.id + '-[a-f0-9]{12}\\.bin$').test(part.file)) throw new Error('Invalid voice filename');
    const audio = fs.readFileSync(path.join(source, path.basename(part.file)));
    const hash = crypto.createHash('sha256').update(audio).digest('hex');
    if (audio.length !== part.bytes || hash !== part.sha256 || !part.file.includes(hash.slice(0, 12))) throw new Error('Audio does not match manifest: ' + part.file);
    ends.push(total += audio.length);
    audios.push(audio);
  }
  if (total !== voice.bytes) throw new Error('Audio does not match manifest: ' + voice.id);
  for (const [offset, length] of Object.values(voice.clips)){
    if (!Number.isInteger(offset) || !Number.isInteger(length) || offset < 0 || length < 100
        || !(offset + length <= ends.find(end => offset < end))) throw new Error('Invalid clip: ' + voice.id);
    // A variable-rate MP3 has to say how long it is: Apple's decoder guesses otherwise, and Safari could cut it short.
    const file = ends.findIndex(end => offset < end), start = offset - (file ? ends[file - 1] : 0);
    if (!audios[file].subarray(start, start + 64).includes('Xing')) throw new Error('A recording without its length: ' + voice.id);
  }
  // "retired" is where a recording lies that --redo has replaced: bytes no line plays
  const ranges = [...Object.values(voice.clips), ...(voice.retired || [])].sort((a, b) => a[0] - b[0]);
  if (!ranges.length || ranges[0][0] !== 0
      || ranges.some(([offset, length], i) => i + 1 < ranges.length && offset + length !== ranges[i + 1][0])
      || ranges.at(-1)[0] + ranges.at(-1)[1] !== total) throw new Error('Gaps or overlaps in voice pack: ' + voice.id);
}
const script = fs.readFileSync(input, 'utf8');
const marker = '/*__VOICE_PACK_MANIFEST__*/ { voices: [] }';
if (!script.includes(marker)) throw new Error('Missing voice manifest marker');
fs.writeFileSync(output, script.replace(marker, JSON.stringify(manifest).replace(/</g, '\\u003c')));
const destination = path.join(root, 'dist/voices');
fs.mkdirSync(destination, { recursive: true });
const keep = new Set(manifest.voices.flatMap(v => v.files.map(part => path.basename(part.file))));
for (const file of fs.readdirSync(destination)){
  if (/^nemo-[a-z0-9]+-[a-f0-9]{12}\.bin$/.test(file) && !keep.has(file)) fs.unlinkSync(path.join(destination, file));
}
for (const file of keep) fs.copyFileSync(path.join(source, file), path.join(destination, file));
fs.copyFileSync(path.join(source, 'README.md'), path.join(destination, 'README.md'));
