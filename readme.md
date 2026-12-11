# PlantUML for Zed

PlantUML support for [Zed](https://zed.dev): syntax highlighting and a live diagram preview.

<img src="./img/live-preview.webp" alt="A snippet of PlantUML code in the Zed editor, with the syntax highlighted" />

## Install

1. In Zed, open the extensions page (`ctrl-shift-x`, or `cmd-shift-x` on macOS).
2. Search for **PlantUML Preview** and click **Install**.

For the preview, also install:

- [PlantUML](https://plantuml.com/download) (macOS: `brew install plantuml`, Arch: `pacman -S plantuml`, Debian/Ubuntu: `apt install plantuml`);
- the Zed CLI on macOS: run `cli: install` from the command palette (it is already there on Linux).

## Use

Click the **▶** next to `@startuml` and choose a task:

- **PlantUML: Live Preview** renders the diagram and updates it on every save. **IMPORTANT :** The preview opens as SVG source. **Click the "eye icon"** in its toolbar once to see the diagram.
- **PlantUML: Preview** renders the diagram once, as an image.
- **PlantUML: Stop Live Preview** stops the live preview.

To open the live preview on the right with `ctrl-k v` (`cmd-k v` on macOS),
add this to your keymap (`zed: open keymap`):

```jsonc
{
  "context": "Editor && (extension == puml || extension == plantuml || extension == pu || extension == wsd || extension == iuml)",
  "bindings": {
    "ctrl-k v": [
      "action::Sequence",
      ["pane::SplitRight", ["task::Spawn", { "task_name": "PlantUML: Live Preview" }]]
    ]
  }
}
```

To refresh the preview while you type, turn on autosave in your settings:
`"autosave": { "after_delay": { "milliseconds": 500 } }`.

## Configure

Everything works without configuration. If needed, set these environment
variables in the shell Zed starts from, or under `terminal.env` in your Zed settings:

| Variable               | Use                                                                          |
| ---------------------- | ---------------------------------------------------------------------------- |
| `PLANTUML_JAR`         | Path to `plantuml.jar`, if you have the jar rather than the `plantuml` command. |
| `PLANTUML_FONT`        | Font for the live preview's text.                                            |
| `PLANTUML_FORMAT`      | `png` or `svg`, to force one format for both previews.                       |
| `PLANTUML_PREVIEW_DIR` | Where previews are written (default: `~/.cache/zed-plantuml`).               |
| `PLANTUML_ZED_CLI`     | Path to the Zed CLI, if it is not found in your `PATH`.                      |

## Limitations

- Only the first diagram of a file is previewed.
- Changing an `!include`d file does not refresh the preview: save the main file again.
- The preview does not work on Windows.

---

## How it works

Zed extensions cannot draw panels or toolbar buttons, so the preview is built from
what they can provide:

- **Tasks** (`languages/plantuml/tasks.json`): each task is a `/bin/sh` script that
  runs the local PlantUML and opens the result with the Zed CLI (`zed -e`, or `zed -a`
  on older versions). Rendering is local: diagrams never leave the machine.
- **Gutter button** (`languages/plantuml/runnables.scm`): tags each `@startuml` with
  `plantuml-preview`, the tag of the preview tasks.
- **Syntax highlighting**: a tree-sitter grammar in `grammar/`, and the queries in
  `languages/plantuml/` (`highlights.scm`, `brackets.scm`, `outline.scm`).
  PlantUML has many diagram types, so the grammar is line-based and forgiving: each
  line is a sequence of tokens (keywords, names, arrows, strings, stereotypes,
  colours…), and any character is accepted, so unknown syntax never breaks the rest
  of the file. Diagrams, `{ }` blocks, notes, title lines, preprocessor directives
  and calls get their own nodes.

Details of the preview:

- Previews go to `~/.cache/zed-plantuml/<hash of the file path>/`, so the project is never touched.
- **Preview** renders PNG, which Zed shows in its image viewer.
- **Live Preview** renders SVG because Zed's image viewer does not reload changed
  files, while its SVG preview follows the SVG buffer, which Zed reloads from disk.
  A background watcher checks the source every second and re-renders when it changes.
  It writes the SVG in place, because Zed watches files outside the project by inode.
  It stops when Zed exits, when the source is deleted, or with the stop task, and logs
  to `watch.log`. A `.watch.pid` file prevents two watchers for the same file.
- In the SVG, fonts that are not installed (PlantUML's default, Verdana, often is not)
  are replaced with their `fc-match` substitute; otherwise Zed may draw the text with
  a symbol font.
- The SVG also gets a background rectangle in the diagram's background colour
  (white by default): PlantUML sets it with CSS, which Zed ignores.

## Develop

1. Clone this repository.
2. In Zed, run `zed: install dev extension` and select the repository folder.
3. After a change, reload it from the extensions page (`Rebuild`).

When editing the scripts in `tasks.json`:

- Zed replaces `$ZED_*` variables before running the script, and drops the task if
  one of them is unknown: name your own variables without the `ZED_` prefix.
- Zed turns `$$` into `$`: write `$$$$` to get the shell's `$$`.
- The tasks run with `/bin/sh`, so keep the scripts POSIX.

When changing the grammar, with the [tree-sitter CLI](https://tree-sitter.github.io/tree-sitter/creating-parsers/1-getting-started.html) (0.25):

1. Edit `grammar/grammar.js`, then run `tree-sitter generate` in `grammar/`
   (commit the generated `src/`: Zed compiles it and does not run the generator).
2. Run `tree-sitter test` (cases in `grammar/test/corpus/`), and check highlighting with
   `tree-sitter query queries/highlights.scm file.puml` (`queries` links to `languages/plantuml`).
3. Zed builds the grammar from a commit: after pushing, set `rev` in `extension.toml`
   (`[grammars.plantuml]`) to the new commit.

## Acknowledgments

- Earlier versions used the tree-sitter grammar by Szeliga ([tree-sitter-plantuml](https://github.com/Szeliga/tree-sitter-plantuml)), maintained fork by bemyak ([tree-sitter-plantuml](https://github.com/bemyak/tree-sitter-plantuml))
