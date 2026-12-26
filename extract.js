/* Self-contained function, injected ONLY when the toolbar button is clicked. */
function extractPage() {
  const clean = v => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  const map = new Map();
  for (const m of document.querySelectorAll('meta[content]')) {
    const k = clean(m.getAttribute('name') || m.getAttribute('property') || m.getAttribute('itemprop')).toLowerCase();
    const v = clean(m.getAttribute('content'));
    if (k && v) map.set(k, [...(map.get(k) || []), v]);
  }
  const vals = (...keys) => { for (const k of keys) if (map.has(k.toLowerCase())) return map.get(k.toLowerCase()); return []; };
  const one = (...keys) => vals(...keys)[0] || '';
  const nodes = [];
  const visit = (x, depth = 0) => {
    if (!x || typeof x !== 'object' || depth > 6) return;
    if (Array.isArray(x)) { x.forEach(y => visit(y, depth + 1)); return; }
    nodes.push(x);
    if (x['@graph']) visit(x['@graph'], depth + 1);
    if (x.mainEntity && typeof x.mainEntity === 'object') visit(x.mainEntity, depth + 1);
  };
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { visit(JSON.parse(s.textContent)); } catch (_) {}
  }
  const types = n => [].concat(n?.['@type'] || []).map(x => String(x).split('/').pop());
  const score = n => types(n).some(t => ['ScholarlyArticle','MedicalScholarlyArticle'].includes(t)) ? 10 :
    types(n).some(t => ['NewsArticle','Report','Article','BlogPosting','TechArticle','Book','Thesis'].includes(t)) ? 8 :
    types(n).includes('WebPage') ? 3 : 0;
  const ld = nodes.filter(n => score(n) > 0).sort((a,b) => score(b)-score(a))[0] || {};
  const byId = ref => typeof ref === 'object' && ref?.['@id'] ? (nodes.find(n => n['@id'] === ref['@id'] && n !== ref && (n.name || n.givenName)) || ref) : ref;
  const label = x => typeof x === 'string' ? clean(x) : clean(byId(x)?.name || x?.headline);
  const identifier = x => typeof x === 'string' ? x : (x?.value || x?.['@id'] || '');
  const doiOf = x => {
    let val = clean(String(x || '')); try { val = decodeURIComponent(val); } catch (_) {}
    const m = val.match(/10\.\d{4,9}\/[^\s<>"?#]+/i);
    return m ? m[0].replace(/[.,;:]+$/, '') : '';
  };
  const link = document.querySelector('link[rel="canonical"]')?.href || one('og:url') || location.href;
  const url = (() => { try { const u = new URL(link,location.href); return /^https?:$/.test(u.protocol) ? u.href : location.href; } catch (_) { return location.href; } })();
  const rawIds = [].concat(ld.identifier || [], ld.sameAs || [], ld['@id'] || []).map(identifier);
  const doi = [one('citation_doi','dc.identifier.doi','prism.doi'), ...rawIds, ...vals('dc.identifier','dcterms.identifier'), url, location.href].map(doiOf).find(Boolean) || '';
  // Prefer structured author names, then repeated citation/DC author metadata.
  const name = x => {
    x = byId(x);
    if (typeof x === 'string') return clean(x);
    if (!x) return '';
    if (types(x).includes('Organization')) return 'org: ' + label(x);
    if (clean(x.familyName)) return clean(x.familyName) + (clean(x.givenName) ? ', ' + clean(x.givenName) : '');
    return label(x);
  };
  const highwire = vals('citation_author');
  const structured = [].concat(ld.author || []).map(name).filter(Boolean);
  let authors = highwire.length ? highwire : structured.length ? structured : vals('dc.creator','dcterms.creator','author','article:author').filter(v => !/^https?:\/\//i.test(v));
  authors = [...new Set(authors)];
  const parts = []; let part = ld.isPartOf;
  for (let i=0; part && i<5; i++) { part=byId(part); parts.push(part); part=part.isPartOf; }
  const periodical=parts.find(n=>types(n).some(t=>['Periodical','Journal'].includes(t)));
  const journal = one('citation_journal_title','prism.publicationname') || label(periodical);
  const publisher = one('citation_publisher','dc.publisher','dcterms.publisher') || label(ld.publisher);
  const site = one('og:site_name') || label(ld.isPartOf) || publisher;
  const ts = types(ld);
  let type = 'webpage';
  if (journal || one('citation_issn') || ts.some(t=>/ScholarlyArticle/.test(t))) type = 'article-journal';
  else if (ts.includes('NewsArticle')) type = 'article-newspaper';
  else if (ts.includes('Book') || one('citation_isbn')) type = 'book';
  else if (ts.includes('Report')) type = 'report';
  else if (ts.includes('Thesis') || one('citation_dissertation_institution')) type = 'thesis';
  else if (one('citation_conference_title')) type = 'paper-conference';
  const title = one('citation_title') || clean(ld.headline || ld.name) || one('dc.title','dcterms.title','og:title','twitter:title') || clean(document.title) || url;
  const issued = one('citation_publication_date','citation_date','prism.publicationdate','dc.date.issued','dcterms.issued','article:published_time','dc.date','dcterms.date','datePublished') || clean(ld.datePublished || ld.dateCreated);
  const first = one('citation_firstpage') || clean(ld.pageStart);
  const last = one('citation_lastpage') || clean(ld.pageEnd);
  const page = first ? (last && last !== first ? first + '-' + last : first) : one('citation_pages','prism.pageRange','citation_article_number') || clean(ld.pagination);
  const container = type === 'article-journal' ? journal || site : type === 'paper-conference' ? one('citation_conference_title') : type === 'webpage' || type === 'article-newspaper' ? site : '';
  return {type,title,authors:authors.join('\n'),container, publisher, place:one('citation_publisher_place'), date:issued,
    volume:one('citation_volume','prism.volume') || clean(String(ld.volumeNumber || ld.isPartOf?.volumeNumber || ld.isPartOf?.isPartOf?.volumeNumber || '')),
    issue:one('citation_issue','prism.number') || clean(String(ld.issueNumber || ld.isPartOf?.issueNumber || '')),
    page, doi,url, isbn:one('citation_isbn')||clean(ld.isbn), edition:one('citation_edition')||clean(ld.bookEdition), genre:one('citation_dissertation_institution') ? 'Thesis' : ''};
}
if (typeof module !== 'undefined') module.exports = extractPage;
