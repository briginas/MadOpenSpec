import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,realpath,rm,readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {makeInstallers,execute,bmadBin} from '../src/installers.ts';
import {setupProject} from '../src/setup.ts';
test('installer adapters use pinned package, stable options and isolated user config',async t=>{
  const root=await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-adapter-')));t.after(()=>rm(root,{recursive:true,force:true}));
  const calls: [string, string[], import('../src/types.ts').ProcessOptions & {env: NodeJS.ProcessEnv}][]=[],logs: string[]=[];const i=makeInstallers({run:async(...args)=>{calls.push(args as [string, string[], import('../src/types.ts').ProcessOptions & {env: NodeJS.ProcessEnv}]);return {code:0,stdout:'installer log',stderr:''};},log:text=>logs.push(text)});
  await i.bmad(root,{userName:'Developer',communicationLanguage:'Russian',documentOutputLanguage:'Russian'});await i.openspec(root);
  assert.equal(JSON.parse(await readFile(path.join(path.dirname(bmadBin()),'../../package.json'),'utf8')).version,'6.12.4');
  assert.deepEqual(calls[0][1].slice(1),['install','--directory',root,'--modules','bmm','--tools','codex','--user-name','Developer','--communication-language','Russian','--document-output-language','Russian','--output-folder','_bmad-output','--no-shims','--yes']);
  for(const [,args,{env,cwd}]of calls){assert.equal(cwd,root);assert.notEqual(env.HOME,os.homedir());assert.notEqual(env.CODEX_HOME,process.env.CODEX_HOME);assert.equal(args.includes('latest'),false);}
  assert.equal(logs.length,2);
});
test('process runner closes stdin and reports timeout and nonzero exit',async()=>{
  const r=await execute(process.execPath,['-e','process.stdin.on("end",()=>process.exit(7));process.stdin.resume()']);assert.equal(r.code,7);
  await assert.rejects(execute(process.execPath,['-e','setInterval(()=>{},1000)'],{timeout:25}),/время/);
});

test('BMAD 7 checks tools offline, pins both module refs and rejects installer failure', async t => {
  const root = await realpath(await mkdtemp(path.join(os.tmpdir(),'mad-adapter7-')));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const calls: string[] = [];
  const i = makeInstallers({run:async (file,args,options)=>{
    calls.push(file);
    if (file === process.execPath) {
      assert.match(args[0],/bmad-method-7.*bmad-method.js/);
      assert.deepEqual(args.slice(1),['install','--directory',root,'--modules','core-tools#v7.2.1,method#v7.2.1','--tools','codex','--yes','--copy','--no-telemetry']);
      assert.notEqual(options?.env?.HOME,os.homedir());
      assert.equal(options?.env?.BMAD_INSTALLER_SOURCE_OVERRIDE,undefined);
    }
    return {code:file === process.execPath || file === 'python3' ? 1 : 0, stdout:'',stderr:''};
  }});
  for (const dryRun of [true,false]) {
    const report = await setupProject(root,{dryRun},{installers:i});
    assert.equal(report.toolchain,'blocked');
    assert.equal(report.issues[0].code,'MISSING_PREREQUISITE');
    assert.match(report.issues[0].message,/PyYAML/);
    assert.deepEqual(calls.splice(0),['git','uv','python3']);
    assert.deepEqual(await readdir(root),[]);
  }
  await assert.rejects(i.bmad(root,{bmadVersion:'7.2.1',userName:'Developer',communicationLanguage:'Russian',documentOutputLanguage:'English'}),/Installer/);
});
