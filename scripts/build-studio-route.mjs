import {mkdir, readFile, writeFile} from 'node:fs/promises';

// The extension opens this URL for profiles and employer-specific handoffs.
const source = new URL('../resume/generator/index.html', import.meta.url);
const route = new URL('../applications/', import.meta.url);
const html = (await readFile(source, 'utf8')).replace('<head>', '<head><base href="../resume/generator/">');
await mkdir(route, {recursive: true});
await writeFile(new URL('index.html', route), html);
