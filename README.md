# AtlasNotes

A fast, local-first Markdown notes app for Windows with instant search and a mind-map graph view.

## Features (MVP)

- **Folder-based notes** (plain .md files). No lock-in.
- **Instant local search** (MiniSearch).  
- **Auto-generated graph** from links and tags; focus on current note.
- **Interactive graph layout**: Drag nodes, save/load positions per vault.
- **Layout persistence**: Positions saved to app data directory, keyed by vault path.
- **Sample vault** included to try without setup.
- **Toast notifications** for operations and errors.

Stack
- Svelte + Vite (UI)
- Graphology + Sigma.js (graph) w/ ForceAtlas2 layout
- unified/remark for Markdown parsing
- Tauri (Rust) for desktop packaging and filesystem access

## Quick start (web preview)

Requirements: Node.js 18+ and pnpm or npm.

```pwsh
# From repo root
cd "Desktop Applications/AtlasNotes"
pnpm install # or: npm install
pnpm dev     # or: npm run dev
```

Then open the local URL printed by Vite.

## Desktop (Tauri)

Requirements
- Node.js 18+
- Rust toolchain (rustup) and MSVC build tools
- Tauri CLI (installed locally via devDependency)

Run (dev)

```pwsh
cd path/to/AtlasNotes
npm install
npm run tauri:dev
```

If the build fails with an icon error on Windows, either add an ICO at `src-tauri/icons/icon.ico` or rely on the temporary skip in `src-tauri/build.rs` that bypasses Windows resource embedding when the icon is missing.

Build (web)

```pwsh
npm run build
```

Build (desktop bundle)

```pwsh
npm run tauri:build
```

This produces a release binary at:

```
src-tauri/target/release/AtlasNotes.exe
```

If you configure installer targets (e.g. `msi`, `nsis`) Tauri will also create an installer inside:

```
src-tauri/target/release/bundle/
```

Currently only `msi` is requested in `tauri.conf.json`, but on Windows an MSI requires the WiX Toolset (v3) to be installed and on your PATH. If WiX is missing, Tauri silently skips producing the installer and you will only see the raw `.exe`.

Install WiX (one-time):

1. Download WiX Toolset v3 from https://wixtoolset.org/releases/
2. Install, then add its `bin` directory (e.g. `C:\Program Files (x86)\WiX Toolset v3.11\bin`) to your PATH.
3. Re-run `npm run tauri:build` and verify `src-tauri/target/release/bundle/msi/AtlasNotes_*_x64_en-US.msi` exists.

Quick way to launch the optimized binary after a build:

```pwsh
npm run start:release
```

Why the window does not auto-open after `tauri:build`:

`tauri build` is a packaging step. Unlike `tauri dev`, it compiles artifacts and exits; it does not run the produced executable. Manually run the binary (or use `start:release`) to launch the production build.

## Graph Layout Features

The mind map supports:
- **Drag to reposition** any node
- **Auto-layout** (ForceAtlas2) runs only on first load or when no saved positions exist
- **Save Layout** button persists positions to app data directory
- **Reload Layout** button restores saved positions
- **Reset Layout** button deletes saved data and triggers fresh auto-layout
- **Per-vault storage**: Each vault gets its own layout file (based on path hash)
- **Visual feedback**: "(modified)" indicator when layout has unsaved changes
- **Toast notifications** for save/load/reset operations

## Troubleshooting

- Vite port in use: the dev server uses port 5173 by default. Close any process using it or edit `vite.config.ts`.
- Cargo.lock issues: run `cargo clean` in `src-tauri` and `cargo generate-lockfile`.
- Windows icon missing: ensure `src-tauri/icons/icon.ico` exists, or keep the current `build.rs` skip logic for development.
- No `bundle` directory / missing MSI: install the WiX Toolset v3 and ensure it's on PATH; then rebuild.
- Want NSIS installer instead of / in addition to MSI: add `"nsis"` to `bundle.targets` in `tauri.conf.json` (also add `nsis` tool if not present) and rebuild.


