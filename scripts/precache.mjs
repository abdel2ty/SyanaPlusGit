// Runs after `next build`: lists every file the site needs so the service worker can store it up front.
import { readdirSync, writeFileSync } from 'node:fs';
const walk = d => readdirSync(d, { withFileTypes: true }).flatMap(f => f.isDirectory() ? walk(d + '/' + f.name) : [d + '/' + f.name]);
const pages = ['/', '/gallery', '/track', '/estimate', '/tools', '/book', '/reviews', '/shop', ...['screen', 'battery', 'charging', 'water', 'sound', 'power'].map(s => '/fault/' + s)];
const files = walk('public').map(f => f.slice(6)).filter(f => !['/sw.js', '/precache.json'].includes(f));
const assets = walk('.next/static').map(f => '/_next/static' + f.slice(12).split('/').map(encodeURIComponent).join('/'));
writeFileSync('public/precache.json', JSON.stringify([...pages, ...files, ...assets]));
