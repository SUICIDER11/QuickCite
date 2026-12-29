/* Isolated popup-controller regression tests. Uses real citeproc and mocked DOM/clipboard APIs. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(root,name),'utf8');
const CSL=require('../vendor/citeproc.js'),CiteCore=require('../core.js');
const style=read('styles/Leeds-Harvard-Accessed-YMD.csl');
const locales=Object.fromEntries(fs.readdirSync(path.join(root,'locales')).filter(s=>s.endsWith('.xml')).map(s=>[s.slice(8,-4),read('locales/'+s)]));
let count=0, clip=[], reject=false, fallback=false, handler;
const elements=new Map(), prefs={};
let storedKeys=[];
function el(id){
 if(!elements.has(id)){
   const classes=new Set(),label={textContent:id==='copyInText'?'Copy in-text':'Copy citation'};
   const listeners={};
   elements.set(id,{value:'',checked:false,disabled:false,hidden:false,textContent:'',innerHTML:'',className:'',
     classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},
     querySelector:()=>label,addEventListener:(event,fn)=>{listeners[event]=fn;},listeners,label});
 }
 return elements.get(id);
}
const document={getElementById:el,addEventListener:(name,fn)=>{if(name==='copy')handler=fn;},removeEventListener:()=>{handler=null;},
 execCommand:()=>{if(!fallback)return false;const data={};handler({preventDefault(){},clipboardData:{setData:(k,v)=>{data[k]=v;}}});clip.push(data);return true;}};
const timers=new Map();let serial=0;
const ctx=vm.createContext({CSL,CiteCore,document,Blob,ClipboardItem:class{constructor(data){this.data=data}},
 navigator:{clipboard:{write:async items=>{if(reject)throw Error('denied');clip.push(items[0].data);},writeText:async text=>clip.push(text)}},
 chrome:{storage:{local:{get:async keys=>{storedKeys=[...keys];return {...prefs};},set:async values=>Object.assign(prefs,values)}},runtime:{getURL:x=>x},tabs:{query:async()=>[{id:1}]},scripting:{executeScript:async()=>[{result:{type:'article-journal',title:'Test paper',authors:'Jose, Binny\nSmith, Alex\nChen, Jade',container:'Test Journal',date:'2025',doi:'10.1234/test',url:'https://example.org/article'}}]}},
 fetch:async url=>({text:async()=>read(url),json:async()=>JSON.parse(read(url))}),extractPage:()=>{},setTimeout:fn=>{timers.set(++serial,fn);return serial;},clearTimeout:id=>timers.delete(id),console});
const popup=read('popup.js').replace(/\ninit\(\);\s*$/,'');
vm.runInContext(popup,ctx);
// The preview sanitizer itself is covered by the jsdom suite. Avoid pretending to
// implement a real HTML parser in this controller-only harness.
ctx.testStyle=style;ctx.testLocales=locales;
vm.runInContext('style=testStyle;locales=testLocales;safeHtml=html=>html;styleInfo=()=>"Test CSL";',ctx);
el('type').value='article-journal';el('title').value='Test paper';el('authors').value='Jose, Binny\nSmith, Alex\nChen, Jade';el('date').value='2025';el('accessed').value='2026-12-26';el('doi').value='10.1234/test';
const run=code=>vm.runInContext(code,ctx);
const pass=name=>{count++;console.log('PASS '+name);};
(async()=>{
 assert.equal(run('refresh()'),true);assert.equal(el('inTextPreview').innerHTML,'(Jose et al., 2025)');assert.equal(el('copyInText').disabled,false);assert.match(el('preview').innerHTML,/Accessed 2026 December 26/);pass('reference and in-text previews render independently');
 const font=/font-family: 'Times New Roman', serif;/;
 const originalRef=el('preview').innerHTML, originalInText=el('inTextPreview').innerHTML;
 const rich=()=>clip.at(-1)['text/html'].text(), plain=()=>clip.at(-1)['text/plain'].text();
 await run('copyCitation(true,true)');
 assert.equal(await plain(),originalInText);assert.match(await rich(),font);assert.match(await rich(),/^<span .*<\/span>$/);
 assert.equal(el('copyInText').label.textContent,'Copied');assert.equal(el('copyRich').label.textContent,'Copy citation');assert.equal(el('status').textContent,'Copied: In-text citation');pass('default in-text copy has Times New Roman and independent button state');
 for(const timer of timers.values())timer();assert.equal(el('copyInText').label.textContent,'Copy in-text');pass('in-text copy confirmation resets');
 await run('copyCitation(true)');assert.match(await rich(),font);assert.ok((await rich()).includes(originalRef));assert.match(await plain(),/Accessed 2026 December 26/);assert.equal(el('copyRich').label.textContent,'Copied');assert.equal(el('status').textContent,'Copied: Citation');pass('default full reference copies Times New Roman without changing CSL formatting');
 const opt=el('matchDocumentFont');opt.checked=true;await opt.listeners.change();assert.equal(prefs.matchDocumentFont,true);assert.equal(el('copyRich').label.textContent,'Copy citation');pass('match document font choice is saved and clears feedback');
 await run('copyCitation(true)');assert.equal(await rich(),originalRef);assert.match(await plain(),/Accessed 2026 December 26/);pass('match document font preserves original rich reference HTML');
 await run('copyCitation(true,true)');assert.equal(await rich(),originalInText);assert.equal(await plain(),originalInText);pass('match document font preserves original rich in-text HTML');
 opt.checked=false;await opt.listeners.change();assert.equal(prefs.matchDocumentFont,false);
 await run('copyCitation(true,true)');assert.match(await rich(),font);pass('switching off document font restores Times New Roman');
 assert.equal(el('preview').innerHTML,originalRef);assert.equal(el('inTextPreview').innerHTML,originalInText);pass('copy preferences never alter CSL preview or citation metadata');
 prefs.autoCopy=true;prefs.matchDocumentFont=true;let before=clip.length;
 await run('init()');assert.deepEqual(storedKeys,['style','autoCopy','matchDocumentFont']);assert.equal(opt.checked,true);assert.equal(clip.length,before+1);assert.equal(await rich(),el('preview').innerHTML);assert.equal(el('copyRich').label.textContent,'Copy citation');pass('saved match font preference loads before automatic full-reference copy');
 prefs.matchDocumentFont=false;before=clip.length;
 await run('init()');assert.equal(opt.checked,false);assert.equal(clip.length,before+1);assert.match(await rich(),font);pass('automatic full-reference copy also respects Times New Roman');
 delete prefs.autoCopy;delete prefs.matchDocumentFont;before=clip.length;await run('init()');assert.equal(opt.checked,false);assert.equal(el('autoCopy').checked,false);assert.equal(clip.length,before);pass('fresh install defaults to Times New Roman and no auto-copy');
 await run('copyCitation(true,true)');el('date').value='2024';run('refresh()');assert.equal(el('inTextPreview').innerHTML,'(Jose et al., 2024)');assert.equal(el('copyInText').label.textContent,'Copy in-text');pass('edited metadata refreshes output and clears confirmation');
 reject=true;await run('copyCitation(true,true)');assert.equal(el('copyInText').label.textContent,'Copy in-text');assert.match(el('status').textContent,/In-text copy blocked/);pass('clipboard failure never claims success');
 fallback=true;await run('copyCitation(true,true)');assert.equal(clip.at(-1)['text/plain'],'(Jose et al., 2024)');assert.match(clip.at(-1)['text/html'],font);assert.equal(el('copyInText').label.textContent,'Copied');pass('fallback copies Times New Roman in-text HTML and plain text');
 opt.checked=true;await opt.listeners.change();await run('copyCitation(true)');assert.equal(clip.at(-1)['text/html'],el('preview').innerHTML);assert.match(clip.at(-1)['text/plain'],/Jose/);pass('fallback preserves rich reference with document font');
 console.log(count+' popup-controller tests passed (mock APIs)');
})().catch(e=>{console.error(e);process.exitCode=1;});
