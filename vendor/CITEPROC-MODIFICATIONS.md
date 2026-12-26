# citeproc-js modification and source record

**Original Code:** citeproc-js 2.5.0, npm package `citeproc`, file `citeproc_commonjs.js`.
**Initial Developer:** Frank Bennett, copyright (c) 2009–2019.
**Origin:** https://www.npmjs.com/package/citeproc/v/2.5.0 and https://github.com/juris-m/citeproc-js
**Contributor:** QuickCite project (contact: zhenxuanwang13@gmail.com).

This modified copy is derived from Original Code provided by Frank Bennett. QuickCite distributes its changes to the covered code under the Common Public Attribution License, version 1.0 (CPAL-1.0). The original upstream source notice also offers the GNU Affero General Public License v3 or later; this upstream notice is preserved. No licence is asserted here for separate QuickCite application files.

## Change history

- 2026-12-26, original QuickCite bundling: renamed `citeproc_commonjs.js` to `citeproc.js`; conditionally invoked `module.exports` only when CommonJS is available; added `globalThis.CSL = CSL` for local browser use. Verified by direct comparison with npm citeproc 2.5.0.
- 2026-12-26, QuickCite 1.0.2: prepended a CPAL Exhibit A source notice and included the full licence text, this dated change record and attribution information. No change to the citation engine's logic.

The complete preferred-form, unminified modified source is `vendor/citeproc.js` in this same distribution. It is not a compiled/minified binary. Read `licenses/CPAL-1.0.txt` for the governing terms. The original upstream notice remains in `vendor/CITEPROC-LICENSE.txt`. The distribution includes the full CC and AGPL texts as well to preserve access to the stated upstream licence terms. No attribution beyond the upstream notice is claimed to be prescribed by the upstream copyright holder; QuickCite voluntarily provides visible attribution in its Licences page.

For an independently hosted release, keep this complete covered source and its licence and modification record accessible to every recipient for the applicable CPAL source-availability period.
