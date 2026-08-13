import { cp, mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.join(projectDir, 'dist', 'public');
const target = path.join(projectDir, 'android', 'app', 'src', 'main', 'assets', 'public');

await rm(target, { recursive: true, force: true });
await mkdir(target, { recursive: true });
await cp(source, target, { recursive: true });
await cp(
  new URL('../capacitor.config.json', import.meta.url),
  path.join(projectDir, 'android', 'app', 'src', 'main', 'assets', 'capacitor.config.json'),
);
console.log(`Copied web assets to ${path.relative(projectDir, target)}`);