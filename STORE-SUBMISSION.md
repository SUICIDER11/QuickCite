# QuickCite 1.0.4 — publishing checklist

## 1. Store package
Upload the separate QuickCite-Store.zip containing manifest.json directly at its ZIP root. The store package excludes development-only tests and TEST-RESULTS.txt but retains all runtime code, styles, full licence documents, unminified citeproc-js source, dated modifications and attribution records. For manual installation, extract QuickCite.zip and load its QuickCite folder. Do not upload the outer folder archive to the Chrome Developer Dashboard.

## 2. Publish the privacy policy
Host the supplied QuickCite-Privacy.html as a publicly readable HTTPS webpage (for example via GitHub Pages) with no login, and use that URL in the Chrome Web Store Privacy policy field. The identical text is already accessible from the extension's footer. Support and privacy contact: zhenxuanwang13@gmail.com. Do not substitute a local chrome-extension:// or file:// URL.
No public hosting or store submission has been performed.

## 3. Suggested Chrome Web Store listing
Name: QuickCite — One-click citations
Category: Productivity
Summary: Copy formatted webpage and journal citations with an editable CSL style and access date.
Description: QuickCite reads bibliographic metadata from the current tab when invoked, formats full references and in-text citations locally with a built-in custom Leeds Harvard style or your own independent CSL file, and copies rich HTML with a plain-text fallback. Copy in Times New Roman by default or enable Match document font to retain citation formatting without forcing a font family. Edit source details and optionally look up missing metadata by DOI using Crossref. Formatting requires no desktop application, account or subscription. The optional DOI lookup sends the DOI to Crossref, which may log the IP address and request. Auto-copy is optional and off by default on a fresh installation.

## 4. Privacy practices / permission justifications
Single purpose: generate, edit and copy bibliographic references for the current webpage or scholarly article in the user's selected CSL style.
- activeTab: temporary access only to the current tab when the user invokes the extension to read bibliographic metadata and URL.
- scripting: run the packaged metadata extraction function in the active tab to produce the requested citation.
- storage: store selected CSL style, Auto-copy and Match document font preferences locally across sessions.
- clipboardWrite: write the generated formatted citation and its plain-text fallback to the clipboard, manually or via the optional Auto-copy setting; no clipboard reading.
- https://api.crossref.org/* (optional host permission): after the user clicks Look up, request scholarly bibliographic data using an encoded DOI over HTTPS; preserve existing citation edits. Credentials and referrer are omitted; Crossref may log IP address and request content.

Data disclosure: describe website content and current-page URLs (web history category as applicable in the dashboard, despite not reading browsing history), names in bibliographic metadata, locally stored user-provided style/preferences, and DOI/IP information involved in optional Crossref requests. Review the dashboard's current category descriptions, including whether author names or IP-related processing fall under its personally identifiable information category. Do not claim that all information stays on-device. QuickCite does not intentionally collect authentication information, payments, location, health information, personal communications, history logs or behavioural tracking data. No analytics, targeted advertising, data sale, or unrelated external transfer. The optional lookup is disclosed adjacent to the button and in the policy.
Remote code: the processor and extraction code are packaged locally; Crossref supplies JSON metadata, not executable code.
Check each declaration against the actual current code and publisher's own practices before certifying.

## 5. Licence compliance
Keep all files in licenses/, vendor/CITEPROC-LICENSE.txt, vendor/CITEPROC-MODIFICATIONS.md, vendor/citeproc.js, and THIRD-PARTY-NOTICES.md. Modified citeproc-js covered source is included under CPAL 1.0; original upstream attribution and dual-licence notice preserved. The bundled CSL style and locale files are CC BY-SA 3.0. Their author/translator notices and source identifiers are retained. This is not a licence grant for independent application files. For public distribution, make the source package available to recipients separately (e.g. a public release alongside the store listing), retain source availability for the applicable CPAL period, and do not impose additional restrictions on the separately licensed components. Verify any store terms and rights yourself.

## 6. Before submission
- Live-test the unpacked build in Opera GX and Chrome, including rich clipboard in both font modes, privacy/licence links, opt-in Crossref lookup, Auto-copy, local style import and default reset.
- Inspect Network activity in the popup: no external requests during normal formatting; a request to api.crossref.org only when lookup is requested.
- Capture actual screenshots (1280 × 800 or 640 × 400) and supply the existing 128 × 128 store icon in icons/128.png.
- Verify no unexpected CSP errors. Complete the store's privacy practices declarations accurately.
- Publish the privacy page; add its HTTPS URL and support contact, then upload the store ZIP and submit for review. Approval is not guaranteed.
- If publishing updates, increment manifest.json version each time.
- Chrome: https://chrome.google.com/webstore/devconsole/
- Opera: https://addons.opera.com/developer/

Official references:
https://developer.chrome.com/docs/webstore/prepare/
https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
https://developer.chrome.com/docs/webstore/program-policies/user-data-faq
https://opensource.org/license/cpal-1-0
https://creativecommons.org/licenses/by-sa/3.0/
https://community.crossref.org/t/rest-api-pools-which-to-use-and-when/15317
