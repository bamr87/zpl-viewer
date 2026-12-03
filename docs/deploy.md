# Deploy to a printer

> Configure printers once, send a label over raw TCP 9100, to a device path or into a spool folder, convert it to the printer's language on the way, rehearse with a dry run, and read the deployment log; plus the safeguards around a printer a workspace defines.

Deployment is the one thing in Label Studio that leaves your machine, and it only happens when you ask for it: everything else runs offline.

## Add a printer

Run **Label: Add Printer** (or use the **+** on the **Printers** view's title bar). It asks, in turn:

1. **A name**, such as `Warehouse ZT411`.
2. **How labels reach it**: *Network (raw TCP)*, the usual choice; *File or device*, such as `/dev/usb/lp0` or a printer share; or *Spool directory*, a folder another system watches.
3. **The host and port** (port 9100 unless you change it), or **the path**.
4. **The language it speaks**: ZPL II or EPL2.
5. **Its print density**: 6, 8, 12 or 24 dpmm.
6. **Where to save it**: the workspace, shared with everyone who opens the repository, or your user settings, on this machine only.

Printers live in the `labelStudio.printers` setting, so you can also write them by hand:

```jsonc
"labelStudio.printers": [
  {
    "name": "Warehouse ZT411",
    "transport": "tcp",          // raw TCP, the usual choice
    "host": "192.168.1.50",
    "port": 9100,
    "format": "zpl",
    "dpmm": 8
  },
  {
    "name": "Bench LP2844",
    "transport": "file",         // a device node or share
    "path": "/dev/usb/lp0",
    "format": "epl",
    "dpmm": 8
  },
  {
    "name": "Spool folder",
    "transport": "directory",    // drop a timestamped file for another system
    "path": "./spool",
    "format": "zpl",
    "dpmm": 12
  }
]
```

| Field | Default | Meaning |
| --- | --- | --- |
| `name` | (required) | What the pickers and the Printers view show. |
| `transport` | `tcp` | `tcp`, `file` or `directory`. |
| `host`, `port` | —, `9100` | The network printer (`tcp`). |
| `path` | — | The device, share or spool directory (`file`, `directory`). A relative path is relative to the first workspace folder. |
| `format` | `zpl` | The printer's language, `zpl` or `epl`. |
| `dpmm` | `8` | Print density: `6`, `8`, `12` or `24`. |
| `widthInches`, `heightInches` | — | The stock size, used when a label has to be converted for this printer. |
| `append` | `false` | Append to the target file instead of replacing it (`file`). |
| `description` | — | A note shown in the Printers view. |

**Label: Edit Printer** opens your settings JSON at `labelStudio.printers`; **Label: Remove Printer** asks for confirmation, then removes the printer from whichever settings scope defines it. Both are on a printer's right-click menu in the Printers view.

## Send a label

Run **Label: Deploy Label to Printer** with the label open. With one printer configured it is used directly; with several, you pick one; with none, you are offered **Add a printer**. There are shortcuts from both directions:

- **From a label**: the rocket icon on a file in the **Labels** view deploys that file; you pick the printer.
- **From a printer**: clicking a printer in the **Printers** view, or its rocket icon, sends the label in the active editor to that printer.

What happens on the way out:

- **Conversion.** When the label and the printer speak different languages, the label is [converted](preview-and-export.md#convert-between-zpl-and-epl) first, using the printer's density and stock size. Every approximation goes to the deployment log.
- **Bytes as written.** The label is sent one byte per character, so graphic data and code-page characters reach the printer exactly as they are in the file.
- **Delivery.** `tcp` opens a raw socket, sends the label and listens briefly for anything the printer says back. It gives up after `labelStudio.deploy.timeoutMs` milliseconds (10,000 by default). `file` writes to the device or file, replacing it unless `append` is set. `directory` creates the folder if needed and writes `label-<timestamp>.zpl` (or `.epl`) into it.

A notification reports the bytes sent and how long it took; a failure says why, with a **Show log** button.

## Dry run

**Label: Deploy Label (dry run)** does everything except send: it picks the printer, converts if needed, and opens the exact payload beside the label, in the printer's language. Nothing connects, and no confirmation is asked. Use it to check a conversion, or to see what a printer that is not on the network yet would receive.

## The deployment log

Every deploy and dry run is logged to the *Label Studio: Deploy* output channel, which **Label: Show Deployment Log** (also on the Printers view's title bar) opens. Each entry records the time, the printer, the target, whether it succeeded, the bytes and the duration, then any conversion notes, anything the printer sent back, and the error if there was one.

## Safeguards

Printer profiles are settings, and settings can come from a repository you cloned: a `file` or `directory` printer is a way to write files, and a `tcp` printer a way to open a connection. So Deploy asks before it sends:

- **`labelStudio.deploy.confirmBeforeSend`** (default `true`) shows a confirmation naming the printer, the transport, the target and the number of labels. Only your own user settings count for it: a workspace cannot switch it off.
- **A printer defined by the workspace always asks**, whatever that setting says, and the confirmation says the printer came from the workspace's settings rather than yours.
- **A `file` or `directory` target outside the workspace** is confirmed once per exact path; the approval is remembered for the workspace, and a changed path asks again.
- **In Restricted Mode** (an untrusted workspace), `labelStudio.printers` and `labelStudio.deploy.confirmBeforeSend` come only from your user settings.
- A dry run never sends, so it never asks.
