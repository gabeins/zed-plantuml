; Show a "run" button in the gutter next to every `@startuml` block.
; Clicking it offers the tasks tagged `plantuml-preview` (see tasks.json).
(
  (diagram) @run
  (#set! tag plantuml-preview)
)
