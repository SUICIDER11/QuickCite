# QuickCite — one-click citations for Opera GX
Version 1.0.4. No account, desktop software, or subscription is required.

## Install
1. Extract the ZIP to a permanent folder (for example Documents). **Do not load the ZIP itself.**
2. In Opera GX, navigate to `opera://extensions` (or choose Extensions → Extensions).
3. Enable Developer mode.
4. Click Load unpacked (some versions say Load Extension).
5. Choose the extracted **QuickCite** folder containing `manifest.json`.
6. Pin QuickCite from Opera's extensions menu if desired.
7. Visit a normal HTTPS webpage or an academic article and click QuickCite's toolbar icon. Click Copy citation or Copy in-text, then press Ctrl+V in Word, Google Docs, or another editor.

For Chrome/Edge, use chrome://extensions or edge://extensions instead. Keep the extracted folder in place. This is an unpacked extension, not a signed Opera Add-ons Store package.

## How to use
- **Auto-copy** is off by default on first use; saved preferences are respected. Clicking the icon reads the active page, records the local calendar date, formats the bibliography entry, and attempts to copy it automatically only if Auto-copy is enabled. The popup stays open for review. If a browser rejects the automatic clipboard write, use Copy citation.
- **Copy citation** shows an animated “Copied” confirmation for 1.8 seconds after a successful manual copy, then returns to its original label. It writes both HTML and plain text so applications supporting formatted paste can retain italic and bold text.
- **Match document font** (off by default) replaces the old Plain text button. With the option off, both copy buttons and Auto-copy include an explicit Times New Roman font in their rich HTML output. With the option on, QuickCite copies the original CSL-formatted HTML without forcing a font family, so compatible editors can use the destination document's font. Italics, bold, and other CSL formatting remain in both modes. Both also include a plain-text clipboard representation for applications that don't support formatted paste. Font size isn't forced by QuickCite; receiving applications may apply their own paste settings. The preference is saved locally and applies to both copy buttons and Auto-copy.
- **In-text citation** displays a separate citation from the selected CSL style, e.g. (Jose et al., 2025). Click **Copy in-text** to copy it in rich and plain formats; the button confirms successful copying. It updates with metadata and style changes. Auto-copy still copies the full reference. Numeric and note styles follow their own CSL citation layouts; document-wide numbering and disambiguation are not managed by this single-source popup.
- Expand **Edit source details** to correct title, author, publication date, DOI, URL, journal, volume, issue, pages and other fields. Edited results are previewed immediately; click Copy citation to copy the revision. Edits are temporary until copied, not retained as a citation library.
- Authors are one per line (Family, Given), or prefix with `org:` for a literal organisation name.
- **Look up** makes an optional request to Crossref using only the DOI after a permission prompt. It fills missing metadata (and upgrades a generic webpage type when appropriate); it does not overwrite an existing title or author. If publisher metadata is wrong, edit it directly. Crossref may not cover every DOI (such as some DataCite records).
- **Change → Upload an independent CSL file** imports a new local .csl style (max 1 MB). Upload checks well-formed CSL XML, citation and bibliography presence, and whether the bundled processor renders a test item. It is not full schema validation of every custom upload. Dependent styles are not supported; upload their independent parent instead.
- **Restore Leeds Harvard** returns to the preinstalled style. Auto-copy, Match document font and selected style persist locally.

## Default style
The exact previously supplied `Leeds-Harvard-Accessed-YMD.csl` is bundled unchanged. It is a custom University of Leeds Harvard variant:
> Example, A. 2025. Example paper. *Journal of Examples*. [Online]. **16**(2), pp.10–20. Available from: https://doi.org/10.1234/example. [Accessed 2026 December 26]

The extension takes the access date from the local computer's calendar when invoked, not from a server or publication metadata. It preserves missing publication dates as missing. If a custom style suppresses accessed dates, the source metadata still contains the date, but the style decides whether it appears. The built-in Leeds variant always displays it when present.

