# QuickCite third-party notices

## citeproc-js 2.5.0
Copyright (c) 2009–2019 Frank Bennett. Derived from Frank Bennett's Original Code in npm citeproc 2.5.0; the modified covered source is distributed by QuickCite under CPAL 1.0. The upstream source notice offers CPAL 1.0 or AGPL v3 or later. The exact preferred-form modified source is provided here in `vendor/citeproc.js` with its source notice. See `vendor/CITEPROC-MODIFICATIONS.md` for dates and modifications and `vendor/CITEPROC-LICENSE.txt` for the original notice. Full terms: `licenses/CPAL-1.0.txt` and `licenses/AGPL-3.0.txt`.
Upstream: https://github.com/juris-m/citeproc-js and https://www.npmjs.com/package/citeproc/v/2.5.0

## Leeds Harvard citation style
The bundled custom style `styles/Leeds-Harvard-Accessed-YMD.csl` is adapted from the University of Leeds (Harvard) CSL style (Julian Onions, John Salter, David Kane, Patrick O'Brien and Tim Hopker-Blunt). The adaptation places the recorded access date at the end, in year–month–day order, including entries with a DOI. The original contributor records, source link, and CC BY-SA 3.0 notice remain in the XML. The adaptation is distributed under CC BY-SA 3.0, which also covers any further adaptations of that style subject to its terms.
Upstream: https://github.com/citation-style-language/styles/blob/master/harvard-university-of-leeds.csl
Licence: https://creativecommons.org/licenses/by-sa/3.0/; full text included at `licenses/CC-BY-SA-3.0.txt`. The custom style is not officially endorsed by the University of Leeds.

## CSL locales
53 locale files, from citeproc-locales 1.0.2, distributed under CC BY-SA 3.0 as specified in each XML file. All original translator credits and licence notices are retained; no locale XML was modified. Source: https://github.com/citation-style-language/locales and https://www.npmjs.com/package/citeproc-locales/v/1.0.2. Licence: `licenses/CC-BY-SA-3.0.txt`.

## Crossref
Optional metadata lookup uses Crossref's public REST API. Bibliographic facts such as title, identifier, author, journal, publication date and page details are mapped into the citation. QuickCite does not use or display abstracts from the API. https://www.crossref.org/documentation/retrieve-metadata/rest-api/ . Crossref is not a bundled code dependency and does not endorse QuickCite.

The third-party licences apply to the respective components, not automatically to independent QuickCite application source files. No rights to third-party trademarks or endorsement are implied.

QuickCite's original application code and original documentation are under MIT (LICENSE). That licence does not replace the governing licences of bundled or adapted third-party materials.
