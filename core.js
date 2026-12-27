/* Citation data normalization and real CSL rendering. */
(function(root){
  const trim = v => String(v ?? '').trim();
  const types = ['webpage','article-journal','article-newspaper','article-magazine','book','chapter','paper-conference','report','thesis','post-weblog','article','dataset'];
  const nowDate = (d = new Date()) => [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
  function dateParts(value) {
    const s = trim(value);
    // Preserve date precision. Never invent day or month.
    let m = s.match(/^(\d{4})(?:[-/.](\d{1,2})(?:[-/.](\d{1,2}))?)?(?:T[^\s]*|\s+\d{1,2}:\d{2}.*)?$/);
    if (m) {
      const p = m.slice(1).filter(Boolean).map(Number);
      if (p[0] < 1 || (p[1] && (p[1]<1||p[1]>12)) || (p[2] && (p[2]<1||p[2]>new Date(p[0],p[1],0).getDate())) || (m[2]&&p[1]===0) || (m[3]&&p[2]===0)) return null;
      return {'date-parts':[p]};
    }
    // Unambiguous month names only; handle common published-date text.
    const months = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
    const word = s.toLowerCase().match(/\b(jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\b/);
    const y=s.match(/\b\d{4}\b/);
    if (word && y) {
      const mo=months.indexOf(word[0].slice(0,3))+1;
      const day=s.replace(y[0],'').match(/\b\d{1,2}\b/);
      if (mo) return dateParts(y[0]+'-'+mo+(day?'-'+day[0]:''));
    }
    return null;
  }
  function authorNames(raw) {
    return trim(raw).split(/\n|;/).map(trim).filter(Boolean).map(s=>{
      if (/^org:\s*/i.test(s)) return {literal:s.replace(/^org:\s*/i,'')};
      if (s.includes(',')) { const [family,...given]=s.split(','); return {family:trim(family), ...(trim(given.join(','))?{given:trim(given.join(','))}:{})}; }
      const parts=s.split(/\s+/);
      if(parts.length===1) return {literal:s};
      const family=parts.pop(); return {family,given:parts.join(' ')};
    });
  }
  function normalizeDoi(v) {
    let s=trim(v); try{s=decodeURIComponent(s)}catch(_){}
    s=s.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i,'').replace(/^doi:\s*/i,'');
    return /^10\.\d{4,9}\/[^\s<>"?#]+$/i.test(s)?s:'';
  }
  function toItem(m) {
    const i={id:'current',type:types.includes(m.type)?m.type:'webpage',title:trim(m.title)||'Untitled'};
    const mapping={container:'container-title',publisher:'publisher',place:'publisher-place',volume:'volume',issue:'issue',page:'page',isbn:'ISBN',edition:'edition',genre:'genre'};
    for(const [key,csl] of Object.entries(mapping)) if(trim(m[key])) i[csl]=trim(m[key]);
    const names=authorNames(m.authors); if(names.length) i.author=names;
    const issued=dateParts(m.date); if(issued) i.issued=issued;
    const accessed=dateParts(m.accessed); if(accessed) i.accessed=accessed;
    const doi=normalizeDoi(m.doi); if(doi) i.DOI=doi;
    try{const u=new URL(m.url); if(/^https?:$/.test(u.protocol)) i.URL=u.href;}catch(_){}
    return i;
  }
  function render(CSL, style, locales, item) {
    const sys={retrieveLocale: lang=>locales[lang]||locales[lang?.split('-')[0]]||locales['en-US']||'',
      retrieveItem:()=>item};
    const eng=new CSL.Engine(sys,style); eng.updateItems([item.id]);
    eng.setOutputFormat('html');
    const b=eng.makeBibliography();
    if(!b || !b[1]?.length) throw new Error('This style cannot produce a bibliography entry.');
    const html=b[1].join('').trim();
    eng.setOutputFormat('text');
    const t=eng.makeBibliography();
    const text=t[1].join('').trim();
    // Use the selected CSL's citation layout, not hard-coded author/year rules.
    // Keep reference generation available if a custom style cannot render a citation.
    let inText=null;
    try {
      const citeEngine=new CSL.Engine(sys,style);
      citeEngine.updateItems([item.id]);
      const cluster=[{id:item.id}];
      citeEngine.setOutputFormat('html');
      const citationHtml=citeEngine.makeCitationCluster(cluster).trim();
      citeEngine.setOutputFormat('text');
      const citationText=citeEngine.makeCitationCluster(cluster).trim();
      if(citationHtml && citationText && !citationText.includes('[CSL STYLE ERROR:')) inText={html:citationHtml,text:citationText};
    } catch (_) {}
    return {html,text,inText};
  }
  function crossrefToMetadata(r) {
    const fields={};
    const add=(k,v)=>{if(v!==undefined&&v!==null&&trim(v)) fields[k]=trim(v);};
    const mapping={'journal-article':'article-journal','book':'book','book-chapter':'chapter','proceedings-article':'paper-conference','report':'report','dissertation':'thesis','posted-content':'article','dataset':'dataset'};
    add('type',mapping[r.type]);add('title',r.title?.[0]);add('container',r['container-title']?.[0]);add('publisher',r.publisher);add('volume',r.volume);add('issue',r.issue);add('page',r.page||r['article-number']);add('doi',r.DOI);add('isbn',r.ISBN?.[0]);
    const date=(r.published||r['published-print']||r['published-online']||r.issued)?.['date-parts']?.[0];
    if(date?.length) add('date',date.join('-'));
    if(r.author?.length) add('authors',r.author.map(n=>n.name?'org: '+n.name:[n.family,n.given].filter(Boolean).join(', ')).filter(Boolean).join('\n'));
    return fields;
  }
  const api={types,nowDate,dateParts,authorNames,normalizeDoi,toItem,render,crossrefToMetadata};
  if(typeof module!=='undefined') module.exports=api; else root.CiteCore=api;
})(globalThis);
