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

(include_statement
  template: (lit_string (string_content) @name)) @reference.module

(import_statement
  template: (lit_string (string_content) @name)) @reference.module

(from_import_statement
  template: (lit_string (string_content) @name)) @reference.module
