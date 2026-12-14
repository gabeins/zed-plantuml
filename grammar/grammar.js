/**
 * @file A forgiving PlantUML grammar, made for syntax highlighting.
 *
 * PlantUML has many diagram types, each with its own syntax. Rather than
 * modelling all of them, this grammar reads every line as a sequence of tokens:
 * keywords, names, arrows, strings, stereotypes, colours… A few constructs get
 * their own node, because they change how a line is read: diagrams, `{ }`
 * blocks, notes, title lines and preprocessor directives.
 *
 * Any character is accepted (see `symbol`), so syntax the grammar does not know
 * gets less colour instead of breaking the rest of the file.
 */

/** Words that declare an element: the name that follows is a type. */
const ELEMENT_KEYWORDS = [
  'abstract', 'actor', 'agent', 'annotation', 'archimate', 'artifact',
  'boundary', 'card', 'circle', 'class', 'cloud', 'collections', 'component',
  'control', 'database', 'diamond', 'entity', 'enum', 'exception', 'file',
  'folder', 'frame', 'hexagon', 'interface', 'json', 'label', 'map',
  'metaclass', 'namespace', 'node', 'object', 'package', 'participant',
  'person', 'process', 'protocol', 'queue', 'rectangle', 'record', 'stack',
  'state', 'storage', 'struct', 'usecase',
];

/** Other keywords, from all diagram types. */
const KEYWORDS = [
  'activate', 'alt', 'as', 'autoactivate', 'autonumber', 'backward', 'bottom',
  'break', 'case', 'create', 'critical', 'deactivate', 'destroy', 'detach',
  'direction', 'else', 'elseif', 'end', 'endfork', 'endif', 'endsplit',
  'endswitch', 'endwhile', 'fork', 'group', 'hide', 'if', 'is', 'kill', 'left',
  'link', 'loop', 'newpage', 'of', 'on', 'opt', 'over', 'par', 'partition',
  'ref', 'remove', 'repeat', 'restore', 'return', 'right', 'scale', 'show',
  'skinparam', 'split', 'start', 'stop', 'switch', 'then', 'to', 'together',
  'top', 'while',
];

/** Keywords followed by free text: `title My diagram`. */
const TEXT_KEYWORDS = ['title', 'header', 'footer', 'caption', 'legend', 'mainframe'];

/** The pattern of arrows and links: `->`, `<|--`, `o--`, `-[#red]->`, `}|..||{`… */
const ARROW = arrowPattern();

