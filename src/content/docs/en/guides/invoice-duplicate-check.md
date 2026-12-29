---
title: "How to check for duplicate Chinese invoices before reimbursement"
description: "The same invoice can enter your library twice from email, a download link and a manual upload. Match on invoice number first, then date and total."
category: "Checking"
updatedAt: "2026-12-11"
order: 2
sidebar:
  order: 2
---

Paying the same invoice twice is one of the most common — and easiest to miss — problems in expense reimbursement. An attachment gets downloaded twice, an invoice arrives by email and is uploaded again from a chat, or a colleague forwards the same file. When the amount is small, nobody notices. When it is large, it becomes a duplicate claim.

## Where duplicates come from

- The same attachment in one email is downloaded twice.
- An invoice is collected from email once and uploaded manually later.
- The platform provides both PDF and XML, and both are treated as separate invoices.
- The same invoice is selected in more than one reimbursement claim.
- An old claim is returned and resubmitted while the original record is still active.

## Start with three fields

The most reliable way to identify one invoice is the **invoice number**. Add the **issue date** and **total including tax**, and false matches become rare.

| Field | What it does |
| --- | --- |
| Invoice number | Strongest identifier; check it first |
| Issue date | Catches a mistyped number |
| Total including tax | Confirms the match; avoids relying on the number alone |

Invoice codes are no longer present on every Chinese invoice type, so do not use the code as your only check. A shared buyer or seller is not enough either: one company can issue many invoices to the same customer in a month.

## What to do when you find a duplicate

1. **Keep the earliest record with the most complete information.** Usually that is the one with the clearest original file.
2. **Confirm it belongs to only one claim.** One invoice belongs to one reimbursement claim. If it is in two, remove it from one first.
3. **Do not just delete the duplicate record.** If it was already included in a total, removing it changes the claim amount; recalculate the claim.
4. **Write the outcome in the note.** For example: “Duplicate; kept the record imported on 2026-10-26.” This makes the next check easier.

FapiaoBox de-duplicates on import using the invoice face set, so the same invoice normally stays as one record, and it warns when an invoice already used in a claim is selected again. That does not replace a human check, especially when a number was read incorrectly or the face is blurry.

## Put the check into the routine

- After collecting invoices, clear the review queue: complete missing numbers, dates and amounts before filing.
- Check duplicate warnings once a week instead of waiting for the month-end total.
- Sort by invoice number before submitting a claim; adjacent duplicates become obvious.
- When a claim is returned, fix the original claim instead of immediately creating a new one.

## Common misconceptions

**Same amount means duplicate.** Not necessarily. The same route or hotel can produce the same amount every day; check the invoice number.

**Different numbers mean different invoices.** Not always. A misread or manually edited number can make one invoice look like two. Compare the face with the parsed fields.

**Deleting the duplicate record fixes the duplicate reimbursement.** If the duplicate was already in a claim, deleting the invoice without fixing the claim leaves the total wrong.

The goal is not a perfectly clean library. The goal is that **each invoice is reimbursed once**. A smaller library with a correct claim is better than a tidy library with a double payment.

Related: [Invoice title and tax ID checks](/en/guides/invoice-title-tax-id/), [Red-letter invoices](/en/guides/red-invoice-void-invoice/).