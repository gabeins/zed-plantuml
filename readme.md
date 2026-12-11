# PlantUML for Zed

An extension that adds PlantUML support for Zed:

- syntax highlighting for `.wsd`, `.pu`, `.puml`, `.plantuml` and `.iuml` files;
- diagram preview inside Zed, shown in a pane on the right, with an optional live mode that re-renders every time you save.

<img src="./img/syntax-highlight.png" alt="A snippet of PlantUML code in the Zed editor, with the syntax highlighted" />

Learn more about PlantUML at <https://plantuml.com>

## Installation

1. Open the Zed Extension Gallery by:<br />
  a. pressing `cmd-shift-x` (macOS)<br />
  b. or pressing `ctrl-shift-x` (Linux)<br />
  c. or triggering the `zed: extensions` command from the command pallet<br />
  d. or by selecting `"Zed > Extensions"` from the menu bar
2. Search for `"PlantUML"`.
3. Click `"Install"`.

## Preview

Zed does not let extensions draw their own panels, so the preview works with
[Zed tasks](https://zed.dev/docs/tasks): the diagram is rendered by your local
PlantUML installation and opened in Zed's built-in image viewer.

### Requirements

- **PlantUML**, either:
  - the `plantuml` command in your `PATH` (macOS: `brew install plantuml`, Arch: `pacman -S plantuml`, Debian/Ubuntu: `apt install plantuml`), or
  - Java plus [`plantuml.jar`](https://plantuml.com/download), with the `PLANTUML_JAR` environment variable set to the jar's path.
- **Graphviz** (`dot`) for most diagram types other than sequence diagrams (often installed along with PlantUML).
- **The Zed CLI** in your `PATH`, under the name `zed`, `zeditor`, `zedit` or `zed-editor` (macOS: run `cli: install` from the command palette). Otherwise set `PLANTUML_ZED_CLI` to its path.

Rendering is done locally: your diagrams never leave your machine.

### Tasks

The extension provides two tasks for PlantUML files:

| Task                     | What it does                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `PlantUML: Preview`      | Saves the file, renders it once as PNG and opens it in Zed's image viewer.                                     |
| `PlantUML: Live Preview` | Saves the file, renders it as SVG, opens it, then re-renders on every save. See [Live preview](#live-preview). |
| `PlantUML: Stop Live Preview` | Stops the live preview of the current file. |

Run them from:

- the **▶ button** in the gutter next to each `@startuml`;
- the task picker (`task: spawn`, `alt-shift-t` by default);
- a keybinding (recommended, see below).

Only the keybinding opens the preview on the right; the ▶ button and the task
picker open it as a tab in the current pane.

### Live preview

Zed's image viewer does not refresh an image that changes on disk, but its SVG
preview does. So the live preview renders SVG, which Zed opens as text:
**click the eye icon in the editor toolbar** (or run `svg: open preview`)
once, and the diagram then updates on every save. Keep the SVG text tab open.

The watcher runs in the background, without a terminal. It stops when Zed
exits, when the file is deleted, or when you run `PlantUML: Stop Live Preview`.
If it is already running for a file, running the live preview again just
reopens the preview. Its output goes to `watch.log`, next to the rendered SVG.

### Open the preview on the right (recommended keybinding)

Extensions cannot add keybindings, so add this to your keymap (`zed: open keymap`).
It splits the editor to the right and opens the live preview in the new pane:

```jsonc
  {
    "context": "Editor && (extension == puml || extension == plantuml || extension == pu || extension == wsd || extension == iuml)",
    "bindings": {
      "ctrl-k v": [
        "action::Sequence",
        ["pane::SplitRight", ["task::Spawn", { "task_name": "PlantUML: Live Preview" }]]
      ]
    }
  },
```

Use `cmd-k v` on macOS. Then click the SVG preview button, as described above.
To render a PNG once instead, use `"PlantUML: Preview"` as `task_name`.

The right pane will hold a second tab for the same file (Zed clones the editor
when splitting); you can close it, and the preview stays where it is.

Without the keybinding, move the preview tab with `pane: split and move right`,
or drag it to the right edge of the editor.

> [!TIP]
> The preview is rendered from the file on disk. For it to update while you type,
> turn on autosave in your settings:
> `"autosave": { "after_delay": { "milliseconds": 500 } }`

### Configuration

Set these environment variables in the shell Zed starts from, or under
`terminal.env` in your Zed settings:

| Variable               | Default                   | Description                                                   |
| ---------------------- | ------------------------- | ------------------------------------------------------------- |
| `PLANTUML_JAR`         | _(unset)_                 | Path to `plantuml.jar`. When set, it is used through `java -jar` instead of `plantuml`. |
| `PLANTUML_FORMAT`      | `png` (Preview), `svg` (Live Preview) | Image format for both tasks: `png` or `svg`. PNG previews do not refresh. |
| `PLANTUML_FONT`        | _(unset)_                 | Font forced on all text of SVG previews. When unset, each font that is not installed (Verdana, used by default, often is not) is replaced by the font your system substitutes for it (`fc-match`), so that Zed does not draw the text with a symbol font. |
| `PLANTUML_PREVIEW_DIR` | `~/.cache/zed-plantuml`   | Where rendered previews are written (uses `$XDG_CACHE_HOME` if set). Your project is never touched. |
| `PLANTUML_ZED_CLI`     | _(found in `PATH`)_       | Path to the Zed CLI.                                          |

### Limitations

- When a file contains several diagrams (several `@startuml` blocks), the preview shows the first one.
- The live preview watches the PlantUML file only: when only an `!include`d file changes, save the main file again to refresh it.
- The tasks use `/bin/sh`, so they work on macOS and Linux but not on Windows.

## Acknowledgments

- Tree-sitter grammar by Szeliga ([tree-sitter-plantuml](https://github.com/Szeliga/tree-sitter-plantuml)), maintained fork by bemyak ([tree-sitter-plantuml](https://github.com/bemyak/tree-sitter-plantuml))
