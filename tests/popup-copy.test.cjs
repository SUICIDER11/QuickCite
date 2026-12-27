/* Isolated popup-controller regression tests. Uses real citeproc and mocked DOM/clipboard APIs. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const CSL=require('../vendor/citeproc.js'),CiteCore=require('../core.js');
const style=read('styles/Leeds-Harvard-Accessed-YMD.csl');
const locales=Object.fromEntries(fs.readdirSync(path.join(root,'locales')).filter(s=>s.endsWith('.xml')).map(s=>[s.slice(8,-4),read('locales/'+s)]));
let count=0, clip=[], reject=false, fallback=false, handler;
const elements=new Map();
function el(id){
 if(!elements.has(id)){
   const classes=new Set(),label={textContent:id==='copyInText'?'Copy in-text':'Copy citation'};
   elements.set(id,{value:'',disabled:false,hidden:false,textContent:'',innerHTML:'',className:'',
     classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},
     querySelector:()=>label,addEventListener(){},label});
 }
 return elements.get(id);
}
const document={getElementById:el,addEventListener:(name,fn)=>{if(name==='copy')handler=fn;},removeEventListener:()=>{handler=null;},
 execCommand:()=>{if(!fallback)return false;const data={};handler({preventDefault(){},clipboardData:{setData:(k,v)=>{data[k]=v;}}});clip.push(data);return true;}};
const timers=new Map();let serial=0;
const ctx=vm.createContext({CSL,CiteCore,document,Blob,ClipboardItem:class{constructor(data){this.data=data}},
 navigator:{clipboard:{write:async items=>{if(reject)throw Error('denied');clip.push(items[0].data);},writeText:async text=>clip.push(text)}},
 chrome:{storage:{local:{get:()=>new Promise(()=>{})}},runtime:{getURL:x=>x},tabs:{query:()=>new Promise(()=>{})}},
 fetch:()=>new Promise(()=>{}),setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id),console});
const popup=read('popup.js').replace(/\ninit\(\);\s*$/,'');
vm.runInContext(popup,ctx);
// The preview sanitizer itself is covered by the jsdom suite. Avoid pretending to
// implement a real HTML parser in this controller-only harness.
ctx.testStyle=style;ctx.testLocales=locales;
vm.runInContext('style=testStyle;locales=testLocales;safeHtml=html=>html;',ctx);
el('type').value='article-journal';el('title').value='Test paper';el('authors').value='Jose, Binny\nSmith, Alex\nChen, Jade';el('date').value='2025';el('accessed').value='2026-12-26';el('doi').value='10.1234/test';
const run=code=>vm.runInContext(code,ctx);
const pass=name=>{count++;console.log('PASS '+name);};
(async()=>{
 assert.equal(run('refresh()'),true);assert.equal(el('inTextPreview').innerHTML,'(Jose et al., 2025)');assert.equal(el('copyInText').disabled,false);assert.match(el('preview').innerHTML,/Accessed 2026 December 26/);pass('reference and in-text previews render independently');
 await run('copyCitation(true,true,true)');assert.equal(await clip.at(-1)['text/plain'].text(),'(Jose et al., 2025)');assert.equal(await clip.at(-1)['text/html'].text(),'(Jose et al., 2025)');assert.equal(el('copyInText').label.textContent,'Copied');assert.equal(el('copyRich').label.textContent,'Copy citation');pass('in-text rich/plain clipboard and independent button state');
 for(const timer of timers.values())timer();assert.equal(el('copyInText').label.textContent,'Copy in-text');pass('in-text copy confirmation resets');
 await run('copyCitation(true)');assert.match(await clip.at(-1)['text/plain'].text(),/Accessed 2026 December 26/);assert.equal(el('copyRich').label.textContent,'Copy citation');pass('auto-copy still copies full reference');
 await run('copyCitation(false)');assert.match(clip.at(-1),/Accessed 2026 December 26/);pass('plain copy still copies full reference');
 await run('copyCitation(true,true,true)');el('date').value='2024';run('refresh()');assert.equal(el('inTextPreview').innerHTML,'(Jose et al., 2024)');assert.equal(el('copyInText').label.textContent,'Copy in-text');pass('edited metadata refreshes output and clears confirmation');
 reject=true;await run('copyCitation(true,true,true)');assert.equal(el('copyInText').label.textContent,'Copy in-text');assert.match(el('status').textContent,/In-text copy blocked/);pass('clipboard failure never claims success');
 fallback=true;await run('copyCitation(true,true,true)');assert.equal(clip.at(-1)['text/plain'],'(Jose et al., 2024)');assert.equal(clip.at(-1)['text/html'],'(Jose et al., 2024)');assert.equal(el('copyInText').label.textContent,'Copied');pass('clipboard fallback copies in-text citation');
 console.log(count+' popup-controller tests passed (mock APIs)');
})().catch(e=>{console.error(e);process.exitCode=1;});
