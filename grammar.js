/**
 * @file Jinja2 grammar for tree-sitter
 * @license Apache-2.0 AND MIT
 */

// Operator precedence, loosest first, following Jinja's own parser.
const PREC = {
  or: 1,
  and: 2,
  not: 3,
  compare: 4,
  add: 5,
  concat: 6,
  multiply: 7,
  power: 8,
  unary: 11,
  filter: 10,
  postfix: 12,
};

module.exports = grammar({
  name: "jinja2",

  word: ($) => $.identifier,

  extras: ($) => [/\s/, $.comment, $._unterminated_comment],

  supertypes: ($) => [$._statement, $._operand],

  rules: {
    source_file: ($) => repeat($._node),

    _node: ($) => choice($._output, $._statement, $._text),

    _output: ($) => seq(alias($._output_start, "{{"), $._expression_list, alias($._output_end, "}}")),

    _output_start: (_) => token(/\{\{[-+]?/),
    _output_end: (_) => token(/[-+]?\}\}/),
    _tag_start: (_) => token(/\{%[-+]?/),
    _tag_end: (_) => token(/[-+]?%\}/),

    // Everything that is not Jinja. A lone `{` is text too. Text starts at a non-space: a token that could start with
    // whitespace would make the whitespace part of the tag or comment that follows it.
    _text: (_) => choice(/([^{\s]|\{[^{%#])([^{]|\{[^{%#])*/, "{"),

    // A comment may close with any number of `#`: `#}`, `##}`, ...
    comment: (_) => token(/\{#([^#]|#+[^#}])*#+\}/),

    // A comment that runs to the end of the file is one token that then lacks its `#}`. It is an error, and no later
    // `{#` rescans the rest of the file.
    _unterminated_comment: ($) => seq($._open_comment, "#}"),

    _open_comment: (_) => token(/\{#([^#]|#+[^#}])*#*/),

    // ---------------------------------------------------------------------------
    // Statements
    // ---------------------------------------------------------------------------

    _statement: ($) =>
      choice(
        $.macro_statement,
        $.call_statement,
        $.block_statement,
        $.extends_statement,
        $.include_statement,
        $.import_statement,
        $.from_import_statement,
        $.set_statement,
        $.set_block_statement,
        $.for_statement,
        $.if_statement,
        $.filter_statement,
        $.with_statement,
        $.autoescape_statement,
        $.raw_statement,
        $.jinja_expression,
      ),

    macro_statement: ($) =>
      seq(
        tag($, "macro"),
        field("name", $.identifier),
        field("parameters", $.parameter_list),
        alias($._tag_end, "%}"),
        repeat($._node),
        endTag($, "endmacro", optional($.identifier)),
      ),

    // Preferred over a tuple after `{% call`, where both could start.
    parameter_list: ($) => prec(1, seq("(", commaList(choice($.identifier, $.kwarg)), ")")),

    call_statement: ($) =>
      seq(
        tag($, "call"),
        optional(field("parameters", $.parameter_list)),
        field("call", $.fn_call),
        alias($._tag_end, "%}"),
        repeat($._node),
        endTag($, "endcall"),
      ),

    block_statement: ($) =>
      seq(
        tag($, "block"),
        field("name", $.identifier),
        optional("scoped"),
        optional("required"),
        alias($._tag_end, "%}"),
        repeat($._node),
        endTag($, "endblock", optional($.identifier)),
      ),

    extends_statement: ($) => seq(tag($, "extends"), field("template", $._expression), alias($._tag_end, "%}")),

    include_statement: ($) =>
      seq(
        tag($, "include"),
        field("template", $._expression),
        optional(seq("ignore", "missing")),
        optional($.context_modifier),
        alias($._tag_end, "%}"),
      ),

    import_statement: ($) =>
      seq(
        tag($, "import"),
        field("template", $._expression),
        "as",
        field("alias", $.identifier),
        optional($.context_modifier),
        alias($._tag_end, "%}"),
      ),

    from_import_statement: ($) =>
      seq(
        tag($, "from"),
        field("template", $._expression),
        "import",
        $.imported_name,
        repeat(seq(",", $.imported_name)),
        optional(","),
        optional($.context_modifier),
        alias($._tag_end, "%}"),
      ),

    imported_name: ($) => seq(field("name", $.identifier), optional(seq("as", field("alias", $.identifier)))),

    context_modifier: (_) => seq(choice("with", "without"), "context"),

    set_statement: ($) =>
      seq(tag($, "set"), field("name", $._target), "=", field("value", $._expression_list), alias($._tag_end, "%}")),

    set_block_statement: ($) =>
      seq(
        tag($, "set"),
        field("name", $._target),
        repeat(seq("|", $.filter_call)),
        alias($._tag_end, "%}"),
        repeat($._node),
        endTag($, "endset"),
      ),

    for_statement: ($) =>
      seq(
        tag($, "for"),
        field("target", $._target),
        "in",
        field("iterable", choice($._operand, alias($._bare_tuple, $.tuple))),
        optional(seq("if", field("condition", $._expression))),
        optional("recursive"),
        alias($._tag_end, "%}"),
        repeat(choice($._node, $.else_clause)),
        endTag($, "endfor"),
      ),

    if_statement: ($) =>
      seq(
        tag($, "if"),
        field("condition", $._expression_list),
        alias($._tag_end, "%}"),
        repeat(choice($._node, $.elif_clause, $.else_clause)),
        endTag($, "endif"),
      ),

    // The clauses are only their tag: what follows stays in the enclosing statement.
    elif_clause: ($) => seq(tag($, "elif"), field("condition", $._expression_list), alias($._tag_end, "%}")),

    else_clause: ($) => seq(tag($, "else"), alias($._tag_end, "%}")),

    filter_statement: ($) =>
      seq(
        tag($, "filter"),
        $.filter_call,
        repeat(seq("|", $.filter_call)),
        alias($._tag_end, "%}"),
        repeat($._node),
        endTag($, "endfilter"),
      ),

    filter_call: ($) => seq(field("name", $._dotted_name), optional(field("arguments", $.argument_list))),

    with_statement: ($) =>
      seq(tag($, "with"), commaList($.kwarg), alias($._tag_end, "%}"), repeat($._node), endTag($, "endwith")),

    autoescape_statement: ($) =>
      seq(tag($, "autoescape"), $._expression, alias($._tag_end, "%}"), repeat($._node), endTag($, "endautoescape")),

    raw_statement: ($) =>
      seq(tag($, "raw"), alias($._tag_end, "%}"), optional($.raw_content), alias($._end_raw, $.end_raw)),

    // `{#` is content here, not the start of a comment that could swallow the end tag.
    raw_content: (_) => repeat1(choice(/[^{\s][^{]*/, "{", token(prec(2, "{#")))),

    _end_raw: (_) => token(prec(1, /\{%[-+]?\s*endraw\s*[-+]?%\}/)),

    // Any other tag (`do`, `trans`, extension tags, unmatched end tags). Its arguments are not parsed.
    jinja_expression: ($) =>
      seq(
        alias($._tag_start, "{%"),
        optional(seq(field("name", alias($.identifier, $.tag_name)), optional($._tag_content))),
        alias($._tag_end, "%}"),
      ),

    // A string is taken whole, so that a `%}` inside one does not close the tag.
    _tag_content: (_) => {
      const string = /'([^'\\]|\\(.|\r?\n))*'|"([^"\\]|\\(.|\r?\n))*"/;
      return token(
        seq(choice(/[^%\s'"]/, string), repeat(choice(/[^%'"]/, string, seq(/%+/, choice(/[^%}'"]/, string))))),
      );
    },

    // ---------------------------------------------------------------------------
    // Expressions
    // ---------------------------------------------------------------------------

    _expression: ($) => choice($._operand, $.conditional_expression),

    _expression_list: ($) => choice($._expression, alias($._bare_tuple, $.tuple)),

    // A tuple written without parentheses: `a, b`.
    _bare_tuple: ($) => prec.right(seq($._operand, ",", optional(commaList($._operand)))),

    // What `set` and `for` assign to: a name, a namespace attribute, or several names.
    _target: ($) => choice($.identifier, alias($._namespace_target, $.attribute), alias($._target_tuple, $.tuple)),

    _namespace_target: ($) => seq(field("object", $.identifier), ".", field("attribute", $.identifier)),

    // A tuple target, with or without parentheses. Parenthesized ones nest, and `a,` is a tuple of one.
    _target_tuple: ($) =>
      choice(
        $._parenthesized_target,
        prec.right(seq($._target_item, ",", optional(seq(commaSeparated(prec.right($._target_item)), optional(","))))),
      ),

    _parenthesized_target: ($) => seq("(", commaList($._target_item), ")"),

    _target_item: ($) =>
      choice($.identifier, alias($._namespace_target, $.attribute), alias($._parenthesized_target, $.tuple)),

    _operand: ($) =>
      choice($._primary, $.unary_expression, $.binary_expression, $.filter_expression, $.test_expression),

    _primary: ($) =>
      choice(
        $._callee,
        $.list,
        $.dict,
        $.tuple,
        $.parenthesized_expression,
        $.lit_string,
        $.bool,
        $.none,
        $.integer,
        $.float,
      ),

    // What can be called: a name, or something reached from one.
    _callee: ($) => choice($.identifier, $.attribute, $.subscript, $.fn_call),

    conditional_expression: ($) =>
      prec.right(
        seq(
          field("consequence", $._operand),
          "if",
          field("condition", $._operand),
          optional(seq("else", field("alternative", $._expression))),
        ),
      ),

    unary_expression: ($) =>
      choice(
        prec.right(PREC.not, seq(field("operator", "not"), field("operand", $._operand))),
        prec(PREC.unary, seq(field("operator", choice("-", "+")), field("operand", $._operand))),
      ),

    binary_expression: ($) => {
      const table = [
        [PREC.or, "or"],
        [PREC.and, "and"],
        [PREC.compare, choice("==", "!=", "<", ">", "<=", ">=", "in", seq("not", "in"))],
        [PREC.add, choice("+", "-")],
        [PREC.concat, "~"],
        [PREC.multiply, choice("*", "/", "//", "%")],
        [PREC.power, "**"],
      ];
      return choice(
        ...table.map(([precedence, operator]) =>
          prec.left(
            precedence,
            seq(field("left", $._operand), field("operator", operator), field("right", $._operand)),
          ),
        ),
      );
    },

    filter_expression: ($) =>
      prec.left(
        PREC.filter,
        seq(
          field("value", $._operand),
          "|",
          field("name", $._dotted_name),
          optional(field("arguments", $.argument_list)),
        ),
      ),

    test_expression: ($) =>
      prec.right(
        PREC.filter,
        seq(
          field("value", $._operand),
          "is",
          optional(field("operator", "not")),
          field("name", choice($._dotted_name, $.none, $.bool)),
          optional(
            choice(
              field("arguments", $.argument_list),
              field(
                "argument",
                choice($._test_reference, $.lit_string, $.integer, $.float, $.bool, $.none, $.list, $.dict),
              ),
            ),
          ),
        ),
      ),

    _dotted_name: ($) => prec.right(seq($.identifier, repeat(seq(".", $.identifier)))),

    attribute: ($) =>
      prec(PREC.postfix, seq(field("object", $._primary), ".", field("attribute", choice($.identifier, $.integer)))),

    subscript: ($) =>
      prec(
        PREC.postfix,
        seq(
          field("object", $._primary),
          "[",
          field("index", choice($._expression, $.slice, alias($._subscript_tuple, $.tuple))),
          "]",
        ),
      ),

    // Several indexes, any of which may be a slice: `a[1:2, 3]`.
    _subscript_tuple: ($) => {
      const index = choice($._expression, $.slice);
      return seq(index, ",", commaList(index));
    },

    slice: ($) =>
      seq(
        optional(field("start", $._expression)),
        ":",
        optional(field("stop", $._expression)),
        optional(seq(":", optional(field("step", $._expression)))),
      ),

    fn_call: ($) => prec(PREC.postfix, seq(field("fn_name", $._callee), field("argument_list", $.argument_list))),

    argument_list: ($) => seq("(", commaList(choice($._expression, $.kwarg, $.splat)), ")"),

    // A test's argument written without parentheses: a literal, or a name and what is reached from it. It cannot
    // start with `(`, which opens the test's argument list.
    _test_reference: ($) =>
      choice(
        $.identifier,
        alias($._test_attribute, $.attribute),
        alias($._test_subscript, $.subscript),
        alias($._test_call, $.fn_call),
      ),

    _test_attribute: ($) =>
      prec(
        PREC.postfix,
        seq(field("object", $._test_reference), ".", field("attribute", choice($.identifier, $.integer))),
      ),

    _test_subscript: ($) =>
      prec(
        PREC.postfix,
        seq(field("object", $._test_reference), "[", field("index", choice($._expression, $.slice)), "]"),
      ),

    _test_call: ($) =>
      prec(PREC.postfix, seq(field("fn_name", $._test_reference), field("argument_list", $.argument_list))),

    splat: ($) => seq(choice("*", "**"), $._expression),

    kwarg: ($) => seq(field("key", $.identifier), "=", field("value", $._expression)),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    tuple: ($) => seq("(", optional(seq($._expression, ",", commaList($._expression))), ")"),

    list: ($) => seq("[", commaList($._expression), "]"),

    dict: ($) => seq("{", commaList($.pair), "}"),

    pair: ($) => seq(field("key", $._expression), ":", field("value", $._expression)),

    // Adjacent literals are concatenated, as in Python.
    lit_string: ($) => prec.right(repeat1($._string)),

    // The content is a node, so that a query can capture a template path without its quotes. Its precedence keeps
    // `{#` and leading spaces inside a string from being read as a comment or whitespace.
    _string: ($) =>
      choice(
        seq("'", optional(alias($._single_quoted_content, $.string_content)), token.immediate("'")),
        seq('"', optional(alias($._double_quoted_content, $.string_content)), token.immediate('"')),
      ),

    _single_quoted_content: (_) => token.immediate(prec(1, /([^'\\]|\\(.|\r?\n))+/)),
    _double_quoted_content: (_) => token.immediate(prec(1, /([^"\\]|\\(.|\r?\n))+/)),

    bool: (_) => choice("true", "false", "True", "False"),

    none: (_) => choice("none", "None"),

    identifier: (_) => /[_\p{XID_Start}]\p{XID_Continue}*/,

    // A sign directly in front of a number is part of the literal.
    integer: (_) =>
      token(seq(optional(/[+-]/), choice(repeat1(/_?[0-9]+/), /0([bB](_?[01])+|[oO](_?[0-7])+|[xX](_?[0-9a-fA-F])+)/))),

    float: (_) => {
      const digits = repeat1(/[0-9]+_?/);
      const exponent = seq(/[eE][+-]?/, digits);
      const sign = /[+-]/;

      return token(
        choice(
          seq(optional(sign), digits, ".", optional(digits), optional(exponent)),
          seq(optional(sign), optional(digits), ".", digits, optional(exponent)),
          seq(optional(sign), digits, exponent),
        ),
      );
    },
  },
});

/**
 * A comma separated list, possibly empty, with an optional trailing comma.
 *
 * @param {RuleOrLiteral} rule
 */
function commaList(rule) {
  return optional(seq(rule, repeat(seq(",", rule)), optional(",")));
}

/**
 * One or more of a rule, separated by commas.
 *
 * @param {RuleOrLiteral} rule
 */
function commaSeparated(rule) {
  return seq(rule, repeat(prec.right(seq(",", rule))));
}

/**
 * The opening of a statement: `{%` and its keyword.
 */
function tag($, keyword) {
  return seq(alias($._tag_start, "{%"), keyword);
}

/**
 * A whole closing statement, such as `{% endif %}`.
 */
function endTag($, keyword, ...rest) {
  return seq(tag($, keyword), ...rest, alias($._tag_end, "%}"));
}
