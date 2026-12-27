// Oyunu derler, sonucu docs/ (web) ve windows/app/oyun/ (Windows) klasörlerine koyar: node yap.mjs
import fs from 'fs'; import { execSync } from 'child_process';
const kok = new URL('.', import.meta.url), y = p => new URL(p, kok);
if (!fs.existsSync(y('oyun/node_modules'))) execSync('npm ci', { cwd: y('oyun/'), stdio: 'inherit' });
execSync('node build.mjs', { cwd: y('oyun/'), stdio: 'inherit' });
for (const d of ['docs/', 'windows/app/oyun/']) { fs.mkdirSync(y(d), { recursive: true }); fs.copyFileSync(y('oyun/dist/COR.html'), y(d + 'index.html')); for (const f of ['ucus.webm', 'muzik.mp3', 'ses2.mp3', 'SESLER.txt']) fs.copyFileSync(y('oyun/dist/' + f), y(d + f)); }
console.log('Hazır: docs/index.html');
