const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');
const CSL=require('../vendor/citeproc.js'), Core=require('../core.js');
const base=path.join(__dirname,'..');const style=fs.readFileSync(path.join(base,'styles/Leeds-Harvard-Accessed-YMD.csl'),'utf8');
const locales=Object.fromEntries(fs.readdirSync(path.join(base,'locales')).filter(s=>s.endsWith('.xml')).map(s=>[s.slice(8,-4),fs.readFileSync(path.join(base,'locales',s),'utf8')]));
const common={title:'An example',authors:'Example, Alex',date:'2025',accessed:'2026-12-26'};
const render=m=>Core.render(CSL,style,locales,Core.toItem({...common,...m}));
let n=0;
function test(name,fn){fn();console.log('PASS '+name);n++;}
test('journal DOI precedes final YMD access date and formatting retained',()=>{
 const r=render({type:'article-journal',container:'Journal of Examples',volume:'16',issue:'2',page:'10-20',doi:'https://doi.org/10.1234/example',url:'https://example.org'});
 assert.match(r.html,/<i>Journal of Examples<\/i>/);assert.match(r.html,/<b>16<\/b>/);
 assert.match(r.text,/https:\/\/doi\.org\/10\.1234\/example\. \[Accessed 2026 December 26\]$/);assert.equal((r.text.match(/Accessed/g)||[]).length,1);
});
test('webpage URL and access date',()=>assert.match(render({type:'webpage',url:'https://example.org/page'}).text,/https:\/\/example\.org\/page\. \[Accessed 2026 December 26\]$/));
test('no DOI or URL but access date retained',()=>assert.match(render({type:'book'}).text,/\[Accessed 2026 December 26\]$/));
test('missing access date is not fabricated',()=>assert.doesNotMatch(render({type:'article-journal',doi:'10.1234/example',accessed:''}).text,/Accessed/));
test('missing issued date, not made up',()=>assert.equal(Core.toItem({date:'',accessed:'2026-12-26'}).issued,undefined));
test('date precision and validity',()=>{assert.deepEqual(Core.dateParts('2020-02'),{'date-parts':[[2020,2]]});assert.equal(Core.dateParts('2025-02-30'),null);assert.deepEqual(Core.dateParts('15 November 2025'),{'date-parts':[[2025,11,15]]});assert.equal(Core.nowDate(new Date(2026,11,26,0,2)),'2026-12-26')});
test('names and organisations',()=>assert.deepEqual(Core.authorNames('Wang, Zhen Xuan\norg: University of Leeds\nAlex Smith'),[{family:'Wang',given:'Zhen Xuan'},{literal:'University of Leeds'},{family:'Smith',given:'Alex'}]));
test('DOI normalization and invalid input',()=>{assert.equal(Core.normalizeDoi('https://doi.org/10.1234/ab%2Fcd'),'10.1234/ab/cd');assert.equal(Core.normalizeDoi('https://example.org'),'');});
test('crossref mapping',()=>{const x=Core.crossrefToMetadata({type:'journal-article',title:['Paper'],DOI:'10.1234/abc',author:[{family:'Smith',given:'Alex'}],published:{'date-parts':[[2024,7]]}});assert.equal(x.type,'article-journal');assert.equal(x.authors,'Smith, Alex');assert.equal(x.date,'2024-7')});
test('alternative independent style honored',()=>{const changed=style.replace('<date-part name="year"/>\n              <date-part name="month" form="long"/>\n              <date-part name="day"/>','<date-part name="day"/>\n              <date-part name="month" form="long"/>\n              <date-part name="year"/>');const r=Core.render(CSL,changed,locales,Core.toItem({...common,type:'webpage',url:'https://example.org'}));assert.match(r.text,/Accessed 26 December 2026/)});
test('three authors use et al. in the in-text citation, not the full reference',()=>{
 const r=render({authors:'Jose, Binny\nSmith, Alex\nChen, Jade',type:'article-journal',doi:'10.1234/example'});
 assert.deepEqual(r.inText,{html:'(Jose et al., 2025)',text:'(Jose et al., 2025)'});
 assert.match(r.text,/Jose, B., Smith, A. and Chen, J./);
 assert.match(r.text,/\[Accessed 2026 December 26\]$/);
});
test('one and two authors',()=>{
 assert.equal(render({authors:'Jose, Binny'}).inText.text,'(Jose, 2025)');
 assert.equal(render({authors:'Jose, Binny\nSmith, Alex'}).inText.text,'(Jose and Smith, 2025)');
});
test('corporate and missing author',()=>{
 assert.equal(render({authors:'org: University of Leeds'}).inText.text,'(University of Leeds, 2025)');
 assert.equal(render({authors:''}).inText.text,'(Anon, 2025)');
});
test('in-text citation uses publication date rather than access date',()=>{
 const r=render({date:'2024',accessed:'2026-12-26'});
 assert.equal(r.inText.text,'(Example, 2024)');
 assert.doesNotMatch(render({date:''}).inText.text,/2026/);
});
test('uploaded custom CSL citation layout determines the output',()=>{
 const custom=style.replace('<layout prefix="(" suffix=")" delimiter="; ">','<layout prefix="[" suffix="]" delimiter="; ">');
 const r=Core.render(CSL,custom,locales,Core.toItem(common));
 assert.equal(r.inText.text,'[Example, 2025]');
 assert.equal(r.text,render({}).text);
});
console.log(n+' tests passed');
