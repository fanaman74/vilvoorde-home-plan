import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
const repoRoot=fileURLToPath(new URL('../../',import.meta.url));
process.chdir(repoRoot);
fs.mkdirSync('outputs',{recursive:true});
fs.mkdirSync('docs',{recursive:true});
await build({entryPoints:['work/model/viewer.js'],bundle:true,minify:true,format:'iife',outfile:'work/model/bundle.js',legalComments:'inline'});
const css=fs.readFileSync('work/model/style.css','utf8');
const js=fs.readFileSync('work/model/bundle.js','utf8');
const html=fs.readFileSync('work/model/shell.html','utf8')
  .replace('/* VIEWER_STYLE */',()=>css)
  .replace('/* VIEWER_SCRIPT */',()=>js.replace(/<\/script/gi,'<\\/script'));
const page=html.replace(/[\t ]+$/gm,'');
fs.writeFileSync('outputs/house-3d-viewer.html',page);
fs.writeFileSync('docs/index.html',page);
fs.writeFileSync('docs/.nojekyll','');
const require=createRequire(import.meta.url);
const threeDir=path.dirname(require.resolve('three'));
fs.copyFileSync(path.resolve(threeDir,'../LICENSE'),'docs/THIRD-PARTY-NOTICES.txt');
console.log('Built standalone viewer: docs/index.html and outputs/house-3d-viewer.html');
