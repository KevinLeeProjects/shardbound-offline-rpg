const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
process.chdir(path.join(__dirname, '..'));
const read = file => fs.readFileSync(file, 'utf8');
const source = read('sw.js');
new vm.Script(source);
const files = Array.from(source.match(/const ASSETS\s*=\s*\[([\s\S]*?)\]/)[1].matchAll(/['"]([^'"]+)['"]/g), m => m[1]);
assert(files.includes('index.html'));
for (const file of files) {
  assert(fs.existsSync(file), 'Missing offline asset ' + file);
  if (file.endsWith('.js')) new vm.Script(read(file), { filename: file });
}
for (const [, file] of read('index.html').matchAll(/<script[^>]+src="([^"?]+)/g)) {
  assert(files.includes(file), 'Uncached script ' + file);
}
for (const {src} of JSON.parse(read('manifest.webmanifest')).icons) {
  assert(files.includes(src), 'Uncached app icon ' + src);
}
console.log('Verified', files.length, 'offline entries.');
