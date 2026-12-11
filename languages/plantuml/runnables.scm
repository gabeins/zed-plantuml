; Show a "run" button in the gutter next to every `@startuml`.
; Clicking it offers the tasks tagged `plantuml-preview` (see tasks.json).
(
  (diagram
    "@startuml" @run)
  (#set! tag plantuml-preview)
)
