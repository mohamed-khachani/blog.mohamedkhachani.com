# Content management

The Python tool performs local filesystem operations only. It never uses an API key, generates metadata with AI, deletes an original source file, or runs MDX.

## Installation

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r scripts/requirements.txt
```

## Commands

| Command | Behavior |
| --- | --- |
| `python scripts/blog.py new` | Prompt for metadata and create a draft scaffold |
| `python scripts/blog.py add file.mdx` | Import an existing UTF-8 MDX file, preserving its body |
| `python scripts/blog.py list` | Show every article and publication state |
| `python scripts/blog.py list --drafts` | Show drafts only |
| `python scripts/blog.py edit slug` | Open the file with `$EDITOR`, then validate it |
| `python scripts/blog.py publish slug` | Validate and set `draft: false` |
| `python scripts/blog.py unpublish slug` | Set `draft: true` |
| `python scripts/blog.py validate` | Validate all metadata and local imports |
| `python scripts/blog.py tags` | Show existing tags |
| `python scripts/blog.py topics` | Show available primary topics |

Set an editor with `export EDITOR="code --wait"` or another local editor. The edit command does not rewrite the file; the selected editor controls its changes.

Import prompts cover title, slug, description, topic, tags, publication status, feature status, publication date, cover and alt text, difficulty, and series/order. An existing first `#` heading supplies a title suggestion when frontmatter lacks one. Existing tags are displayed before the tag prompt. Enter accepts the displayed default; cancellation leaves no partial import.

## Automation

```bash
python scripts/blog.py add article.mdx \
  --non-interactive \
  --title "Understanding Rust Ownership" \
  --description "Ownership and borrowing with small examples." \
  --topic software-engineering \
  --tags rust,memory,systems \
  --draft --published-at 2026-12-06 --dry-run
```

`--non-interactive` disables every prompt and fails on duplicate destinations. Without it, supplied flags seed the interactive defaults. Boolean fields accept positive and negative forms: `--draft` / `--no-draft`, `--featured` / `--no-featured`, `--noindex` / `--no-noindex`. Optional field flags use kebab case: `--cover-alt`, `--series-order`, `--canonical-url`, `--updated-at`, and `--social-image`.

`--dry-run` is supported for add, new, publish, unpublish, and edit. It reports the intended change without creating directories or copying files. Non-interactive imports still require valid title, description, date, and topic; defaults never silently publish an article.

## Explicit assets

```bash
python scripts/blog.py add article.mdx \
  --asset ~/Documents/plot.svg=assets/plot.svg \
  --asset ~/Documents/appendix.pdf=assets/appendix.pdf
```

Only explicitly selected assets are copied. The source MDX should already reference their destination paths, for example `import plot from './assets/plot.svg'`. Imports with `?url` resolve to the underlying file for validation. No filesystem walk guesses what to copy. Absolute asset destinations, traversal, missing files, duplicate slugs, and destination symlinks are rejected. Existing assets require explicit overwrite confirmation in interactive mode.

## Validation and preservation

`schemas/article.schema.json` is the metadata specification; Astro uses Zod and Python uses a small validator for its supported vocabulary. Tests check field coverage, defaults, and topic enums across the implementations. Keep validation changes synchronized and add regression cases to both test suites.

Frontmatter is parsed with safe YAML loading. Unknown fields survive imports and publication changes, with a warning. Formatting and comments inside frontmatter may change when it is serialized, but the original MDX body and newline sequence are preserved. Writes replace a temporary file atomically. The source file remains untouched.

Missing local imports and Markdown image files are reported. This validator is intentionally not an MDX parser: dynamically computed asset paths and imported module behavior are checked by the Astro production build. Use `npm run test:links` after building to catch broken output URLs.
