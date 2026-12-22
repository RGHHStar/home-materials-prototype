// Optional, read-only deployment check. No credentials or cache busting.
// The three paths are fixed artifacts of the pre-dist release. Never dump responses.
import {readFile} from 'node:fs/promises';
const base='https://home-materials-prototype.pages.dev/';
const paths=['AGENTS.md','work/test-auth.cjs','migrations/0004_surveys.sql'];
const local=await readFile(new URL('../dist/index.html',import.meta.url));
async function read(path){
 const response=await fetch(base+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});
 const {status,headers}=response;
 const body=Buffer.from(await response.arrayBuffer());
 const html=/^text\/html\b/i.test(headers.get('content-type')||'');
 const cache=headers.get('cf-cache-status')||'none';
 const age=headers.get('age')||'-';
 console.log('/'+path,'HTTP',status,body.length,'bytes','cache',cache,'age',age);
 return {status,html,body};
}

console.log('Read-only release check',new Date().toISOString(),base);
const home=await read('');
if(home.status!==200||!home.html||!home.body.includes('EverDwell'))throw Error('Homepage unavailable. Release not verified.');
const normalize=bytes=>bytes.toString('utf8').replaceAll('\r\n','\n');
if(normalize(home.body)!==normalize(local)){
 console.error('Homepage differs from local dist. Check the intended release.');
 process.exitCode=1;
}
for(const path of paths){
 const {status,html,body}=await read(path);
 if(status===404||status===410)continue;
 if(status===200&&html&&body.equals(home.body))continue;
 console.error('Unexpected response for former release artifact /'+path);
 process.exitCode=1;
}
if(!process.exitCode)console.log('Homepage and the three prior release paths match expectations at this edge.');
