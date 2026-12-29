'use strict';
const $ = id => document.getElementById(id);
const fields=['type','title','authors','container','date','accessed','volume','issue','page','doi','url','publisher','place','isbn','edition','genre'];
const DEFAULT_STYLE='styles/Leeds-Harvard-Accessed-YMD.csl';
let defaultStyle, style, locales={}, original={}, result=null, busy=false, initialised=false, restricted=false;
const copyFeedbackTimers={};
function setCopyFeedback(copied,id='copyRich') {
  clearTimeout(copyFeedbackTimers[id]);
  const button=$(id), label=button.querySelector('.copy-label');
  const wasCopied=button.classList.contains('is-copied');
  if(copied){
    label.textContent='Copied';
    button.classList.remove('copy-reset');
    button.classList.add('is-copied');
    copyFeedbackTimers[id]=setTimeout(()=>setCopyFeedback(false,id),1800);
  }else if(wasCopied){
    label.textContent=id==='copyInText'?'Copy in-text':'Copy citation';
    button.classList.remove('is-copied');
    button.classList.add('copy-reset');
  }
}
const status=(msg,kind='')=>{ $('status').textContent=msg; $('status').className='status '+kind; };
function formData(){return Object.fromEntries(fields.map(k=>[k,$(k).value]));}
function setForm(m){for(const k of fields) $(k).value=m[k]||'';if(!$( 'type').value)$('type').value='webpage';}
function styleInfo(xml) {
  const doc=new DOMParser().parseFromString(xml,'application/xml');
  if(doc.querySelector('parsererror') || doc.documentElement.localName!=='style' || doc.documentElement.namespaceURI!=='http://purl.org/net/xbiblio/csl') throw new Error('Not a valid CSL XML style.');
  const ns='http://purl.org/net/xbiblio/csl';
  if(!doc.getElementsByTagNameNS(ns,'bibliography').length) throw new Error('Choose an independent CSL style with a bibliography (not a dependent style).');
  if(!doc.getElementsByTagNameNS(ns,'citation').length) throw new Error('The CSL style is missing its citation section.');
  return doc.getElementsByTagNameNS(ns,'title')[0]?.textContent?.trim()||'Custom CSL';
}
function safeHtml(html) {
  // A template is inert: parsed markup cannot execute scripts or load embedded resources.
  const source = document.createElement('template');
  source.innerHTML = html;
  const allowed=new Set(['DIV','SPAN','I','EM','B','STRONG','SUP','SUB','BR','P','SMALL','U']);
  const styles=['font-style','font-weight','font-variant','text-decoration','vertical-align','font-size'];
  function copy(node) {
    if(node.nodeType===Node.TEXT_NODE) return document.createTextNode(node.nodeValue);
    if(node.nodeType!==Node.ELEMENT_NODE) return document.createDocumentFragment();
    const tag=node.tagName;
    if(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','SVG','MATH','IMG'].includes(tag)) return document.createDocumentFragment();
    const target=allowed.has(tag)?document.createElement(tag.toLowerCase()):document.createDocumentFragment();
    if(allowed.has(tag)){for(const name of styles){const v=node.style.getPropertyValue(name);if(v&&!/url\(|expression\(/i.test(v))target.style.setProperty(name,v);}
      if(tag==='DIV'&&node.classList.contains('csl-entry'))target.className='csl-entry';
    }
    for(const child of node.childNodes)target.appendChild(copy(child));return target;
  }
  const wrapper=document.createElement('div');
  for(const n of source.content.childNodes)wrapper.appendChild(copy(n));return wrapper.innerHTML;
}
function refresh(){
  setCopyFeedback(false);setCopyFeedback(false,'copyInText');
  if(!style)return false;
  try {
    const m=formData(); result=CiteCore.render(CSL,style,locales,CiteCore.toItem(m));
    result.html=safeHtml(result.html);
    $('preview').innerHTML=result.html;
    $('copyRich').disabled=false;
    if(result.inText){
      result.inText.html=safeHtml(result.inText.html);
      $('inTextPreview').innerHTML=result.inText.html;
      $('copyInText').disabled=false;
    }else{
      $('inTextPreview').textContent='Unavailable in this CSL style.';
      $('copyInText').disabled=true;
    }
    let warnings=[];
    if(restricted)warnings.push('Browser prevented page extraction. Enter missing source details manually.');
    if(!m.authors.trim())warnings.push('No author detected.');
    if(!CiteCore.dateParts(m.date))warnings.push('Publication date missing or unrecognised.');
    if(m.doi&&!CiteCore.normalizeDoi(m.doi))warnings.push('DOI format is invalid.');
    if(m.type==='article-journal'&&!m.container)warnings.push('Journal title missing.');
    if(!m.accessed)warnings.push('No access date entered.');
    $('warning').hidden=!warnings.length; $('warning').textContent=warnings.join(' ')+' Review source details if needed.';
    return true;
  }catch(e){result=null;$('preview').textContent='Unable to format citation.';$('copyRich').disabled=$('copyInText').disabled=true;$('inTextPreview').textContent='Unable to format citation.';status(e.message||'CSL formatting failed.','error');return false;}
}
// Copy both HTML and plain-text representations. Only the trusted font
// wrapper is added after sanitisation; CSL emphasis and other styling stay intact.
function clipboardHtml(html,inText,matchDocumentFont){
  if(matchDocumentFont)return html;
  const tag=inText?'span':'div';
  return '<'+tag+' style="font-family: \'Times New Roman\', serif;">'+html+'</'+tag+'>';
}
async function copyCitation(manualFeedback=false,inText=false){
  if(!result||busy|| (inText&&!result.inText))return;
  const copiedResult=result, value=inText?{...result.inText}:{html:result.html,text:result.text};
  value.html=clipboardHtml(value.html,inText,$('matchDocumentFont').checked);
  const buttonId=inText?'copyInText':'copyRich';busy=true;
  const success=()=>{
    status(inText?'Copied: In-text citation':'Copied: Citation','success');
    if(manualFeedback&&result===copiedResult)setCopyFeedback(true,buttonId);
  };
  try{
    if(navigator.clipboard?.write && typeof ClipboardItem!=='undefined'){
      await navigator.clipboard.write([new ClipboardItem({'text/html':new Blob([value.html],{type:'text/html'}),'text/plain':new Blob([value.text],{type:'text/plain'})})]);
    } else {throw new Error('Clipboard API unavailable');}
    success();
  }catch(e){
    // Fallback for Chromium versions where the Clipboard API rejects popup writes.
    try {
      let sent=false;
      const handler=ev=>{ev.preventDefault();ev.clipboardData.setData('text/plain',value.text);ev.clipboardData.setData('text/html',value.html);sent=true;};
      document.addEventListener('copy',handler);
      try{if(!document.execCommand('copy')||!sent)throw new Error('Clipboard write blocked');}
      finally{document.removeEventListener('copy',handler);}
      success();
    }catch(_){if(manualFeedback)setCopyFeedback(false,buttonId);status(inText?'In-text copy blocked. Click Copy in-text to retry.':'Clipboard copy blocked. Click Copy citation to retry.','error');}
  }finally{busy=false;}
}
async function loadLocales(){
  const keys=await fetch(chrome.runtime.getURL('locales/index.json')).then(r=>r.json());
  await Promise.all(keys.map(async k=>{const v=await fetch(chrome.runtime.getURL('locales/locales-'+k+'.xml')).then(r=>r.text());locales[k]=v;const short=k.split('-')[0];if(!locales[short])locales[short]=v;}));
  locales.en=locales['en-GB']||locales['en-US'];
}
async function init(){
  try {
    const clickedDate=CiteCore.nowDate();
    const [prefs,base,,tabs] = await Promise.all([chrome.storage.local.get(['style','autoCopy','matchDocumentFont']),fetch(chrome.runtime.getURL(DEFAULT_STYLE)).then(r=>r.text()),loadLocales(),chrome.tabs.query({active:true,currentWindow:true})]);
    defaultStyle=base;style=prefs.style||base;
    try{$('styleName').textContent=styleInfo(style);}catch(_){style=base;$('styleName').textContent=styleInfo(base);await chrome.storage.local.remove('style');}
    $('autoCopy').checked = prefs.autoCopy === true;
    $('matchDocumentFont').checked = prefs.matchDocumentFont === true;
    const tab=tabs[0];let metadata={};
    if(tab?.id!=null){
      try{const out=await chrome.scripting.executeScript({target:{tabId:tab.id},func:extractPage});metadata=out[0]?.result||{};}
      catch(_){restricted=true;metadata={title:tab.title||'',url:tab.url||'',type:'webpage'};}
      if(!/^https?:/i.test(metadata.url||''))restricted=true;
    }
    original={...metadata,accessed:clickedDate};setForm(original);
    initialised=true;
    const ok=refresh();
    if(ok){if(restricted){$('metadata').open=true;status('Page extraction blocked. Review details before copying.','error');}else if($('autoCopy').checked)await copyCitation();else status('Citation ready');}
  }catch(e){status('Could not initialise: '+(e.message||String(e)),'error');}
}
$('styleToggle').addEventListener('click',()=>{const p=$('stylePanel');p.hidden=!p.hidden;$('styleToggle').setAttribute('aria-expanded',String(!p.hidden));});
$('autoCopy').addEventListener('change',()=>chrome.storage.local.set({autoCopy:$('autoCopy').checked}));
$('matchDocumentFont').addEventListener('change',()=>{
  chrome.storage.local.set({matchDocumentFont:$('matchDocumentFont').checked});
  setCopyFeedback(false);setCopyFeedback(false,'copyInText');
});
$('editor').addEventListener('input',()=>{if(initialised&&refresh())status('Edited citation ready; click Copy citation.');});
$('copyRich').addEventListener('click',()=>copyCitation(true));
$('copyInText').addEventListener('click',()=>copyCitation(true,true));
$('restorePage').addEventListener('click',()=>{setForm(original);if(refresh())status('Original page details restored.');});
$('styleFile').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  try{
    if(f.size>1024*1024)throw new Error('Select a CSL file under 1 MB.');
    const s=await f.text();const title=styleInfo(s);
    CiteCore.render(CSL,s,locales,CiteCore.toItem({type:'article-journal',title:'Style test',authors:'Smith, Alex',date:'2024',accessed:CiteCore.nowDate(),doi:'10.1234/test',container:'Test journal'}));
    await chrome.storage.local.set({style:s});style=s;$('styleName').textContent=title;
    if(refresh())status('Custom style installed and ready.','success');
  }catch(e){status('Style rejected: '+(e.message||String(e)),'error');}
  finally{$('styleFile').value='';}
});
$('resetStyle').addEventListener('click',async()=>{if(!defaultStyle)return;await chrome.storage.local.remove('style');style=defaultStyle;$('styleName').textContent=styleInfo(style);if(refresh())status('Leeds Harvard restored.','success');});
$('lookup').addEventListener('click',async()=>{
  const doi=CiteCore.normalizeDoi($('doi').value);
  if(!doi){status('Enter a valid DOI first.','error');return;}
  try {
    const allowed=await chrome.permissions.request({origins:['https://api.crossref.org/*']});
    if(!allowed){status('Crossref permission declined; metadata stays local.');return;}
    $('lookup').disabled=true;status('Looking up DOI…');
    const res=await fetch('https://api.crossref.org/works/'+encodeURIComponent(doi),{signal:AbortSignal.timeout(10000),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store'});
    if(!res.ok)throw new Error('DOI not found or Crossref unavailable ('+res.status+').');
    const found=CiteCore.crossrefToMetadata((await res.json()).message);
    const current=formData();let count=0;
    for(const [k,v] of Object.entries(found))if(!current[k] || (k==='type'&&current[k]==='webpage') || (k==='title'&& current[k]===current.url)){current[k]=v;count++;}
    setForm(current);if(refresh())status(count?'Filled '+count+' missing DOI metadata fields.':'DOI found; existing metadata preserved.','success');
  }catch(e){status('DOI lookup failed: '+(e.message||String(e)),'error');}finally{$('lookup').disabled=false;}
});
init();
