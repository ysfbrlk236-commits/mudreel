import { build } from 'esbuild'; import fs from 'fs';
const isci = (await build({ entryPoints: ['src/isci.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'chrome84', charset: 'utf8' })).outputFiles[0].text;
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, write: false, format: 'iife', target: 'chrome84', charset: 'utf8', define: { ISCI: JSON.stringify(isci) } });
const js = r.outputFiles[0].text.replace(/<\/script/gi, '<\\/script').replace(/<head/gi, '<\\head');
const ilk = (await build({ entryPoints: ['src/ilk.js'], minify: true, write: false, target: 'chrome61', charset: 'utf8' })).outputFiles[0].text;
fs.mkdirSync('dist', { recursive: true }); fs.writeFileSync('dist/COR.html', fs.readFileSync('src/page.html', 'utf8').replace('/*YAZI*/', () => fs.readFileSync('fonts.css', 'utf8')).replace('/*ILK*/', () => ilk).replace('/*OYUN*/', () => js)); console.log((fs.statSync('dist/COR.html').size / 1024 | 0) + ' KB');

for (const f of fs.readdirSync('ses')) fs.copyFileSync('ses/' + f, 'dist/' + f);