module.exports = grammar({
  name: 'plantuml',

  // Spaces and comments may appear anywhere. Newlines may not: they end lines.
  extras: $ => [/[ \t\r\f ﻿]/, $.comment, $.block_comment],

  // Keywords are matched as whole words, so `classes` is not `class` + `es`.
  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat(choice($.diagram, $._line)),

    // `@startuml` … `@enduml`, and the other diagram types (`@startmindmap`…).
    // The end tag is optional, so that a file being written still parses.
    diagram: $ => prec.right(seq(
      $.start_tag,
      optional(field('name', $.diagram_name)),
      repeat($._line),
      optional($.end_tag),
    )),

    start_tag: _ => token(prec(2, /@start[a-zA-Z]*/)),
    end_tag: _ => token(prec(2, /@end[a-zA-Z]*/)),
    diagram_name: _ => restOfLine(),

    // ---------------------------------------------------------------- Lines

    _line: $ => choice(
      $._newline,
      $.preprocessor,
      $.text_statement,
      $.note,
      $.statement,
    ),

    _newline: _ => /\n/,

    // `!include file.puml`, `!theme plain`, `!define NAME`, `!$count = 1`…
    preprocessor: $ => seq(
      field('directive', $.directive),
      optional(field('arguments', $.directive_arguments)),
      $._newline,
    ),
    directive: _ => token(prec(1, /![a-zA-Z_$][a-zA-Z0-9_$]*/)),
    directive_arguments: _ => restOfLine(),

    // `title My diagram`, `footer Page 1`…
    text_statement: $ => seq(
      field('keyword', alias(choice(...TEXT_KEYWORDS), $.keyword)),
      optional(field('text', $.text)),
      $._newline,
    ),
    text: _ => restOfLine(),

    // A note on one line, `note left of A : text`, or on several lines up to
    // `end note`, whose text is not read as tokens.
    note: $ => seq(
      alias(choice('note', 'hnote', 'rnote'), $.keyword),
      repeat($._token),
      choice(
        seq($.label, $._newline),
        seq(
          $._newline,
          repeat(choice($.note_line, $._newline)),
          alias($._end_note, $.keyword),
          $._newline,
        ),
      ),
    ),
    // A line of note text takes precedence over the tokens it contains, and the
    // end of the note over a line of text.
    note_line: _ => token(prec(4, restOfLine())),
    _end_note: _ => token(prec(5, /end ?[hr]?note/)),

    // Any other line: tokens, maybe a `: label`, maybe a `{ }` block.
    statement: $ => choice(
      seq(repeat1($._token), optional($.label), choice($._newline, $.block)),
      seq($.label, $._newline),
      $.block,
    ),

    // `class Car { … }`, `package Garage { … }`, `skinparam class { … }`…
    block: $ => prec.right(seq(
      '{',
      repeat(choice(
        $._newline,
        $.preprocessor,
        $.note,
        alias($._statement_in_block, $.statement),
      )),
      '}',
      optional($._newline),
    )),

    // A statement inside a block. Its newline is optional, because the closing
    // `}` may follow on the same line: `{ A -> B }`.
    _statement_in_block: $ => choice(
      prec.right(seq(repeat1($._token), optional($.label), optional(choice($._newline, $.block)))),
      prec.right(seq($.label, optional($._newline))),
      $.block,
    ),

    // --------------------------------------------------------------- Tokens

    _token: $ => choice(
      $.element_keyword,
      $.keyword,
      $.call,
      $.identifier,
      $.variable,
      $.string,
      $.number,
      $.arrow,
      $.stereotype,
      $.color,
      $.tag,
      $.link,
      $.bracketed,
      $.modifier,
      $.parenthesized,
      $.punctuation,
      $.symbol,
    ),

    element_keyword: _ => choice(...ELEMENT_KEYWORDS),
    keyword: _ => choice(...KEYWORDS),

    // `Person(user, "User")`, `drive()`: a name directly followed by `(`.
    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      repeat($._token),
      ')',
    ),

    // `(yes)`, `(*)`, `(Use case)`
    parenthesized: $ => seq('(', repeat($._token), ')'),

    identifier: _ => /[\p{L}_][\p{L}\p{N}_]*/,
    variable: _ => /\$[\p{L}\p{N}_]+/, // `$name`
    string: _ => /"[^"\n]*"/,
    number: _ => /\d+(\.\d+)?%?/,
    arrow: _ => token(prec(1, ARROW)),
    stereotype: _ => /<<[^>\n]*>>/, // `<<Entity>>`
    color: _ => /#[\w:;.\/-]+/, // `#red`, `#FFAA00`, `#line.dashed`
    tag: _ => /<\/?[a-zA-Z][a-zA-Z0-9]*(:[^>\n]*)?>/, // `<b>`, `</u>`, `<color:red>`
    link: _ => /\[\[[^\]\n]*\]\]/, // `[[https://plantuml.com]]`
    bracketed: _ => /\[[^\[\]\n]*\]/, // `[Component]`, `[0..1]`
    modifier: _ => /\{(static|abstract|classifier|field|method|external)\}/, // `{static}`

    // `: text` up to the end of the line: messages, member types, actions.
    label: _ => token(prec(-1, /:[^\n]*/)),

    punctuation: _ => choice(',', ';', '='),

    // Any other character, so that no line ever fails to parse.
    symbol: _ => token(prec(-2, /[^\s\w"{}()\n]/)),

    comment: _ => token(prec(3, /'[^\n]*/)),
    block_comment: _ => token(prec(3, /\/'([^']|'+[^'\/])*'+\//)), // `/' … '/`
  },
});

/** Text from the first non-space character to the end of the line. */
function restOfLine() {
  return /[^\s][^\n]*/;
}

/**
 * Builds the pattern of arrows. An arrow is a shaft of `-`, `.`, `=` or `~`,
 * which may contain a style (`[#red]`) or a direction (`left`, `u`…), with up
 * to three head characters at each end (`<|`, `*`, `o`, `x`, `}|`…).
 * A shaft without heads needs two characters, so that `-name` is not an arrow.
 */
function arrowPattern() {
  const head = String.raw`[<>ox*+^}{|\\/#]`;
  const line = '[-.=~]';
  const style = String.raw`\[[^\]\n]*\]|left|right|up|down|le|ri|do|[lrud]`;
  const shaft = `${line}+((${style})${line}+)*`;
  const longShaft = `${line}${shaft}`;

  return new RegExp([
    `${head}{1,3}${shaft}${head}{0,3}`, // head on the left: `<--`, `<|--|>`
    `${shaft}${head}{1,3}`, // head on the right only: `->`
    longShaft, // no head: `--`, `..`
  ].join('|'));
}
