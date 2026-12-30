---
title: "Privacy Notice"
description: "How FapiaoBox handles invoices, mailboxes and local data on this website and in the Windows app."
updatedAt: "2026-12-30"
---
**Version:** 1.3 (English reference translation)  
**Effective date:** 29 December 2026  
**Applies to:** the FapiaoBox website and the FapiaoBox Windows desktop app  
**Operator:** FapiaoBox@Dengmeng  
**Privacy contact:** dorothywild368@gmail.com

> This English text is provided for reference. The Chinese Privacy Notice (《隐私说明》) is the authoritative version; if the two differ, the Chinese version prevails.

## Summary

FapiaoBox is a local-first invoice tool. Invoice files, parsed fields, reimbursement claims, mailbox settings, logs and backups are kept on your own computer by default. The developer does not collect, receive or sell your invoices or business data, and the app does not include advertising, third-party analytics SDKs or cloud OCR.

The app connects to the internet only when you use a feature that needs it, and the following connections go directly from your computer to the service concerned, without a developer relay:

1. **Mailbox collection** — connects to the mailbox server you configure and retrieves invoice attachments.
2. **QR code or link pickup** — visits the invoice delivery platform behind a QR code or link and downloads the original file.
3. **External links and printing** — hands a link to your default browser or a file to the system print service.
4. **Update checks** — reads public release metadata from GitCode or GitHub; an installer is downloaded only when you choose to update.
5. **Trip weather (optional)** — sends the selected city's coordinates to 7timer.info; no invoice, project or account data is sent.
6. **Cloud sync (optional)** — writes encrypted invoices, claims, trips, invoice titles and original files to a third-party storage service you choose; the developer is not involved in the transfer and cannot decrypt it.

**Anonymous usage statistics** are enabled by default; continuing to use the app means you consent to them. They send only the current version and a random installation identifier to the developer's statistics endpoint; see “Anonymous usage statistics” below.

The startup password or gesture protects access to the app, not the invoice files on disk. Data security ultimately depends on your Windows account permissions and disk encryption.

## This website

The website is a product introduction and download page. It has no public user account system and does not collect invoices. A private operator dashboard (`/admin`) requires an administrator username and password and shows only aggregate device and download statistics.

- **Online invoice merge** runs in the browser. Files are not uploaded to this site or a third party; closing the page releases them from memory, and the merged result exists only on your computer.
- The merge page records an anonymous count of successful merges for the counter shown on the page. It does not record files, invoice content or accounts. IP and browser identifiers participate only as a daily hash for hourly anti-abuse checks; the raw address is not retained.
- **XML invoice reader** parses and exports in the browser. The XML is not uploaded; layout, PDF and spreadsheet generation happen locally. It records an anonymous count of successful parses in the same way (no files, invoice content or accounts).
- **Google AdSense** may set advertising cookies; see “Ads and cookies” below.
- The hosting provider may log IP address, User-Agent and request time for security and abuse prevention, subject to its own retention policy.
- **Downloads.** The main download button on this site passes through `fapiaoxiazi.com/api/download`, which records an anonymous daily download count together with details (OS, device type, browser, country/region, referring page, a masked IP network prefix such as 123.45.67.x, and the connecting IP address), deduplicated with a hashed IP and User-Agent, and then redirects to the installer on dl.fapiaobox.download. The full IP address is visible only to the signed-in operator in the private statistics dashboard and is automatically cleared by a scheduled task 30 days after the download; other coarse details and daily counts are kept for 1 year. GitCode and GitHub are mirrors; visiting them is subject to their privacy policies.
- **Language preference.** If you switch language, the site stores a language-preference cookie so the choice is remembered. The cookie is functional and is not used for tracking.
- **Contact:** [dorothywild368@gmail.com](mailto:dorothywild368@gmail.com).

## Ads and cookies

The website uses Google AdSense. Google and its partners may use cookies, device identifiers, IP address, User-Agent, page visits and ad-interaction data to serve and measure ads and to prevent invalid traffic. The site does not provide Google with invoices, mailbox contents or reimbursement data. Ad scripts run only on site pages and do not read invoice files on your computer.

