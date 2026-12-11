; General rules first: later, more specific patterns take precedence.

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

; Diagram boundaries
(start_tag) @keyword
(end_tag) @keyword
(diagram_name) @title

(keyword) @keyword
(element_keyword) @keyword

; `title …`, `header …`, `legend …`
(text_statement text: (text) @title)

; Notes
(note_line) @comment.doc

; Preprocessor
(directive) @preproc
(directive_arguments) @string
((preprocessor
  directive: (directive) @_directive
  arguments: (directive_arguments) @link_uri)
  (#match? @_directive "^!(include|includeurl|includesub|import|theme)$"))

; Members inside `{ }` blocks.
(block
  (statement
    (identifier) @property))

; Elements: the name after `class`, `entity`, `participant`…, and after `as`.
(statement
  (element_keyword)
  .
  [(identifier) (string)] @type)

; `abstract class Name`: the engine does not retry the rule above on the 2nd keyword.
(statement
  (element_keyword)
  .
  (element_keyword)
  .
  [(identifier) (string)] @type)

(statement
  (keyword) @_as
  .
  (identifier) @type
  (#eq? @_as "as"))

; Elements on both sides of an arrow.
(statement
  (identifier) @type
  .
  [(arrow) (string)])

(statement
  (arrow)
  .
  (identifier) @type)

(statement
  (arrow)
  .
  (string)
  .
  (identifier) @type)

; `skinparam name value`
(statement
  (keyword) @_skinparam
  .
  (identifier) @property
  (#eq? @_skinparam "skinparam"))

; Calls: `Person(…)`, `drive()`
(call name: (identifier) @function)
