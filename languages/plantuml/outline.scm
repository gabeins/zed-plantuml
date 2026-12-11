; Diagrams, and the elements they declare (`class Car`, `entity client`…).
(diagram
  (start_tag) @context
  name: (diagram_name)? @name) @item

(statement
  .
  (element_keyword) @context
  .
  [(identifier) (string)] @name) @item
