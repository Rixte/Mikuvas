import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { buildAll } from '../scripts/build.mjs';
import { packageAll } from '../scripts/package.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const plain = value => JSON.parse(JSON.stringify(value));
function setup(initial = {}, libraryFile = 'src/shared/image-library.js') {
  const stored = structuredClone(initial); let receiver; let failWrites = false; const registrations = [];
  const api = {
    storage: { get:async keys => Object.fromEntries(keys.map(key => [key, structuredClone(stored[key])])), set:async values => { if (failWrites) throw new Error('Storage full'); Object.assign(stored, structuredClone(values)); } },
    runtime: { getURL:rel => `chrome-extension://test/${rel}`, onMessage:{ addListener:fn => { receiver = fn; } } },
    permissions:{ contains:async ({origins}) => origins[0] === 'https://canvas.allowed.edu/*' },
    scripting:{ unregisterContentScripts:async () => {}, registerContentScripts:async entries => registrations.push(...plain(entries)), insertCSS:async () => {}, executeScript:async () => {} }
  };
  const ctx = vm.createContext({ URL, console, Mikuvas:{api} });
  for (const file of ['src/shared/utils.js','src/shared/official-types.js',libraryFile,'src/content/contrast-guard.js','src/background/background.js']) vm.runInContext(fs.readFileSync(path.join(ROOT,file),'utf8'),ctx,{filename:file});
  return { ...ctx.Mikuvas, stored, registrations, failWrites:() => { failWrites = true; }, send:message => new Promise(resolve => receiver(message,{},resolve)) };
}
const upload = (id = 'upload-one') => ({ id, name:'My Miku', width:1000, height:700, url:'data:image/webp;base64,UklGRg==' });
test('crop inputs clamp invalid and extreme values', () => {
  const {imageLibrary:lib} = setup();
  assert.deepEqual(plain(lib.normalizeCrop({x:-3,y:400,zoom:0})),{x:0,y:100,zoom:1});
  assert.deepEqual(plain(lib.normalizeCrop({x:NaN,y:Infinity,zoom:'2'})),{x:50,y:20,zoom:1});
  assert.deepEqual(plain(lib.normalizeCrop(null)),{x:50,y:20,zoom:1});
});
test('crop geometry matches cover, zoom, edge positioning and never exposes empty space', () => {
  const {imageLibrary:lib} = setup();
  assert.deepEqual(plain(lib.cropGeometry({width:600,height:600},{x:50,y:50,zoom:1},262,220)),{width:262,height:262,left:0,top:-21});
  for (const image of [{width:1600,height:300},{width:300,height:1600}]) for(const zoom of [1,1.5,3]) for(const pos of [0,50,100]) {
    const g = lib.cropGeometry(image,{x:pos,y:pos,zoom},248,302);
    assert.ok(g.width >= 248 && g.height >= 302); assert.ok(g.left <= 0 && g.top <= 0);
    assert.ok(g.left + g.width >= 248 - 1e-8 && g.top + g.height >= 302 - 1e-8);
  }
});
test('uploads reject remote URLs, SVG, oversized data and invalid dimensions', () => {
  const {imageLibrary:lib} = setup();
  assert.equal(lib.validateUpload(upload()).name,'My Miku');
  for(const value of ['https://example.com/miku.jpg','javascript:alert(1)','data:image/svg+xml;base64,PHN2Zz4=','data:image/webp;base64,AA";)']) assert.throws(() => lib.validateUpload({...upload(),url:value}));
  assert.throws(() => lib.validateUpload({...upload(),width:0}));
  assert.throws(() => lib.validateUpload({...upload(),height:1601}));
  assert.throws(() => lib.validateUpload({...upload(),url:'data:image/webp;base64,' + 'A'.repeat(lib.MAX_IMAGE_CHARS)}));
});
test('automatic artwork rotates, avoids duplicates and respects favourites', () => {
  const {imageLibrary:lib} = setup(); const images=[{id:'a'},{id:'b'},{id:'c'}];
  const a=lib.autoImage('course',images,new Set(),0,[]);
  assert.equal(lib.autoImage('course',images,new Set(),0,[]).id,a.id);
  assert.notEqual(lib.autoImage('course',images,new Set(),1,[]).id,a.id);
  assert.notEqual(lib.autoImage('course',images,new Set([a.id]),0,[]).id,a.id);
  assert.equal(lib.autoImage('course',images,new Set(),0,['b']).id,'b');
  assert.ok(lib.autoImage('course',images,new Set(),0,['deleted']));
});
test('library survives corrupt saved records and always includes credited default', () => {
  const {imageLibrary:lib} = setup();
  const images=lib.getImages({imageLibrary:[null,{id:'upload-bad'},upload()]});
  assert.equal(images.length,2); assert.equal(images[0].license,'CC BY-NC 3.0');
  assert.match(images[0].source,/piapro.net/); assert.equal(images[1].id,'upload-one');
});
test('parallel image uploads and course saves do not overwrite each other', async () => {
  const s=setup();
  const result=await Promise.all([s.send({type:'ADD_IMAGE',image:upload('upload-one')}),s.send({type:'ADD_IMAGE',image:upload('upload-two')})]);
  assert.ok(result.every(r=>r.ok)); assert.equal(s.stored.imageLibrary.length,2);
  const saved=await Promise.all(['https://school-a.edu::101','https://school-b.edu::101'].map((courseKey,i)=>s.send({type:'SAVE_MAPPING',courseKey,mapping:{imageId:i?'upload-two':'upload-one',crop:{zoom:2}}})));
  assert.ok(saved.every(r=>r.ok)); assert.equal(Object.keys(s.stored.courseMappings).length,2);
  assert.equal(s.stored.courseMappings['https://school-b.edu::101'].imageId,'upload-two');
});
test('delete removes mappings and preset references, keeping other images', async () => {
  const mappings={'https://school.edu::1':{imageId:'upload-one'},'https://school.edu::2':{imageId:'upload-two'}};
  const s=setup({imageLibrary:[upload('upload-one'),upload('upload-two')],favouriteIds:['upload-one'],courseMappings:mappings,savedPresets:[{id:'p',courseMappings:mappings}]});
  assert.equal((await s.send({type:'DELETE_IMAGE',imageId:'upload-one'})).ok,true);
  assert.equal(s.stored.imageLibrary.length,1); assert.equal(s.stored.favouriteIds.length,0);
  assert.equal(Object.keys(s.stored.courseMappings).length,1); assert.equal(Object.keys(s.stored.savedPresets[0].courseMappings).length,1);
  assert.equal((await s.send({type:'DELETE_IMAGE',imageId:'builtin-miku-original'})).ok,false);
});
test('stale selections, unsafe keys, duplicate IDs and storage failures report errors', async () => {
  const s=setup({imageLibrary:[upload()]});
  assert.equal((await s.send({type:'SAVE_MAPPING',courseKey:'__proto__',mapping:{imageId:'upload-one'}})).ok,false);
  assert.equal((await s.send({type:'SAVE_MAPPING',courseKey:'https://school.edu::1',mapping:{imageId:'missing'}})).ok,false);
  assert.equal((await s.send({type:'ADD_IMAGE',image:upload()})).ok,false);
  s.failWrites(); assert.equal((await s.send({type:'FAVORITE_IMAGE',imageId:'upload-one'})).error,'Storage full'); assert.equal(s.stored.favouriteIds,undefined);
});
test('upload count limit and favourite toggling', async () => {
  const s=setup({imageLibrary:Array.from({length:30},(_,i)=>upload(`upload-${i}`))});
  assert.equal((await s.send({type:'ADD_IMAGE',image:upload('upload-new')})).ok,false);
  await s.send({type:'FAVORITE_IMAGE',imageId:'upload-0'}); assert.deepEqual(s.stored.favouriteIds,['upload-0']);
  await s.send({type:'FAVORITE_IMAGE',imageId:'upload-0'}); assert.deepEqual(s.stored.favouriteIds,[]);
});
test('custom origins register only granted HTTPS domains and include image features', async () => {
  const s=setup({customOrigins:['https://canvas.allowed.edu/*','https://canvas.denied.edu/*','http://insecure.edu']});
  assert.equal((await s.send({type:'SYNC_CUSTOM_ORIGINS'})).ok,true); assert.equal(s.registrations.length,2);
  assert.deepEqual(s.registrations[0].matches,['https://canvas.allowed.edu/*']);
  assert.ok(s.registrations[0].css.includes('styles/mikuvas.css')); assert.ok(s.registrations[1].js.includes('shared/image-library.js'));
});
test('Canvas helpers and contrast guard retain expected behaviour', () => {
  const {utils,contrastGuard:g}=setup();
  assert.equal(utils.normalizeCustomOrigin('https://Canvas.School.EDU/courses/1'),'https://canvas.school.edu/*');
  for(const input of ['http://school.edu','school','https://user:pass@school.edu','https://school.edu:8443']) assert.equal(utils.normalizeCustomOrigin(input),null);
  assert.equal(utils.extractCourseIdFromHref('/courses/123/files'),'123');
  assert.deepEqual(plain(utils.parseCanvasJson('while(1);[{"id":7}]')),[{id:7}]);
  assert.equal(utils.formatGradeBadge(95.46,'A'),'A · 95.5%');
  const result=g.classifyContrastFix({bg:g.parseRgbColor('rgb(255,255,255)'),text:g.parseRgbColor('rgb(34,34,34)'),border:g.parseRgbColor('rgb(215,218,222)')});
  assert.equal(result.fixBg,'surface'); assert.equal(result.fixText,true); assert.equal(result.fixBorder,true);
});
test('both fresh browser builds contain every referenced file and Mikuvas identity', () => {
  buildAll();
  for(const target of ['chrome','firefox']) {
    const dir=path.join(ROOT,'dist',target); const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
    assert.equal(manifest.name,'Mikuvas'); assert.equal(manifest.version,'0.1.0'); assert.equal(manifest.manifest_version,3);
    assert.ok(manifest.description.length<=132); assert.deepEqual(manifest.host_permissions,['https://*.instructure.com/*']);
    const files = [...Object.values(manifest.icons),manifest.action.default_popup,'shared/image-library.js','assets/artwork/miku-original.jpg','LICENSE','ARTWORK.md','PRIVACY.md'];
    for(const entry of manifest.content_scripts) files.push(...entry.js||[],...entry.css||[]);
    files.push(...manifest.background.scripts||[manifest.background.service_worker]);
    for(const file of files) assert.ok(fs.statSync(path.join(dir,file)).size>0,`Missing ${target}/${file}`);
    if(target==='firefox') assert.equal(manifest.browser_specific_settings.gecko.id,'mikuvas@rixte.extension');
  }
});
test('every source script parses and image data is not cached on Canvas', () => {
  function walk(dir) { return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(dir,e.name)):[path.join(dir,e.name)]); }
  for(const file of walk(path.join(ROOT,'src')).filter(file=>file.endsWith('.js'))) assert.doesNotThrow(()=>new vm.Script(fs.readFileSync(file,'utf8'),{filename:file}));
  const controller=fs.readFileSync(path.join(ROOT,'src/content/content.js'),'utf8');
  assert.ok(!controller.includes('JSON.stringify(artCache)')); assert.ok(!controller.includes('loadChampionRoster'));
});

