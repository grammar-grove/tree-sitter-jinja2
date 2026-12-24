(comment) @comment

(identifier) @variable
(tag_name) @keyword

(lit_string) @string
[
  (integer)
  (float)
] @number
(bool) @boolean
(none) @constant.builtin

(attribute attribute: (identifier) @property)
(kwarg key: (identifier) @property)
(parameter_list (identifier) @variable.parameter)

(macro_statement name: (identifier) @function)
(block_statement name: (identifier) @function)
(fn_call fn_name: (identifier) @function.call)
(fn_call fn_name: (attribute attribute: (identifier) @function.method))
(filter_expression name: (identifier) @function)
(filter_call name: (identifier) @function)
(test_expression name: (identifier) @function)
(import_statement alias: (identifier) @module)

[
  "macro"
  "endmacro"
  "call"
  "endcall"
  "block"
  "endblock"
  "extends"
  "include"
  "import"
  "from"
  "as"
  "set"
  "endset"
  "for"
  "endfor"
  "if"
  "elif"
  "else"
  "endif"
  "filter"
  "endfilter"
  "with"
  "without"
  "endwith"
  "autoescape"
  "endautoescape"
  "raw"
  "context"
  "ignore"
  "missing"
  "recursive"
  "scoped"
  "required"
] @keyword

(end_raw) @keyword

[
  "and"
  "or"
  "not"
  "in"
  "is"
] @keyword.operator

[
  "+"
  "-"
  "*"
  "/"
  "//"
  "%"
  "**"
  "~"
  "=="
  "!="
  "<"
  ">"
  "<="
  ">="
  "="
  "|"
] @operator

[
  "{{"
  "}}"
  "{%"
  "%}"
] @punctuation.special

[
  "("
  ")"
  "["
  "]"
  "{"
  "}"
] @punctuation.bracket

[
  "."
  ","
  ":"
] @punctuation.delimiter
