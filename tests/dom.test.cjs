/* Development-only tests. Run npm install in tests/, then node dom.test.cjs. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const extraction=fs.readFileSync(path.join(root,'extract.js'),'utf8');
const script=n=>fs.readFileSync(path.join(root,n),'utf8');
function scrape(html,url='https://example.org/article'){
 const d=new JSDOM(html,{url,runScripts:'outside-only'});d.window.eval(extraction);const data=d.window.extractPage();d.window.close();return data;
}
const highwire=`<html><head><title>Publisher page</title>
<meta name="citation_title" content="Journal paper"><meta name="citation_author" content="Wang, Alex"><meta name="citation_author" content="Smith, Jane">
<meta name="citation_journal_title" content="Science Examples"><meta name="citation_doi" content="10.1234/example"><meta name="citation_date" content="2025/12/04"><meta name="citation_volume" content="16"><meta name="citation_issue" content="2"><meta name="citation_firstpage" content="7"><meta name="citation_lastpage" content="13"><link rel="canonical" href="https://example.org/paper"></head></html>`;
const schema=`<script type="application/ld+json">{"@graph":[{"@type":"WebPage","name":"Site"},{"@type":"ScholarlyArticle","headline":"JSON-LD paper","author":[{"@type":"Person","givenName":"Alex","familyName":"Smith"},{"@type":"Organization","name":"University"}],"datePublished":"2024-07-01","identifier":{"@type":"PropertyValue","propertyID":"DOI","value":"10.1234/json"},"isPartOf":{"@type":"PublicationIssue","issueNumber":"3","isPartOf":{"@type":"PublicationVolume","volumeNumber":"8","isPartOf":{"@type":"Periodical","name":"Journal"}}}}]}</script>`;
const h=scrape(highwire);
assert.equal(h.type,'article-journal');assert.equal(h.doi,'10.1234/example');assert.equal(h.page,'7-13');assert.equal(h.authors,'Wang, Alex\nSmith, Jane');assert.equal(h.url,'https://example.org/paper');console.log('PASS Highwire academic metadata');
const s=scrape(schema);assert.equal(s.type,'article-journal');assert.equal(s.container,'Journal');assert.equal(s.authors,'Smith, Alex\norg: University');assert.equal(s.volume,'8');assert.equal(s.issue,'3');assert.equal(s.doi,'10.1234/json');console.log('PASS JSON-LD nested journal and authors');
const web=scrape('<title>Fallback</title><meta property="og:title" content="A webpage"><meta property="og:site_name" content="Example Site"><meta name="author" content="Alex Smith">');
assert.equal(web.type,'webpage');assert.equal(web.title,'A webpage');assert.equal(web.container,'Example Site');console.log('PASS Open Graph webpage');
const fallback=scrape('<title>Simple page</title>');assert.equal(fallback.title,'Simple page');assert.equal(fallback.date,'');assert.equal(fallback.url,'https://example.org/article');console.log('PASS fallback metadata');
const malformed=scrape('<title>Broken JSON</title><script type="application/ld+json">{broken</script>');assert.equal(malformed.title,'Broken JSON');console.log('PASS malformed JSON handled');
async function popupTest(savedAutoCopy=false,savedMatchDocumentFont=false){
 const d=new JSDOM(script('popup.html'),{url:'https://extension.test/popup.html',runScripts:'outside-only',pretendToBeVisual:true});const w=d.window;
 let storage=savedAutoCopy?{autoCopy:true,matchDocumentFont:savedMatchDocumentFont}:{},clipboard=[],permissions=[],crossref=[],allowCrossref=true;
 w.chrome={runtime:{getURL:x=>x},storage:{local:{get:async()=>({...storage}),set:async v=>Object.assign(storage,v),remove:async k=>delete storage[k]}},tabs:{query:async()=>[{id:10,title:'Test',url:'https://example.org/article'}]},scripting:{executeScript:async()=>[{result:h}]},permissions:{request:async args=>{permissions.push(args);return allowCrossref;}}};
 w.fetch=async (url,options)=>{
   if(url.startsWith('https://api.crossref.org/')){crossref.push({url,options});return {ok:true,json:async()=>({message:{type:'journal-article',title:['Lookup title'],publisher:'Crossref Publisher',DOI:'10.1234/example'}})};}
   return {text:async()=>script(url),json:async()=>JSON.parse(script(url))};
 };
 w.ClipboardItem=class{constructor(data){this.data=data}};
 Object.defineProperty(w.navigator,'clipboard',{value:{write:async items=>clipboard.push({rich:items[0].data}),writeText:async text=>clipboard.push({text})}});
 for(const f of ['vendor/citeproc.js','extract.js','core.js','popup.js'])w.eval(script(f));
 const el=id=>w.document.getElementById(id);
 async function until(pred){for(let i=0;i<300;i++){if(pred())return;await new Promise(r=>setTimeout(r,10));}throw Error('Timed out: '+el('status').textContent)}
 const fileText=blob=>new Promise((resolve,reject)=>{const reader=new w.FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(blob);});
 const font=/font-family: 'Times New Roman', serif;/;
 if(savedAutoCopy){
   await until(()=>clipboard.length===1 && el('status').classList.contains('success'));
   assert.equal(el('autoCopy').checked,true);
   assert.equal(el('matchDocumentFont').checked,savedMatchDocumentFont);
   const html=await fileText(clipboard[0].rich['text/html']);
   if(savedMatchDocumentFont)assert.equal(html,el('preview').innerHTML);else assert.match(html,font);
   console.log('PASS saved Auto-copy respects font preference: '+savedMatchDocumentFont);
   d.window.close();return;
 }
 await until(()=>el('status').textContent==='Citation ready');
 assert.equal(el('autoCopy').checked,false);assert.equal(el('matchDocumentFont').checked,false);assert.equal(el('copyPlain'),null);assert.equal(clipboard.length,0);console.log('PASS default Auto-copy remains off');
 el('copyRich').click();await until(()=>clipboard.length===1&&el('status').classList.contains('success'));
 el('title').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.match(await fileText(clipboard[0].rich['text/html']),font);assert.ok(clipboard[0].rich['text/plain']);
 assert.equal(el('accessed').value,w.CiteCore.nowDate());assert.match(el('preview').textContent,/\[Accessed \d{4} \w+ \d+\]$/);
 assert.equal(el('inTextPreview').textContent,'(Wang and Smith, 2025)');
 assert.equal(el('preview').querySelector('i').textContent,'Science Examples');console.log('PASS popup rich/plain clipboard payload and local date (mock APIs)');
 el('title').value='Edited title';el('title').dispatchEvent(new w.Event('input',{bubbles:true}));assert.match(el('preview').textContent,/Edited title/);
 el('matchDocumentFont').checked=true;el('matchDocumentFont').dispatchEvent(new w.Event('change'));await until(()=>storage.matchDocumentFont===true);
 el('copyRich').click();await until(()=>clipboard.length===2&&el('status').textContent==='Copied: Citation');
 assert.match(await fileText(clipboard[1].rich['text/plain']),/Edited title/);assert.equal(await fileText(clipboard[1].rich['text/html']),el('preview').innerHTML);
 assert.equal(el('copyRich').textContent,'Copied');console.log('PASS editable metadata and document-font rich copy');
 el('matchDocumentFont').checked=false;el('matchDocumentFont').dispatchEvent(new w.Event('change'));await until(()=>storage.matchDocumentFont===false);
 assert.equal(el('copyRich').textContent,'Copy citation');
 el('copyRich').click();await until(()=>el('copyRich').classList.contains('is-copied'));assert.equal(el('copyRich').textContent,'Copied');assert.equal(clipboard.length,3);console.log('PASS successful manual copy updates button label');
 await until(()=>el('copyRich').textContent==='Copy citation');assert.ok(el('copyRich').classList.contains('copy-reset'));console.log('PASS confirmation resets automatically');
 el('copyRich').click();await until(()=>el('copyRich').classList.contains('is-copied'));el('title').dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(el('copyRich').textContent,'Copy citation');console.log('PASS editing clears stale confirmation');
 const originalWrite=w.navigator.clipboard.write;w.navigator.clipboard.write=async()=>{throw new Error('Denied');};w.document.execCommand=()=>false;
 el('copyRich').click();await until(()=>el('status').classList.contains('error'));assert.equal(el('copyRich').textContent,'Copy citation');console.log('PASS blocked clipboard never shows copied confirmation');
 w.document.execCommand=()=>{const ev=new w.Event('copy',{cancelable:true});Object.defineProperty(ev,'clipboardData',{value:{setData(){}}});w.document.dispatchEvent(ev);return true;};
 el('copyRich').click();await until(()=>el('copyRich').classList.contains('is-copied'));assert.equal(el('copyRich').textContent,'Copied');console.log('PASS fallback copy shows confirmation');
 w.navigator.clipboard.write=originalWrite;
 el('authors').value='Jose, Binny\nSmith, Alex\nChen, Jade';el('date').value='2025';el('authors').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(el('inTextPreview').textContent,'(Jose et al., 2025)');
 const referenceBefore=el('preview').textContent, countBefore=clipboard.length;
 el('copyInText').click();await until(()=>el('copyInText').classList.contains('is-copied'));
 assert.equal(el('copyInText').textContent,'Copied');assert.equal(clipboard.length,countBefore+1);
 const reader=new w.FileReader();const copied=await new Promise((resolve,reject)=>{reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsText(clipboard.at(-1).rich['text/plain']);});
 assert.equal(copied,'(Jose et al., 2025)');assert.match(await fileText(clipboard.at(-1).rich['text/html']),font);assert.equal(el('preview').textContent,referenceBefore);console.log('PASS separate in-text rich/plain copy and confirmation');
 el('matchDocumentFont').checked=true;el('matchDocumentFont').dispatchEvent(new w.Event('change'));await until(()=>storage.matchDocumentFont===true);
 el('copyInText').click();await until(()=>el('copyInText').classList.contains('is-copied'));
 assert.equal(await fileText(clipboard.at(-1).rich['text/html']),el('inTextPreview').innerHTML);
 console.log('PASS in-text copy retains formatting without forcing font');
 el('date').value='2024';el('date').dispatchEvent(new w.Event('input',{bubbles:true}));assert.equal(el('inTextPreview').textContent,'(Jose et al., 2024)');assert.equal(el('copyInText').textContent,'Copy in-text');console.log('PASS live in-text preview and stale confirmation reset');
 w.navigator.clipboard.write=async()=>{throw Error('Denied');};w.document.execCommand=()=>false;el('copyInText').click();await until(()=>el('status').classList.contains('error'));assert.equal(el('copyInText').textContent,'Copy in-text');console.log('PASS failed in-text copy does not show success');
 w.navigator.clipboard.write=originalWrite;
 const file=el('styleFile');let contents=script('styles/Leeds-Harvard-Accessed-YMD.csl').replace(/<title>[^<]+<\/title>/,'<title>TEST custom CSL</title>');
 Object.defineProperty(file,'files',{configurable:true,value:[{size:contents.length,text:async()=>contents}]});file.dispatchEvent(new w.Event('change'));await until(()=>el('styleName').textContent==='TEST custom CSL');assert.equal(storage.style,contents);console.log('PASS custom style upload and persistence (mock APIs)');
 Object.defineProperty(file,'files',{configurable:true,value:[{size:20,text:async()=>'<not-a-style/>'}]});file.dispatchEvent(new w.Event('change'));await until(()=>el('status').textContent.startsWith('Style rejected'));assert.equal(el('styleName').textContent,'TEST custom CSL');console.log('PASS invalid style rejected without losing working style');
 el('resetStyle').click();await until(()=>!storage.style && el('styleName').textContent.includes('University of Leeds'));assert.match(el('styleName').textContent,/University of Leeds/);console.log('PASS restore default style');
 allowCrossref=false;el('lookup').click();await until(()=>el('status').textContent.includes('permission declined'));assert.equal(crossref.length,0);console.log('PASS declined Crossref permission prevents network request');
 allowCrossref=true;el('lookup').click();await until(()=>crossref.length&&el('publisher').value==='Crossref Publisher');assert.equal(el('title').value,'Edited title');assert.equal(JSON.stringify(permissions[0].origins),JSON.stringify(['https://api.crossref.org/*']));console.log('PASS optional DOI lookup fills missing fields and preserves edits (mock API)');
 assert.equal(crossref[0].url,'https://api.crossref.org/works/10.1234%2Fexample');
 assert.equal(crossref[0].options.credentials,'omit');assert.equal(crossref[0].options.referrerPolicy,'no-referrer');assert.equal(crossref[0].options.redirect,'error');assert.equal(crossref[0].options.cache,'no-store');console.log('PASS DOI request omits credentials/referrer and blocks redirects');
 assert.equal(w.document.querySelector('footer a[href="privacy.html"]').textContent,'Privacy');assert.equal(w.document.querySelector('footer a[href="notices.html"]').textContent,'Licences');console.log('PASS privacy and licence links present');
 el('autoCopy').checked=false;el('autoCopy').dispatchEvent(new w.Event('change'));await until(()=>storage.autoCopy===false);console.log('PASS auto-copy setting persisted');
 // Malicious metadata cannot add a script, SVG, image, or active link to preview.
 el('title').value='<img src=x onerror=alert(1)>Unsafe <script>alert(1)</script>';el('title').dispatchEvent(new w.Event('input',{bubbles:true}));
 assert.equal(el('preview').querySelector('script,img,svg,iframe,a'),null);console.log('PASS preview strips active elements');
 d.window.close();
}
popupTest().then(()=>popupTest(true,false)).then(()=>popupTest(true,true)).then(()=>console.log('All DOM / popup tests passed')).catch(e=>{console.error(e);process.exitCode=1;});
