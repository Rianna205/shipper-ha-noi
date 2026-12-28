// Gộp toàn bộ mã nguồn, thư viện và font vào MỘT file index.html.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const common = { bundle: true, minify: true, write: false, loader: { '.woff2': 'dataurl' }, target: 'es2022' };
const js = (await build({ ...common, entryPoints: ['src/main.js'], format: 'iife' })).outputFiles[0].text;
const css = (await build({ ...common, entryPoints: ['src/style.css'] })).outputFiles[0].text;
const html = readFileSync('src/template.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js.replaceAll('</script', '<\\/script'));
writeFileSync('index.html', html);
console.log('index.html', Math.round(html.length / 1024) + ' KB');
