---
title: "Privacy Notice"
description: "How FapiaoBox handles invoices, mailboxes and local data on this website and in the Windows app."
updatedAt: "2026-12-11"
---
**Version:** 1.1 (English reference translation)  
**Effective date:** 11 December 2026  
**Applies to:** the FapiaoBox website and the FapiaoBox Windows desktop app  
**Operator:** FapiaoBox@Dengmeng  
**Privacy contact:** dorothywild368@gmail.com

> This English text is provided for reference. The Chinese Privacy Notice (《隐私说明》) is the authoritative version; if the two differ, the Chinese version prevails.

## Summary

FapiaoBox is a local-first invoice tool. Invoice files, parsed fields, reimbursement claims, mailbox settings, logs and backups are kept on your own computer by default. The developer does not collect, receive or sell them, and the app does not include advertising, analytics or cloud OCR.

The app connects to the internet only when you use a feature that needs it, and those connections go directly from your computer to the service concerned, without a developer relay:

1. **Mailbox collection** — connects to the mailbox server you configure and retrieves invoice attachments.
2. **QR code or link pickup** — visits the invoice delivery platform behind a QR code or link and downloads the original file.
3. **External links and printing** — hands a link to your default browser or a file to the system print service.
4. **Update checks** — reads public release metadata from GitCode or GitHub; an installer is downloaded only when you choose to update.
5. **Trip weather (optional)** — sends the selected city's coordinates to 7timer.info; no invoice, project or account data is sent.

The startup password or gesture protects access to the app, not the invoice files on disk. Data security ultimately depends on your Windows account permissions and disk encryption.

## This website

The website is a product introduction and download page. It has no account system and does not collect invoices.

- **Online invoice merge** runs in the browser. Files are not uploaded to this site or a third party; closing the page releases them from memory, and the merged result exists only on your computer.
- The merge page records an anonymous count of successful merges for the counter shown on the page. It does not record files, invoice content or accounts. IP and browser identifiers participate only as a daily hash for hourly anti-abuse checks; the raw address is not retained.
- **XML invoice reader** parses and exports in the browser. The XML is not uploaded; layout, PDF and spreadsheet generation happen locally. Rendering a PDF downloads a Chinese font from Cloudflare R2; that request contains no invoice content.
- **Google AdSense** may set advertising cookies; see “Ads and cookies” below.
- The hosting provider may log IP address, User-Agent and request time for security and abuse prevention, subject to its own retention policy.
- **Downloads** are served by Cloudflare R2. GitCode and GitHub are mirrors; visiting them is subject to their privacy policies.
- **Language preference.** If you switch language, the site stores `fapiao-locale` in a cookie for up to one year so the choice is remembered. On a first visit to the root path `/`, the site may use Cloudflare's country code to recommend Chinese or English; the redirect applies only to `/`, skips search-engine crawlers, and can be overridden by the cookie or a `?lang=` parameter. The cookie is functional and is not used for tracking.
- **Contact:** [dorothywild368@gmail.com](mailto:dorothywild368@gmail.com).

## Ads and cookies

The website uses Google AdSense. Google and its partners may use cookies, device identifiers, IP address, User-Agent, page visits and ad-interaction data to serve and measure ads and to prevent invalid traffic. The site does not provide Google with invoices, mailbox contents or reimbursement data. Ad scripts run only on site pages and do not read invoice files on your computer.

You can manage personalized advertising through [Google Ad Settings](https://adssettings.google.com) or block and clear cookies in your browser. In the EEA, the UK, Switzerland and other regions, Google's consent requirements apply; if you do not consent to personalized ads, non-personalized ads may be shown. See Google's privacy policy at [policies.google.com/privacy](https://policies.google.com/privacy).

Besides the advertising cookies and the language cookie described above, the site does not set its own tracking cookies.

## The Windows app

### Data the app handles

The app processes the invoice files you import, the fields parsed from them, the claims you create, the invoice titles and crop templates you save, the mailbox accounts you add, and the logs, notifications and backups it produces.

Invoice files and the database live in the data directory under the install folder by default. Mailbox authorisation codes are encrypted with AES-256-GCM. The encryption key is stored in the same data directory (`system/app-secret`), so anyone who can read the whole directory may also obtain the key; protect the directory accordingly.

### What the app does not do

The current version does not require an account, does not upload invoices to a developer server, does not use cloud OCR or cloud parsing, and does not include advertising, analytics, crash-reporting or social-sharing SDKs. It does not collect contacts, messages, precise location, clipboard content or biometric data.

### Retention

- Invoices, claims, titles and templates remain until you delete them or the data directory.
- Deleted invoices go to the invoice recycle bin for 30 days by default (configurable from 1 to 365 days). Claims are deleted permanently and do not enter the recycle bin.
- Upload staging files are cleaned up after 24 hours.
- Backups keep the most recent N copies (7 by default) and include the invoice files and database, including the mailbox encryption key.
- Logs remain until you clean the log directory; the backend log rotates at 5 MB.

### Uninstall and deletion

Data, backups and settings live inside the install folder. The uninstaller may remove that folder. Before uninstalling, exit the app and copy at least `data/`, `bak/` and `config/`. To delete everything, remove the install folder after backing up anything you need. Deletion cannot be undone from inside the app.

### Security limits you should know

- Invoice files, the database, logs and backups are **not encrypted at rest**. Anyone who can read those files can read the invoice information in them.
- The startup password or gesture protects the app entry; it is **not disk encryption** and does not stop someone from opening the data folder directly.
- Mailbox credentials are encrypted, but the key sits in the same directory. Do not place the data directory on a public share.
- Backups are unencrypted copies. Keep them in a controlled location and assess any cloud-sync provider you use.
- On a shared computer, use separate Windows accounts and disk encryption such as BitLocker. The startup password is not a substitute for account isolation.

## Third-party services

When you use mailbox collection, QR or link pickup, external links or printing, you interact with a third party directly. That party's terms and privacy policy apply. The app does not control the availability, risk controls or data handling of mailbox providers, invoice platforms, browsers or printers.

Update checks read public release metadata from GitCode and GitHub. The request includes the platform's normal connection data (IP address and User-Agent) but no invoice or account data. Automatic checks can be disabled in Settings → General.

## Your controls

You can, on your own machine and without contacting the developer:

- Preview, export, copy or correct invoices in the invoice library.
- Delete a single invoice; the database record and its file directory are removed together.
- Delete a claim; the invoices remain in the library.
- Disable or delete a mailbox account; collected invoices remain until you delete them.
- Delete crop templates and their sample images.
- Turn off notifications, startup launch and update checks.
- Copy the whole data directory for portability, or use the backup and export functions.
- Delete all data by removing `data/`, `bak/` and `config/` from the install folder after exiting the app.

The app has no account, so there is no account-closure process. Deletion takes effect locally; earlier backups may still contain the old data until you delete those backups as well.

## Children

The app is intended for adults and organisations handling invoices and reimbursements. It is not directed at children under 14 and does not knowingly collect their personal information.

## Changes and contact

We may update this notice when features, legal requirements or security practices change. A new version and effective date will be published with the update; material changes will be highlighted in the app or release notes. If you do not agree with an update, stop using the app and delete local data.

Questions, requests or complaints: **FapiaoBox@Dengmeng**, [dorothywild368@gmail.com](mailto:dorothywild368@gmail.com). We aim to respond within 15 working days and may need to verify a request to protect your data.

---

The Chinese version of this notice is the authoritative text: [隐私说明](/privacy/).