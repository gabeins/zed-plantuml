; When several patterns match the same text, Zed uses the last one: general
; patterns come first, more specific ones after.

; Tokens
; ------

(identifier) @variable
(variable) @variable.special
(number) @number
(string) @string
(label) @string
(color) @constant
(stereotype) @attribute
(modifier) @attribute
(tag) @tag
(link) @link_uri
(bracketed) @string.special
(arrow) @operator
(punctuation) @punctuation.delimiter
(symbol) @punctuation
["(" ")" "{" "}"] @punctuation.bracket

(comment) @comment
(block_comment) @comment

[
  (start_tag)
  (end_tag)
  (keyword)
  (element_keyword)
] @keyword

; Lines
; -----

(diagram_name) @title
(text_statement text: (text) @title)
(note_line) @comment.doc

(directive) @preproc
(directive_arguments) @string

; The file or theme of `!include`, `!theme`…
((preprocessor
  directive: (directive) @_directive
  arguments: (directive_arguments) @link_uri)
  (#match? @_directive "^!(include|includeurl|includesub|import|theme)$"))

; Names
; -----

; Members of a `{ }` block: `+String model`.
(block
  (statement
    (identifier) @property))

; The name of a setting: `skinparam backgroundColor …`.
(statement
  (keyword) @_skinparam
  .
  (identifier) @property
  (#eq? @_skinparam "skinparam"))

; Elements: the name after `class`, `entity`, `participant`…
(statement
  (element_keyword)
  .
  [(identifier) (string)] @type)

; …also after two keywords, as in `abstract class Name` (a pattern is not
; retried from the second keyword).
(statement
  (element_keyword)
  .
  (element_keyword)
  .
  [(identifier) (string)] @type)

; …after `as`: `participant "Web App" as App`.
(statement
  (keyword) @_as
  .
  (identifier) @type
  (#eq? @_as "as"))

; …and on each side of an arrow: `Car "1" *-- "many" Wheel`.
(statement
  (identifier) @type
  .
  [(arrow) (string)])

(statement
  (arrow)
  .
  (string)?
  .
  (identifier) @type)

; Calls: `Person(user, "User")`, `drive()`.
(call name: (identifier) @function)
