; Show a "run" button in the gutter next to every `@start…` line.
; Clicking it offers the preview tasks, which have the tag `plantuml-preview`
; (see preview/build.mjs).
(
  (start_tag) @run
  (#set! tag plantuml-preview)
)
