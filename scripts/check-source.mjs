import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const files = [];
function walk(dir) { for (const e of readdirSync(dir,{withFileTypes:true})) {const p=path.join(dir,e.name); if(e.isDirectory()) walk(p); else if(/\.(jsx?|mjs)$/.test(p)) files.push(p);} }
for(const dir of ['src','server','api','tests','checks','scripts']) walk(dir);
files.push('vite.config.js');
let failed=0;
for(const file of files){
  const source=readFileSync(file,'utf8');
  for(const match of source.matchAll(/(?:\bfrom\s*|\bimport\s*)(['"])(\.[^'"\n]+)\1/g)){
    const p=path.resolve(path.dirname(file),match[2]);
    if(!['','.js','.jsx','.mjs','.css','/index.js','/index.jsx'].some(ext=>existsSync(p+ext))){console.error(`${file}: missing ${match[2]}`);failed++;}
  }
  if(!file.endsWith('.jsx')) { const r=spawnSync(process.execPath,['--check',file],{encoding:'utf8'}); if(r.status!==0){console.error(r.stderr);failed++;} }
}
console.log(`Checked ${files.length} source files for local imports and non-JSX JavaScript syntax. ${failed} failures.`);
if(failed) process.exitCode=1;
