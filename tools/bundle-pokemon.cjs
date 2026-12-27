#!/usr/bin/env node
'use strict';
// Validate the local collection and embed images into both portable builds.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: bundle-pokemon.cjs INPUT OUTPUT');
const root = path.resolve(__dirname, '../src/pokemon');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const firstKeys = Object.keys(manifest.slots), secondKeys = Object.keys(manifest.roundTwoSlots || {});
if (firstKeys.length !== 156 || secondKeys.length !== firstKeys.length
    || firstKeys.some(key => !Object.hasOwn(manifest.roundTwoSlots, key))){
  throw new Error('Each round must have the same 156 fixed reward keys');
}
const assigned = new Set();
for (const [round, slots] of [[1, manifest.slots], [2, manifest.roundTwoSlots]]){
  for (const [key, slot] of Object.entries(slots)){
    if (!manifest.pokemon[slot.id] || assigned.has(slot.id)) throw new Error('Missing or duplicate Pokémon: round ' + round + ' ' + key);
    assigned.add(slot.id);
    if (!Number.isInteger(slot.rarity) || slot.rarity < 1 || slot.rarity > 5) throw new Error('Invalid rarity: ' + key);
    const p = manifest.pokemon[slot.id];
    if (slot.rarity >= 4 && !p.legendary && !p.mythical) throw new Error('Special reward must be legendary or mythical: ' + key);
    if (slot.rarity < 4 && (p.legendary || p.mythical)) throw new Error('Legendary cannot be earned through ordinary play: ' + key);
    if (round === 2){
      const original = manifest.slots[key], first = manifest.pokemon[original.id];
      if (slot.rarity !== original.rarity || p.legendary !== first.legendary || p.mythical !== first.mythical){
        throw new Error('Second-round reward changed rarity or category: ' + key);
      }
    }
  }
}
for (const p of Object.values(manifest.pokemon)){
  if (!/^[ァ-ヶー・２]+$/.test(p.name) || p.file !== p.id + '.webp') throw new Error('Invalid name or file: ' + p.id);
  const bytes = fs.readFileSync(path.join(root, p.file));
  if (bytes.toString('ascii', 0, 4) !== 'RIFF' || bytes.toString('ascii', 8, 12) !== 'WEBP'
      || crypto.createHash('sha256').update(bytes).digest('hex') !== p.sha256) throw new Error('Invalid image: ' + p.id);
  p.image = 'data:image/webp;base64,' + bytes.toString('base64');
}
for (const [round, pool] of [[1, manifest.dailyPool], [2, manifest.roundTwoDailyPool]]){
  const allowed = new Set(Object.values(round === 1 ? manifest.slots : manifest.roundTwoSlots).map(slot => slot.id));
  if (!Array.isArray(pool) || !pool.length || pool.some(id => !allowed.has(id) || !manifest.pokemon[id]
      || manifest.pokemon[id].legendary || manifest.pokemon[id].mythical)) throw new Error('Invalid daily pool for round ' + round);
}
// Participation stickers from newDailyFrom on: Pokémon found in no fixed slot and
// in only one round's pool, so each is new to the book and never legendary.
const slotIds = new Set([...Object.values(manifest.slots), ...Object.values(manifest.roundTwoSlots)].map(slot => slot.id));
const freshSeen = new Set();
if (!/^\d{4}-\d{2}-\d{2}$/.test(manifest.newDailyFrom || '')) throw new Error('Missing newDailyFrom date');
for (const [round, pool] of [[1, manifest.newDailyPool], [2, manifest.roundTwoNewDailyPool]]){
  if (!Array.isArray(pool) || pool.length < 3) throw new Error('Invalid new daily pool for round ' + round);
  for (const id of pool){
    const p = manifest.pokemon[id];
    if (!p || p.legendary || p.mythical || slotIds.has(id) || freshSeen.has(id)) throw new Error('Invalid new daily Pokémon: ' + id);
    freshSeen.add(id);
  }
}
// あたらしい あそび: three per new game, one evolution line each, found nowhere else
const labIds = new Set();
const labKeys = Object.keys(manifest.labSlots || {});
if (labKeys.length !== 18 || labKeys.some(k => !/^lab:[a-z]+:[0-2]$/.test(k))) throw new Error('Invalid lab slots');
for (const [key, slot] of Object.entries(manifest.labSlots)){
  const p = manifest.pokemon[slot.id];
  if (!p || p.legendary || p.mythical || slotIds.has(slot.id) || freshSeen.has(slot.id) || labIds.has(slot.id)
      || ![1, 2].includes(slot.rarity)) throw new Error('Invalid lab Pokémon: ' + key);
  labIds.add(slot.id);
}
// 期間限定シール: three per event, found nowhere else
const eventIds = new Set();
const eventKeys = Object.keys(manifest.eventSlots || {});
if (eventKeys.length !== 66 || eventKeys.some(k => !/^event:[a-z0-9]{1,16}:[0-2]$/.test(k)
    || ![0, 1, 2].every(i => Object.hasOwn(manifest.eventSlots, k.slice(0, -1) + i)))) throw new Error('Invalid event slots');
for (const [key, slot] of Object.entries(manifest.eventSlots)){
  const p = manifest.pokemon[slot.id];
  if (!p || p.legendary || p.mythical || slotIds.has(slot.id) || freshSeen.has(slot.id) || labIds.has(slot.id)
      || eventIds.has(slot.id) || ![1, 2].includes(slot.rarity)) throw new Error('Invalid event Pokémon: ' + key);
  eventIds.add(slot.id);
}
// しょうがっこうの さんすう: one classmate a lesson, in the order of the lessons, found nowhere else
const schoolIds = new Set();
const schoolKeys = Object.keys(manifest.schoolSlots || {});
if (!schoolKeys.length || schoolKeys.length > 40 || schoolKeys.some((k, i) => k !== 'school:' + i)) throw new Error('Invalid school slots');
for (const [key, slot] of Object.entries(manifest.schoolSlots)){
  const p = manifest.pokemon[slot.id];
  if (!p || p.legendary || p.mythical || slotIds.has(slot.id) || freshSeen.has(slot.id) || labIds.has(slot.id)
      || eventIds.has(slot.id) || schoolIds.has(slot.id) || ![1, 2].includes(slot.rarity)) throw new Error('Invalid classmate: ' + key);
  schoolIds.add(slot.id);
}
if (slotIds.size + freshSeen.size + labIds.size + eventIds.size + schoolIds.size !== Object.keys(manifest.pokemon).length) throw new Error('A Pokémon is in no reward list');
const marker ='/*__POKEMON_MANIFEST__*/ { pokemon: {}, slots: {}, dailyPool: [] }';
const script = fs.readFileSync(input, 'utf8');
if (!script.includes(marker)) throw new Error('Missing Pokémon manifest marker');
fs.writeFileSync(output, script.replace(marker, JSON.stringify(manifest).replace(/</g, '\\u003c')));
