# PlantUML for Zed

An extension that adds PlantUML support for Zed.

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

## Diagram preview

Click the run button next to `@startuml`, or run the `Preview UML diagram` task. The file is saved, rendered locally and opened as a PNG in a Zed tab. Run `task: rerun` after an edit to refresh it.

This needs macOS or Linux, with [`plantuml`](https://plantuml.com/download) and the `zed` command on your `PATH`. Images are written to the temp folder.

## Acknowledgments

- Tree-sitter grammar by Szeliga: [tree-sitter-plantuml](https://github.com/Szeliga/tree-sitter-plantuml)
