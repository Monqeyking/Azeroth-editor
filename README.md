# Azeroth Editor

A Windows desktop editor for people who maintain **AzerothCore 3.3.5a** worlds.
Edit a creature, check its vendor inventory and inspect the underlying MySQL rows in one workspace. For changes that span server tables and client files, open DBC records alongside the database tools.

[Download the source preview](https://github.com/Monqeyking/Azeroth-editor/releases/tag/v0.1.0-alpha.1) · [Configure your server](#setup) · [Browse editors](#features) · [Report an issue](https://github.com/Monqeyking/Azeroth-editor/issues)

## Quick start on Windows

This preview ships as source. Extract the ZIP and open PowerShell in the folder containing `package.json`. Install Node.js 22 LTS, Python 3.11 and Visual Studio 2022 Build Tools with **Desktop development with C++** for the native modules.

```powershell
npm ci --legacy-peer-deps
npm run rebuild
npm run dev
```

Connect to a **local test database** first. Back up your database and DBC files before editing. The SQL editor sends queries directly to MySQL. Use a read-only account for exploration and leave **Remember credentials** off on shared machines.

## A first walkthrough

To check a range of custom NPCs, open **Tools → Database SQL**, paste the query below and press **Ctrl+Enter**. Replace the range with IDs from your world. An empty result means no entries matched.

```sql
SELECT entry, name, minlevel, maxlevel
FROM creature_template
WHERE entry BETWEEN 4000001 AND 4000006
ORDER BY entry;
```

![Database SQL showing six example NPCs and their level ranges](screenshots/sql.png)

Open **Settings** to point the editor at your own server executables and data folders. Configure SOAP only if you need live reloads.

![Settings for local SOAP access and server executable paths](screenshots/settings.png)

These screenshots show the built interface with a simulated connection and fictional records.

## Features

### Editors
| Editor | Description |
|---|---|
| **Creature Editor** | Full `creature_template` editing with model preview (Wowhead renderer), display info, stats, loot, flags |
| **Trainer Spell Editor** | Manage trainer spells via `trainer_spell` + `npc_trainer`, edit `Spell.dbc` level requirements and `SkillLineAbility.dbc` trainability, auto-create missing SkillLineAbility records with SkillLine selection |
| **Vendor Editor** | `npc_vendor` items per creature entry |
| **Item Editor** | Item stats, quality, bonding, display, spells |
| **Item Set Editor** | `ItemSet.dbc` editing |
| **Loot Editor** | `creature_loot_template` / `item_loot_template` |
| **Quest Editor** | Objectives, rewards, text, chains |
| **Spell Editor** | `Spell.dbc` full record editing |
| **Talent Editor** | `Talent.dbc` tree editing with background preview |
| **Races & Classes** | `CharBaseInfo.dbc`, race/class combos |
| **Char Customization** | `CharSections.dbc` skin/hair/feature rows |

### World & Tools
| Tool | Description |
|---|---|
| **3D World Editor** | Static-world ADT terrain streaming, WDL low-res overview, water, WMO/M2 placements, world-transform gizmo and staging to `output/World` |
| **Spawn Map** | 2D overhead spawn map with zone overlay |
| **Expansion Lock** | Toggle Outland/Northrend access via `disables` table + presets (Vanilla / TBC / WotLK) |

### SQL
| Tool | Description |
|---|---|
| **DBC SQL Editor** | HeidiSQL-style editor — query any `.dbc` file via in-memory SQLite. Float toggle per column, known schemas, CSV export, query history, auto-run on select |
| **Database SQL Editor** | Raw MySQL query editor against the connected database |

### Dashboard
- Live server status (auth + world)
- Two embedded terminal panels — real-time output via `node-pty` (ConPTY), command input per server
- Quick start/stop controls

---

## Setup

### Prerequisites

- Complete the [Windows quick start](#quick-start-on-windows)
- AzerothCore running locally (WotLK 3.3.5a)
- MySQL accessible on `localhost:3306`

### Optional live reload — enable SOAP in `worldserver.conf`

```ini
SOAP.Enabled = 1
SOAP.IP      = 127.0.0.1
SOAP.Port    = 7878
```

### Connect

On launch, enter your MySQL credentials:
- Host: `localhost`
- Port: `3306`
- User: your MySQL user (e.g. `acore`)
- Password: your password
- Database: `acore_wotlk_world`

### Configure paths in Settings

Choose paths that match your own client and server installation. The editor does not assume a particular drive or folder layout.

| Setting | Select | Used by |
|---|---|---|
| DBC path | The folder containing the editable server/client DBC files | All DBC editors and the DBC SQL Editor |
| Client Data path | The WoW client's `Data` folder containing the MPQ archives | 3D terrain, minimaps, model textures, editor icons and talent backgrounds |
| Server maps path | The AzerothCore server's `data/maps` folder | Server-map validation and world tools |
| Auth server executable | Your built `authserver` executable | Dashboard terminal and process controls |
| World server executable | Your built `worldserver` executable | Dashboard terminal and process controls |
| Expansions folder | A folder containing your `Classic`, `TBC` and `WotLK` DBC snapshots | Expansion Lock |
| Backup folder | Any writable folder you want to use for database backups | Dashboard backups |

Editor artwork sourced from the game client is read directly from its MPQ archives. Icon and talent-background PNG collections are therefore not bundled with the repository.

### Optional SOAP credentials

In **Settings**, enter your GM account credentials. Used to send `.reload` commands to the live server after saving DBC or database changes.

---

## Build .exe

```bash
npm run build
```

On Windows, run this after the quick start. The NSIS installer is written to `dist-electron/`.

---

## Tech stack

- **Electron 29** — main process, IPC, native modules
- **React 18 + Vite 5** — frontend
- **React Router 6** (data router / `createHashRouter`) — routing with `useBlocker` for unsaved-change guards
- **MySQL2** — database connection
- **node-soap** — SOAP client for live reload
- **node-pty** — ConPTY for real server process output (bypasses Windows pipe buffering)
- **better-sqlite3** — in-memory SQLite for DBC-as-SQL querying
- **Three.js / @react-three/fiber** — 3D terrain renderer
- **Lucide React** — icons

## Contributing

Run `npm run test:textures` for the texture parser tests and `npx vite build` to check the renderer. For database changes, describe the table, test input and expected result on a disposable local database. Include your Windows version and AzerothCore revision in bug reports. Remove credentials, player data and private paths from logs and screenshots.

## License and external data

The maintainer’s original code is available under the [MIT License](LICENSE).
Third-party code, artwork, maps, game data and trademarks remain subject to their respective owners’ terms. The MIT grant does not cover those materials. The source preview omits the fallback world maps. Configure your own client Data folder for map features. This is an independent community project.
