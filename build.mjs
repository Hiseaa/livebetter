import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
const files = ['/index.html','/assets/app.js','/assets/style.css','/assets/training.js','/assets/training-tools.js'];
const types = {html:'text/html',js:'text/javascript',css:'text/css'};
const assets = Object.fromEntries(await Promise.all(files.map(async path=>[
  path,[types[path.split('.').pop()]+'; charset=utf-8',await readFile('dist'+path,'utf8')]
])));
assets['/'] = assets['/index.html'];
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await writeFile('dist/server/index.js','const assets = '+JSON.stringify(assets)+';\n'+await readFile('worker.mjs','utf8'));
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');

