# PlantUML for Zed

[PlantUML](https://plantuml.com) support for [Zed](https://zed.dev): syntax highlighting, and a live preview of your diagrams.

<img src="./img/live-preview.webp" alt="A PlantUML diagram in Zed, with its code highlighted on the left and its live preview on the right" />

## Install

1. In Zed, open the extensions page (`ctrl-shift-x`, or `cmd-shift-x` on macOS).
2. Search for **PlantUML** and click **Install**.

For the preview, also install:

- [PlantUML](https://plantuml.com/download) (macOS: `brew install plantuml`, Arch: `pacman -S plantuml`, Debian/Ubuntu: `apt install plantuml`);
- on macOS, the Zed CLI: run `cli: install` from the command palette.

## Use

Click the **▶** next to `@startuml`, and choose:

- **PlantUML: Live Preview** to render the diagram again on every save.
  It opens as SVG code: click the **eye icon** in its toolbar to see the diagram.
- **PlantUML: Preview** to render the diagram once, as an image.
- **PlantUML: Stop Live Preview** to stop the live preview.

To open the live preview on the right with `ctrl-k v` (`cmd-k v` on macOS), add this to your keymap (`zed: open keymap`):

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

To update the preview as you type, turn on autosave in your settings:
`"autosave": { "after_delay": { "milliseconds": 500 } }`.

## Configure

No configuration is needed. If you want to change something, set these environment variables in the shell Zed starts from, or in `terminal.env` in your Zed settings:

| Variable               | Use                                                                             |
| ---------------------- | ------------------------------------------------------------------------------- |
| `PLANTUML_JAR`         | Path to `plantuml.jar`, if you have the jar rather than the `plantuml` command. |
| `PLANTUML_FONT`        | Font of the live preview's text.                                                |
| `PLANTUML_FORMAT`      | `png` or `svg`, to use one format for both previews.                            |
| `PLANTUML_PREVIEW_DIR` | Folder of the previews (default: `~/.cache/zed-plantuml`).                      |
| `PLANTUML_ZED_CLI`     | Path to the Zed CLI, if it is not in your `PATH`.                               |

## Limitations

- Only the first diagram of a file is previewed.
- Changing an `!include`d file does not update the preview: save the main file again.
- The preview does not work on Windows.

---

## How it works

Zed extensions cannot add panels or toolbar buttons. The extension is built from what they can provide:

| Part                | Files                                                  |
| ------------------- | ------------------------------------------------------ |
| Grammar             | `grammar/`                                             |
| Highlighting        | `languages/plantuml/highlights.scm`                    |
| Outline, brackets   | `languages/plantuml/outline.scm`, `brackets.scm`       |
| Run button (▶)      | `languages/plantuml/runnables.scm`                     |
| Preview tasks       | `preview/`, built into `languages/plantuml/tasks.json` |

### Grammar

PlantUML has many diagram types, each with its own syntax. Rather than modelling all of them, the grammar reads each line as a sequence of tokens: keywords, names, arrows, strings, stereotypes, colours… A few constructs get their own node: diagrams, `{ }` blocks, notes, title lines and preprocessor directives. The grammar accepts any character, so syntax it does not know gets less colour instead of breaking the rest of the file.

### Preview

The preview tasks run your local PlantUML: diagrams never leave your machine. Previews are written to `~/.cache/zed-plantuml/`, never into your project, and opened with the Zed CLI.

- **Preview** renders a PNG, shown by Zed's image viewer.
- **Live Preview** renders an SVG, because Zed's image viewer does not reload images, while its SVG preview follows the file. A background process renders the diagram again whenever the file changes. It stops when Zed exits, when the file is deleted, or with **Stop Live Preview**.

Zed draws SVG files differently from browsers, so each SVG is adjusted:

- fonts that are not installed (PlantUML's default, Verdana, often is not) are replaced by the font the system uses in their place, otherwise Zed may draw the text with a symbol font;
- the background, which PlantUML sets with CSS that Zed ignores, is painted with a rectangle.

## Develop

1. Clone this repository.
2. In Zed, run `zed: install dev extension` and select the repository folder.
3. After a change, click **Rebuild** on the extension in the extensions page.

### Preview tasks

The scripts are in `preview/`: `common.sh` holds the shared functions, and each task has its own script. Zed needs each task as a single command in `languages/plantuml/tasks.json`, so after a change, rebuild that file with [Node.js](https://nodejs.org):

```sh
node preview/build.mjs
```

The scripts run with `/bin/sh`, so they must be POSIX. Zed replaces its variables in the command before the shell runs it, and the build checks the two rules this implies: use no `ZED_` variable other than `ZED_FILE` and `ZED_STEM`, and no `${name:-default}` (use `first_non_empty`).

### Grammar

With the [tree-sitter CLI](https://tree-sitter.github.io/tree-sitter/creating-parsers/1-getting-started.html) (version 0.25), in `grammar/`:

```sh
tree-sitter generate                                 # after editing grammar.js
tree-sitter test                                     # runs test/corpus/
tree-sitter query queries/highlights.scm file.puml   # shows the highlighting of a file
```

Commit the generated `src/` folder: Zed compiles it, and does not run the generator. Zed builds the grammar from a commit of this repository: once the grammar change is pushed, set `rev` in `extension.toml` to its commit.