You can manage personalized advertising through [Google Ad Settings](https://adssettings.google.com) or block and clear cookies in your browser. In the EEA, the UK, Switzerland and other regions, Google's consent requirements apply; if you do not consent to personalized ads, non-personalized ads may be shown. See Google's privacy policy at [policies.google.com/privacy](https://policies.google.com/privacy).

Besides the advertising cookies and the language cookie described above, the site does not set its own tracking cookies.

## The Windows app

### Data the app handles

The app processes the invoice files you import, the fields parsed from them, the claims you create, the invoice titles and crop templates you save, the mailbox accounts you add, and the logs, notifications and backups it produces.

Invoice files and data files live in the data directory under the install folder by default. Mailbox credentials are encrypted, but the encryption key is stored in the same data directory, so anyone who can read the whole directory may also obtain the key; protect the directory accordingly.

### Optional cloud sync

If you configure a third-party storage service and create or join a sync space, the app handles the storage name, address, account and remote directory; the storage password is encrypted on this computer.

Synced business data and original files are encrypted before upload, so the storage provider cannot read the plaintext. The recovery code is shown once when the space is created and is the only credential for decrypting on another device. If it is lost and no device remains available, the remote data cannot be decrypted, and the developer cannot recover it.

Disconnecting sync stops the connection and clears the local sync state. It does not delete invoices, claims, trips or original files on this computer, and it does not delete existing remote data. Delete the remote directory in your storage service if you want to remove the cloud copy. The storage provider can see the account, request times, file counts and encrypted sizes, but not the plaintext invoice or business data.

### Anonymous usage statistics

To estimate how many devices use the app and which versions are in use, the app reports anonymous statistics by default:

- **Data:** a random installation identifier (a UUID generated at first launch and stored in the local config folder; it is not a hardware or device identifier, and a reinstall or config reset creates a new one), the current version number, report time, and update-download events (version and source: GitCode or GitHub). The request also carries the connecting IP address, country/region and an OS label, stored as the device's latest report details.
- **Where and when:** `https://fapiaoxiazi.com/api/ping` at app start and every 6 hours while the app is running.
- **Not included:** invoices, claims, mailbox details, accounts, file names or any local file content. Daily device-and-version rows and coarse report details are kept for 1 year; the full IP address is visible only to the signed-in operator in the private statistics dashboard and is automatically cleared 30 days after the report.
- **Consent:** enabled by default, with no in-app switch. Continuing to use the app means you consent to the statistics described here; if you do not agree, stop using the app and uninstall it.

### What the app does not do

The current version does not require an account, does not upload invoices to a developer server, does not use cloud OCR or cloud parsing, and does not include advertising, third-party analytics SDKs, crash-reporting or social-sharing SDKs. Optional cloud sync sends only encrypted data to storage you choose. Anonymous usage statistics are limited to the data described above. It does not collect contacts, messages, precise location, clipboard content or biometric data.

### Retention

- Invoices, claims, titles and templates remain until you delete them or the data directory.
- Deleted invoices go to the invoice recycle bin for 30 days by default (configurable from 1 to 365 days). Claims are deleted permanently and do not enter the recycle bin.
- Upload staging files are cleaned up after 24 hours.
- Backups keep the most recent N copies (7 by default) and include the invoice files, data files and mailbox encryption key.
- Logs remain until you clean the log directory; the backend log rotates at 5 MB.
- Anonymous usage statistics keep daily device-and-version rows for 1 year; older rows are deleted by a scheduled task. Website download counts keep daily deduplicated rows for 1 year as well. Full IP addresses stored with device heartbeats and download events are automatically cleared 30 days after the event.

### Uninstall and deletion

Data, backups and settings live inside the install folder. The uninstaller may remove that folder. Before uninstalling, exit the app and copy at least `data/`, `bak/` and `config/`. To delete everything, remove the install folder after backing up anything you need. Deletion cannot be undone from inside the app.

### Security limits you should know

- Invoice files, data files, logs and backups are **not encrypted at rest**. Anyone who can read those files can read the invoice information in them.
- The startup password or gesture protects the app entry; it is **not disk encryption** and does not stop someone from opening the data folder directly.
- Mailbox credentials are encrypted, but the key sits in the same directory. Do not place the data directory on a public share.
- Backups are unencrypted copies. Keep them in a controlled location and assess any cloud-sync provider you use.
- On a shared computer, use separate Windows accounts and disk encryption such as BitLocker. The startup password is not a substitute for account isolation.

## Third-party services

When you use mailbox collection, QR or link pickup, external links or printing, you interact with a third party directly. That party's terms and privacy policy apply. The app does not control the availability, risk controls or data handling of mailbox providers, invoice platforms, browsers or printers.

Update checks read public release metadata from GitCode and GitHub. The request includes the platform's normal connection data (IP address and User-Agent) but no invoice or account data. Automatic checks can be disabled in Settings → General.

Anonymous usage statistics send the random installation identifier, current version, report time and update-download events to `fapiaoxiazi.com`; no invoice, mailbox or account data is included. They are enabled by default; see “Anonymous usage statistics” above.

## Your controls

You can, on your own machine and without contacting the developer:

- Preview, export, copy or correct invoices in the invoice library.
- Delete a single invoice; its record and files are removed together.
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