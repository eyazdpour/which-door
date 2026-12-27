// Runs every unit test in test/unit with Node's own test runner: node test/unit.mjs
// (One command that works the same on Node 18, 20 and 22, on every system.)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'unit');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.test.mjs')).sort()) await import(pathToFileURL(path.join(dir, f)).href);
