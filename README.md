<div align="center">

<img src="https://raw.githubusercontent.com/LunaxStudios-Officiall/LunarX-Studios/LunarX-Logos/LunarX%20Parking%20LOGO.png" alt="LunarX Parking logo" width="240" />

# LunarX Parking

### WINDOWS · OFFLINE PARKING MANAGEMENT

*From the first vehicle check-in to the end-of-shift cash closing.*

**Developed by LunarX Studios**

[![Download Windows installer](https://img.shields.io/badge/DOWNLOAD-WINDOWS_INSTALLER-176BCA?style=for-the-badge&logo=windows&logoColor=white)](https://drive.google.com/file/d/1aWmjK-CFSOg-4LhuWpiZwfHzyZL2E0k_/view)
[![Build from source](https://img.shields.io/badge/BUILD-FROM_SOURCE-34445A?style=for-the-badge)](#build-from-source)
[![License](https://img.shields.io/badge/LICENSE-APACHE_2.0-34445A?style=for-the-badge)](LICENSE.md)

![Version 1.0.0](https://img.shields.io/badge/version-1.0.0-176BCA?style=flat-square)
![Windows x64](https://img.shields.io/badge/platform-Windows_x64-176BCA?style=flat-square)
![Offline](https://img.shields.io/badge/operation-offline-238636?style=flat-square)
![Electron](https://img.shields.io/badge/desktop-Electron-34445A?style=flat-square)

[Overview](#overview) · [Features](#features) · [Install](#install) · [Build](#build-from-source) · [License](#credits-and-license) · [Português](#português-brasil)

</div>

---

## Overview

LunarX Parking is a desktop app for running a parking lot without relying on an internet connection. Check vehicles in and out, see which spots are occupied, apply your pricing rules, issue receipts, and reconcile payments at the end of a shift. The core workflow runs locally, and the app includes backup and restore tools.

## Features

| Area | What you can do |
| --- | --- |
| Parking lot | Check vehicles in and out, track occupancy, and review vehicle history. |
| Pricing | Configure time-based rates, daily rates, grace periods, discounts, and add-on services. |
| Customers | Manage customer records, monthly contracts, and loyalty plans. |
| Cash desk | Open and close shifts, track payment methods, and record or settle outstanding balances. |
| Receipts and reports | Send receipts to a configured Windows printer, reprint records, and export reports as PDF. |
| Administration | Manage users and permissions, review audit records, back up or restore data, and choose a light or dark theme. |

## Install

1. Download the [Windows x64 installer for version 1.0.0](https://drive.google.com/file/d/1aWmjK-CFSOg-4LhuWpiZwfHzyZL2E0k_/view), as listed in the [LunarX Studios catalog](https://github.com/LunaxStudios-Officiall/LunarX-Studios/blob/LunarX-Site/LunarX%20Site%20%28Catalogo%29).
2. Run the installer and open **LunarX Parking**. The build target is `LunarX-Parking-Setup-1.0.0.exe`.
3. If you're updating an existing installation, make a backup first. Before relying on a thermal printer in production, test it with the Windows driver and paper size you plan to use.

> [!NOTE]
> The app remembers its receipt printer without changing the Windows default. It can report that a job reached the print queue, but that does not confirm a receipt came out of the printer.

## Build from source

Use **Node.js 24** with npm. Run these commands from the repository root:

```bash
npm ci
npm run manifest
npm test
npm start
```

To build the Windows x64 installer:

```bash
npm run build:win -- --publish never
```

Expected output: `dist/LunarX-Parking-Setup-1.0.0.exe`. See the [build guide in Portuguese](README_BUILD_PTBR.md) for packaging and printer notes. The license for the published source is [LICENSE.md](LICENSE.md), regardless of the older licensing note in that guide.

## Repository layout

```text
web/                 Local interface, workflows, and assets
main.js              Electron main process
preload.js           Bridge between the interface and Electron
printer-service.js   Receipt printing
nsis-custom/         Windows installer scripts
scripts/             Build utilities
tests/               Automated tests
```

## Feedback

Use [GitHub Issues](https://github.com/LunaxStudios-Officiall/LunarX-Parking/issues) to report bugs or suggest improvements. Include your app version, Windows version, and steps to reproduce. Use fictional data in screenshots and examples; don't include real plates, customer records, credentials, or operational backups.

## Credits and license

Created and maintained by **[LunarX Studios](https://prismatic-malasada-c1507f.netlify.app/)**. The eligible original source code is distributed under the **Apache License 2.0**. See [LICENSE.md](LICENSE.md) for the scope and attribution. Third-party components and brand assets retain their own terms.

## Português (Brasil)

O **LunarX Parking** é um sistema de gestão de estacionamentos para Windows que funciona offline. Registre entradas e saídas, acompanhe a ocupação do pátio, configure tarifas, administre mensalistas e feche o caixa. O aplicativo também emite comprovantes, gera relatórios em PDF e permite fazer backups e restaurar os dados.

[Baixar o instalador para Windows](https://drive.google.com/file/d/1aWmjK-CFSOg-4LhuWpiZwfHzyZL2E0k_/view) · [Guia de compilação em português](README_BUILD_PTBR.md) · [Licença](LICENSE.md)
