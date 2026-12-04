# LunarX Parking 1.0.0 — Windows receipt printer patch

This is the same application identity and version, with an app-specific printer chooser.
This document supersedes earlier printing instructions in historical release reports.
License remains UNLICENSED / LICENSING_PENDING.md; no new license is granted.

## Build on Windows x64

Use a current supported Node.js/npm, then run from the source directory:

```powershell
npm ci
npm test
npm run build:win
```

The actual NSIS installer is `dist/LunarX-Parking-Setup-1.0.0.exe`.
Electron is locked to 45.2.3 and electron-builder to 26.18.0. Dependencies and
build tooling need Internet during installation/build; the installed app works offline.
The Windows bundle retains only Electron’s pt-BR resource pack to keep the installer ZIP below the Drive upload cap; application interface, queue names and printing behavior are unchanged. Signing requires the owner's own securely configured
certificate; the delivered build has no Authenticode signature.
Do not distribute `dist/win-unpacked` as an installer.

## First receipt and preference

Install the manufacturer's Windows printer driver and confirm that its queue appears
under Windows Settings → Printers & scanners. USB detection belongs to Windows;
the application does not scan ports or install drivers. For Epson 80 mm devices,
configure **80 mm**, not 80 cm, paper in that queue's Windows driver preferences.
The selected queue's paper defaults are used; cutter/drawer control is not promised.

Click an existing **Imprimir** button. On first use the app lists the installed
queues. A Windows default, or a single queue, can be suggested; no job is sent until
**Imprimir** is clicked. Select the intended queue and choose whether to enable
**Usar esta impressora automaticamente nas próximas impressões**.
The exact system name, rather than only the display label, is sent to Electron.
Virtual printers such as Microsoft Print to PDF are listed by their real names and
are used only if explicitly chosen.

A successful callback produces **Comprovante enviado à fila de impressão.**
This means queue acceptance, not verified physical paper output. If checked, the
preference is saved only after acceptance. Later receipts use that available queue
directly. An unchecked first selection leaves no saved preference.

In **Configurações → Impressora do aplicativo**, view/change or forget the
preference. **Usar esta impressora** explicitly commits a settings selection without
printing a document. These controls never change the Windows default printer.
A preference changed in this settings dialog is saved immediately as stated there.

The only preference file is `receipt-printer.json` in Electron's normal per-user
`userData` directory for **LunarX Parking**, normally
`%APPDATA%\LunarX Parking\receipt-printer.json`. It contains a format version,
system name and display label. Writes use a temporary file and atomic rename.
Missing/corrupt preferences act as no preference. No financial storage or backup
format is changed. It persists across normal restarts and compatible updates and
is intentionally not part of a parking backup.

## Missing queue, errors and PDF

A disappeared/renamed queue or rejected job reopens the chooser with a reason.
Use **Atualizar lista**, select another queue, **Abrir impressoras do Windows**,
**Salvar PDF** or **Cancelar**. Connecting/installing a driver and refreshing does
not require restarting the app or recreating the receipt. The old preference remains
until an explicit settings change/forget or a successful print with remember checked.
Selecting another queue with remember unchecked does not replace an existing preference.

An enumeration error differs from an empty list. Enumeration times out after 10 s;
submission confirmation after 30 s. A timeout may still leave a job in the spooler:
**check the Windows queue before explicitly clicking Imprimir again**. There is no
automatic retry. Printing/retrying/cancelling never repeats the financial operation.
A receipt stays rendered during selection, callback wait and optional PDF generation;
final cleanup also runs on cancellation or exceptions.

Receipt PDF fallback uses approximately 80 mm × 297 mm pages, paginating longer
receipts; it is not a variable-length roll emulation. Full reports and closures keep
the existing A4 PDF path and content. Normal browser HTML keeps native browser printing.

## Validation scope and optional integration harnesses

The delivered build was cross-compiled on Debian 13 Linux x64. `npm test` passed
14 tests, including IPC guards, exact deviceName, persistence, corrupt preferences,
enumeration/submission failure and timeouts, concurrency, PDF options and production
menu/F11/F12 handling. Existing six desktop tests remain; their bridge mock was adapted
to the new picker API, with failure still exercising optional PDF and no retry.

Optional UI tests use Playwright 1.62.1 plus Chromium, installed outside this project.
To reproduce on Linux without altering the app lockfile:

```sh
npm install --prefix ../test-tools playwright@1.62.1
NODE_PATH=../test-tools/node_modules CHROMIUM_PATH=/usr/bin/chromium node tests/printer-ui.cjs
NODE_PATH=../test-tools/node_modules ELECTRON_PATH=/path/to/electron node tests/electron-smoke.cjs
```

The second script creates a disposable synthetic profile beside this source folder,
never uses a real customer profile, and generates sample PDFs. Electron integration
was actually run with Electron 45.2.3 Linux using the original `lunarx://app` origin,
preload, not by replacing production source. The Linux container test runner uses
`--no-sandbox` at launch; the production BrowserWindow sandbox remains enabled. Valid PDFs and extracted
Portuguese text/currency were checked. Chromium UI tests use mocked desktop queues;
they do not prove Windows spooler or hardware behavior. File navigation was blocked
by browser policy, so the browser test uses a temporary loopback HTTP server.

**NOT_TESTED_WINDOWS:** clean installation, same-version in-place upgrade, actual
Windows queue submission, opening Windows Settings and real F11/F12 on Windows.
**NOT_TESTED_PHYSICAL_PRINTER:** no physical printer was available or used.
A Linux synthetic localStorage restart check is not a Windows business-data upgrade test.
See `evidence/` and the separately delivered fix report for exact commands/results.

## Installing over 1.0.0 and future upgrades

Close the app and keep a normal backup. Run the new NSIS installer over the current
installation using the same Windows account and install scope/location. Identity,
version, userData naming, origin, financial keys, schema 3, backup format 3 and NSIS
scripts/flags remain unchanged. Do not uninstall with data deletion or reset a profile.
Because the version remains 1.0.0, verify the new executable's SHA-256 against the
provided SHA256SUMS.txt rather than relying on its filename/version alone.
The same-version upgrade still needs the owner's Windows test. Future builds must
preserve the existing identity/storage paths and retain this preference file.

## Version-specific official API references

- https://github.com/electron/electron/blob/v45.2.3/docs/api/web-contents.md
- https://github.com/electron/electron/blob/v45.2.3/docs/api/structures/print-to-pdf-options.md

`getPrintersAsync` returns current queues. `print` takes the system-defined
`deviceName`. `usePrinterDefaultPageSize` uses that device's defaults and must not
be combined with `pageSize`; Electron may fall back to A4 if the driver does not
expose defaults. `printToPDF` custom Size is in inches. No custom thermal driver
preset was forced without hardware evidence.
