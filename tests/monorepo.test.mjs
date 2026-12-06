/** Confere raiz Git única, endpoints e ausência de referências à distribuição antiga. */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join,extname,relative} from 'node:path';
import {ROOT,read} from './helpers.mjs';
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
const includes=(text,terms)=>{for(const term of terms)assert.ok(text.includes(term),term);};
test('origin aponta para o monorepo Promovaweb',()=>{assert.ok(git('remote','get-url','origin').includes('github.com/promovaweb/specsfy'));});
test('módulos compartilham uma única raiz Git',()=>{
 for(const name of ['brand','docs','example','hermes','skills','specialists','specsfy'])assert.equal(git('-C',name,'rev-parse','--show-toplevel'),ROOT,name);
});
test('fontes não referenciam a distribuição antiga em múltiplos repositórios',()=>{
 const patterns=[/github\.com\/specsfy\//,/raw\.githubusercontent\.com\/specsfy\//,/api\.github\.com\/repos\/specsfy\//,/(?<![./])\bspecsfy\/(?:dev|brand|skills|docs|example|specsfy|specialists|cli)\b/,/oito repositórios|oito raízes Git|repositórios independentes/,/specsfy-hub-documentator|hub-documentation\.md|collect_hub_evidence\.py/,/raiz proprietária|raízes proprietárias/];
 const extensions=new Set(['.bash','.feature','.json','.mjs','.md','.py','.sh','.toml','.ts','.yaml','.yml']);
 const skipped=new Set(['.git','.venv','node_modules','vendor','__pycache__']);
 const violations=[];
 function scan(directory){for(const entry of readdirSync(directory,{withFileTypes:true})){
  if(skipped.has(entry.name))continue;
  const path=join(directory,entry.name);
  if(entry.isDirectory()){scan(path);continue;}
  if(!entry.isFile()||!extensions.has(extname(entry.name))||['monorepo.test.mjs','test_monorepo.py'].includes(entry.name))continue;
  const content=readFileSync(path,'utf8');for(const pattern of patterns)if(pattern.test(content))violations.push(relative(ROOT,path)+': '+pattern.source);
 }}
 scan(ROOT);assert.deepEqual(violations,[]);
});
test('framework aponta o binário para o repositório próprio',()=>{
 includes(read('skills/inventory.json'),['"specsfy-documentator"']);
 includes(read('README.md'),['https://github.com/promovaweb/specsfy-cli']);
 includes(read('docs/user/installation.md'),['https://github.com/promovaweb/specsfy-cli/releases']);
 for(const path of ['cli','web','scripts/install-cli.sh','.github/workflows/cli.yml','.github/workflows/cli-release.yml'])assert.ok(!existsSync(join(ROOT,path)),path);
});
