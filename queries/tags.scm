(macro_statement
  name: (identifier) @name) @definition.macro

(block_statement
  name: (identifier) @name) @definition.function

(set_statement
  name: (identifier) @name) @definition.constant

(set_block_statement
  name: (identifier) @name) @definition.constant

(import_statement
  alias: (identifier) @name) @definition.module

(fn_call
  fn_name: (identifier) @name) @reference.call

(fn_call
  fn_name: (attribute
    attribute: (identifier) @name)) @reference.call

(extends_statement
  template: (lit_string (string_content) @name)) @reference.module

(extends_statement
  template: (conditional_expression
    consequence: (lit_string (string_content) @name))) @reference.module

(extends_statement
  template: (conditional_expression
    alternative: (lit_string (string_content) @name))) @reference.module

(include_statement
  template: (lit_string (string_content) @name)) @reference.module

(include_statement
  template: (conditional_expression
    consequence: (lit_string (string_content) @name))) @reference.module

(include_statement
  template: (conditional_expression
    alternative: (lit_string (string_content) @name))) @reference.module

(import_statement
  template: (lit_string (string_content) @name)) @reference.module

(import_statement
  template: (conditional_expression
    consequence: (lit_string (string_content) @name))) @reference.module

(import_statement
  template: (conditional_expression
    alternative: (lit_string (string_content) @name))) @reference.module

(from_import_statement
  template: (lit_string (string_content) @name)) @reference.module

(from_import_statement
  template: (conditional_expression
    consequence: (lit_string (string_content) @name))) @reference.module

(from_import_statement
  template: (conditional_expression
    alternative: (lit_string (string_content) @name))) @reference.module

; `include` takes a list of names and renders the first that exists.
(include_statement
  template: [
    (list (lit_string (string_content) @name))
    (tuple (lit_string (string_content) @name))
  ]) @reference.module
