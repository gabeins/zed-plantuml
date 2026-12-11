; Show a "run" button in the gutter next to every `@start…` line.
; Clicking it offers the tasks tagged `plantuml-preview` (see tasks.json).
(
  (start_tag) @run
  (#set! tag plantuml-preview)
)
