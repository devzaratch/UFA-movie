import { readFileSync, writeFileSync } from 'node:fs';
import { movieDatabase } from '../src/data/movies.js';
import { DEAD_IDS } from '../src/data/dead-links.js';
import { catalogSnapshot, siteDate, updateHistory } from '../src/lib/catalog-updates.js';

const file = new URL('../src/data/catalog-updates.json', import.meta.url);
const { snapshot: previous, history } = JSON.parse(readFileSync(file, 'utf8'));
const snapshot = catalogSnapshot(movieDatabase, DEAD_IDS);
const next = updateHistory(previous, snapshot, history, siteDate());
writeFileSync(file, JSON.stringify({ snapshot, history: next }) + '\n');
