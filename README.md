# tree-sitter-jinja2

[![CI](https://github.com/grammar-grove/tree-sitter-jinja2/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-jinja2/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for Jinja2, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [Goldziher/tree-sitter-jinja2](https://github.com/Goldziher/tree-sitter-jinja2). Upstream changes are
merged in by hand; the [polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

The grammar parses expressions and the built-in statements, which nest. Any other tag, extension tags included, is a
flat `jinja_expression` node whose arguments are not parsed. A built-in statement that is never closed is an error.

## Known limitations

Both are settings of the environment that renders a template, which the template's text does not determine:

- Line statements and line comments (`line_statement_prefix`, `line_comment_prefix`) are read as text.
- Custom delimiters are not recognized.

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

Upstream's work is under the [Apache License 2.0](LICENSE-Apache-2.0), with upstream's authorship retained; our changes
are under the [MIT License](LICENSE). [NOTICE](NOTICE) lists the modified files.