test('typed uploads retain their category and all built-in types have official discovery links', async () => {
  const s=setup();
  assert.equal(s.officialTypes.length,13);
  assert.equal(new Set(s.officialTypes.map(type=>type.id)).size,13);
  assert.ok(s.officialTypes.every(type=>type.source.startsWith('https://')));
  assert.equal((await s.send({type:'ADD_IMAGE',image:{...upload(),typeId:'snow'}})).ok,true);
  assert.equal(s.stored.imageLibrary[0].typeId,'snow');
  assert.equal(s.imageLibrary.validateUpload({...upload(),typeId:'invalid'}).typeId,'other');
});

test('personal images work as protected built-ins and never enter public release ZIPs', { skip:!fs.existsSync(path.join(ROOT,'.mikuvas-local/catalog.json')) }, async () => {
  const local=JSON.parse(fs.readFileSync(path.join(ROOT,'.mikuvas-local/catalog.json')));
  buildAll({personal:true});
  const personal=setup({},'dist/personal/chrome/shared/image-library.js');
  assert.equal(personal.imageLibrary.builtins.length,local.length+1);
  for(const image of personal.imageLibrary.builtins.filter(image=>image.personalOnly)) {
    assert.notEqual(image.license,'CC BY-NC 3.0');
    assert.ok(fs.statSync(path.join(ROOT,'dist/personal/chrome',image.file)).size>0);
    const result=await personal.send({type:'SAVE_MAPPING',courseKey:'https://school.edu::1',mapping:{imageId:image.id}});
    assert.equal(result.ok,true,`Cannot save ${image.name}`);
    assert.equal((await personal.send({type:'DELETE_IMAGE',imageId:image.id})).ok,false);
  }
  packageAll();
  for(const target of ['chrome','firefox']) {
    assert.equal(fs.existsSync(path.join(ROOT,'dist',target,'assets/artwork/personal')),false);
    assert.match(fs.readFileSync(path.join(ROOT,'dist',target,'shared/image-library.js'),'utf8'),/const personalArtwork = \[\]; \/\/ PERSONAL_ARTWORK/);
    const zip=fs.readFileSync(path.join(ROOT,`dist/mikuvas-${target}-v0.1.0.zip`));
    const names=[]; let offset=0;
    while(zip.readUInt32LE(offset)===0x04034b50) {
      const length=zip.readUInt16LE(offset+26), extra=zip.readUInt16LE(offset+28), compressed=zip.readUInt32LE(offset+18);
      names.push(zip.subarray(offset+30,offset+30+length).toString('utf8'));
      offset+=30+length+extra+compressed;
    }
    assert.ok(names.includes('assets/artwork/miku-original.jpg'));
    assert.ok(names.every(name=>!name.startsWith('assets/artwork/personal/')));
  }
});