## Privacy and permissions
- activeTab and scripting: read the current page's metadata only when you open the toolbar popup.
- storage: remember your custom CSL style, Auto-copy and Match document font preferences.
- clipboardWrite: copy the result; never read your clipboard.
- Optional permission for api.crossref.org: DOI lookup only when you click Look up. The DOI is sent in an HTTPS request with credentials and referrer omitted; Crossref may log the request and IP address.
- No analytics, account, remote code, history collection, blanket website access, or reference library.
- All normal formatting uses the bundled citeproc-js processor and CSL locales. Metadata extraction uses on-page Highwire citation meta tags, JSON-LD, Dublin Core, Open Graph and a title/URL fallback.
- Browser-internal pages, extension stores, built-in PDF viewers, protected pages and pages without usable metadata may block extraction or lack bibliographic fields. In restricted contexts the popup asks you to review details manually rather than auto-copying. Some publishers provide incomplete or incorrect metadata; always inspect the preview. No paywall bypass.

## Validation
See TEST-RESULTS.txt. Runtime has no npm dependencies to install. Development-only tests:
```
node tests/core.test.cjs
node tests/popup-copy.test.cjs
cd tests
npm install
npm test
```
Node 24 was used. Tests use local fixture HTML and simulated extension APIs, no real Crossref request.
The 1.0.4 core and isolated controller tests passed (31 checks total). The jsdom test suite was updated but could not be rerun because the development dependency was not available in this environment. The actual Opera GX installation, toolbar invocation and operating-system clipboard were NOT live-tested.

### Live smoke test after installing
1. Open an ordinary news or educational website; click the pinned extension. Paste into a plain text editor. Confirm the URL and today's date are present.
2. Open a journal landing page with a DOI and Highwire/JSON-LD metadata. Click the extension, then paste into Word. Confirm DOI, journal title, volume/issue/pages, and final [Accessed YYYY Month D]. Check italics/bold and Times New Roman.
3. Expand the editor, change title, click Copy citation, paste again and verify the edit.
4. Upload another independent style, close/reopen, verify the style remains selected; restore Leeds. Toggle Auto-copy off and verify manual copying.
5. Set a different font (e.g. Arial) in Word or Google Docs and toggle Match document font on. Copy both a reference and an in-text citation, paste with normal formatted paste, and check that CSL emphasis remains without explicitly forcing Times New Roman. Close/reopen the popup and confirm the toggle is retained. Disable it, then repeat copy to verify Times New Roman. Test Auto-copy in both modes.
6. Open an internal browser page; confirm the UI reports blocked extraction and offers manual editing.
7. Optional: on a source with a DOI and missing metadata, click Look up, accept the Crossref permission, and verify missing details are filled.
If Opera shows an error, open opera://extensions → QuickCite → Errors and copy the message for troubleshooting.

## Sources and third-party software
- citeproc-js 2.5.0 (npm citeproc): https://www.npmjs.com/package/citeproc — original processor notice in vendor/CITEPROC-LICENSE.txt; the modified source is distributed under CPAL 1.0 with full licence in licenses/CPAL-1.0.txt and dated changes in vendor/CITEPROC-MODIFICATIONS.md. Two small packaging changes conditionally export CommonJS and expose CSL on globalThis for standalone browser use. Source is included unminified.
- CSL locales bundled from citeproc-locales 1.0.2: https://www.npmjs.com/package/citeproc-locales. Each locale preserves its original attribution and license metadata (CC BY-SA 3.0 for the supplied CSL locale files).
- Default style is based on https://github.com/citation-style-language/styles/blob/master/harvard-university-of-leeds.csl and retains the original contributor and CC BY-SA 3.0 license information.
- Opera developer mode installation: https://help.opera.com/en/extensions/testing/

## Public distribution
See STORE-SUBMISSION.md. The bundled privacy.html is ready for hosting, and THIRD-PARTY-NOTICES.md, notices.html, and licenses/ contain attribution and licensing information. The in-popup Privacy and Licences links open local copies. Public store submission additionally requires a publicly accessible privacy-policy URL and live browser verification. The complete unminified covered citeproc-js source is included in vendor/citeproc.js.
## GitHub Pages
Deploy the main branch's /docs folder through Settings → Pages. The published privacy policy is docs/privacy.html; the identical local policy is privacy.html. For manual installation, clone or download the repository, then select the repository directory containing manifest.json in the browser's Load unpacked dialog. For store submission use the release ZIP.

