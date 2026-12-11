/**
 * A forgiving, line-based tree-sitter grammar for PlantUML, made for syntax
 * highlighting. PlantUML has many diagram types with their own syntax, so
 * instead of modelling each of them, every line is read as a statement: a
 * sequence of tokens (keywords, names, arrows, strings, stereotypes, colours…).
 * Any character is accepted, so unknown syntax never breaks the rest of the file.
 * A few constructs get their own node: diagrams, `{ }` blocks, notes, title-like
 * lines, preprocessor directives and calls.
 */

// Words that declare an element: the name that follows is highlighted as a type.
const ELEMENT_KEYWORDS = [
  'abstract', 'actor', 'agent', 'annotation', 'archimate', 'artifact',
  'boundary', 'card', 'circle', 'class', 'cloud', 'collections', 'component',
  'control', 'database', 'diamond', 'entity', 'enum', 'exception', 'file',
  'folder', 'frame', 'hexagon', 'interface', 'json', 'label', 'map',
  'metaclass', 'namespace', 'node', 'object', 'package', 'participant',
  'person', 'process', 'protocol', 'queue', 'rectangle', 'record', 'stack',
  'state', 'storage', 'struct', 'usecase',
];

// Other keywords.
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

// Lines whose rest is free text.
const TEXT_KEYWORDS = ['title', 'header', 'footer', 'caption', 'legend', 'mainframe'];

// Arrows and links: `->`, `-->`, `<|--`, `*--`, `o--`, `..>`, `-[#red]->`,
// `-left->`, `}|--||{`, `->x`…
const HEAD = '[<>ox*+^}{|\\\\/#]';
const BODY_CHAR = '[-.=~]';
const BODY = `${BODY_CHAR}+((\\[[^\\]\\n]*\\]|left|right|up|down|le|ri|do|[lrud])${BODY_CHAR}+)*`;
const ARROW = new RegExp(
  [
    `${HEAD}{1,3}${BODY}${HEAD}{0,3}`, // with a head on the left
    `${BODY}${HEAD}{1,3}`, // with a head on the right
    `${BODY_CHAR}${BODY_CHAR}+((\\[[^\\]\\n]*\\]|left|right|up|down|le|ri|do|[lrud])${BODY_CHAR}+)*`, // no head: at least 2 characters
  ].join('|'),
);

module.exports = grammar({
  name: 'plantuml',

  extras: $ => [/[ \t\r\f ﻿]/, $.comment, $.block_comment],

  word: $ => $.identifier,

  rules: {
    source_file: $ => repeat($._top_item),

    _top_item: $ => choice($.diagram, $._line),

    // `@startuml` … `@enduml` (and @startmindmap, @startgantt, …).
    diagram: $ => prec.right(seq(
      $.start_tag,
      optional(field('name', $.diagram_name)),
      repeat($._line),
      optional($.end_tag),
    )),

    start_tag: _ => token(prec(2, /@start[a-zA-Z]*/)),
    end_tag: _ => token(prec(2, /@end[a-zA-Z]*/)),
    diagram_name: _ => /[^\s][^\n]*/,

    _line: $ => choice(
      $._newline,
      $.preprocessor,
      $.text_statement,
      $.note,
      $.statement,
    ),

    _newline: _ => /\n/,

    // `!include file`, `!theme plain`, `!define X`, `!$var = 1`, `!if …`
    preprocessor: $ => seq(
      field('directive', $.directive),
      optional(field('arguments', $.directive_arguments)),
      $._newline,
    ),
    directive: _ => token(prec(1, /![a-zA-Z_$][a-zA-Z0-9_$]*/)),
    directive_arguments: _ => /[^\s][^\n]*/,

    // `title My diagram`, `header …`
    text_statement: $ => seq(
      field('keyword', alias(choice(...TEXT_KEYWORDS), $.keyword)),
      optional(field('text', $.text)),
      $._newline,
    ),
    text: _ => /[^\s][^\n]*/,

    // `note left of A : text`, or a multi-line note ended by `end note`.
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
    // Higher precedence than names, so that note text is not read as tokens;
    // `end note` has a higher one still.
    note_line: _ => token(prec(4, /[^\s][^\n]*/)),
    _end_note: _ => token(prec(5, /end ?[hr]?note/)),

    // Any other line: a sequence of tokens, optionally opening a `{ }` block.
    statement: $ => choice(
      seq(repeat1($._token), optional($.label), choice($._newline, $.block)),
      seq($.label, $._newline),
      $.block,
    ),

    block: $ => prec.right(seq(
      '{',
      repeat($._block_item),
      '}',
      optional($._newline),
    )),

    _block_item: $ => choice(
      $._newline,
      $.preprocessor,
      $.note,
      alias($._block_statement, $.statement),
    ),

    // Inside a block, the last line may be closed by `}` on the same line.
    _block_statement: $ => choice(
      prec.right(seq(repeat1($._token), optional($.label), optional(choice($._newline, $.block)))),
      prec.right(seq($.label, optional($._newline))),
      $.block,
    ),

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

    // `Person(user, "User")`, `drive()`
    call: $ => seq(
      field('name', $.identifier),
      token.immediate('('),
      repeat($._token),
      ')',
    ),

    parenthesized: $ => seq('(', repeat($._token), ')'),

    identifier: _ => /[\p{L}_][\p{L}\p{N}_]*/,
    variable: _ => /\$[\p{L}\p{N}_]+/,
    string: _ => /"[^"\n]*"/,
    number: _ => /\d+(\.\d+)?%?/,
    arrow: _ => token(prec(1, ARROW)),
    stereotype: _ => /<<[^>\n]*>>/,
    color: _ => /#[\w:;.\/-]+/,
    tag: _ => /<\/?[a-zA-Z][a-zA-Z0-9]*(:[^>\n]*)?>/,
    link: _ => /\[\[[^\]\n]*\]\]/,
    bracketed: _ => /\[[^\[\]\n]*\]/,
    modifier: _ => /\{(static|abstract|classifier|field|method|external)\}/,
    // `: text` until the end of the line (messages, member labels, actions).
    label: _ => token(prec(-1, /:[^\n]*/)),
    punctuation: _ => choice(',', ';', '='),
    // Anything else, so that no character makes the line fail to parse.
    symbol: _ => token(prec(-2, /[^\s\w"{}()\n]/)),

    comment: _ => token(prec(3, /'[^\n]*/)),
    block_comment: _ => token(prec(3, /\/'([^']|'+[^'\/])*'+\//)),
  },
});
