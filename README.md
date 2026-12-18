# dsh-workbench

DSH (DeepSeek Harness) Workbench plugin — file explorer (macOS-style columns), file preview and fuzzy path search in an independent side column.

DSH (DeepSeek Harness) plugin — Phase 1 PoC of a File Explorer right-sidebar tab.

## What it does

- Host half (`lib/index.js`): registers `GET /file-explorer/api/list?path=` (backed by the official `ctx.fs` service: resolve -> stat -> listDir) and `GET /file-explorer/api/roots`.
- Client half (`lib/client.js`): registers a right-sidebar tab type (`file-explorer`) with a guide entry and a simple directory-browsing body.

## Install (not yet verified)

    dsh plugin --profile desktop add F:\WorkSpace\dsh-File-Exporer

Then restart DSH Desktop, open the right sidebar's guide (+), pick "File Explorer".

See `docs/PHASE1_POC.md` for details and current unknowns.
