#!/usr/bin/env python3
"""Local, lossless MDX metadata management. Python 3.10+ and PyYAML."""
from __future__ import annotations
import argparse
import datetime as dt
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from urllib.parse import urlparse
try:
    import yaml
except ImportError:
    sys.exit('PyYAML is required. Run: python -m pip install -r scripts/requirements.txt')

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / 'src/content/blog'
SPEC = json.loads((ROOT / 'schemas/article.schema.json').read_text())
TOPICS = json.loads((ROOT / 'src/config/topics.json').read_text())
SLUG = re.compile(r'^[a-z0-9]+(?:-[a-z0-9]+)*$')

class ContentError(ValueError):
    pass

def slugify(value: str) -> str:
    value = unicodedata.normalize('NFKD', value).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', value).strip('-')

def destination(slug: str) -> Path:
    if not SLUG.fullmatch(slug):
        raise ContentError('Unsafe slug: use lowercase letters, digits, and single hyphens.')
    result = CONTENT / slug / 'index.mdx'
    if not result.resolve().is_relative_to(CONTENT.resolve()):
        raise ContentError('Destination escapes the content directory.')
    if result.parent.is_symlink() or result.is_symlink():
        raise ContentError('Symlink destinations are not allowed.')
    return result

def read_article(path: Path) -> tuple[dict, str]:
    if not path.is_file():
        raise ContentError(f'File not found: {path}')
    if path.suffix.lower() != '.mdx':
        raise ContentError('Only .mdx files are supported.')
    try:
        text = path.read_bytes().decode('utf-8-sig')
    except UnicodeDecodeError as error:
        raise ContentError('Article must be UTF-8 encoded.') from error
    # Preserve the body exactly, including its original newline convention.
    if not re.match(r'^---\r?\n', text):
        return {}, text
    match = re.match(r'^---\r?\n(.*?)\r?\n---(?:\r?\n|$)', text, re.S)
    if not match:
        raise ContentError(f'Unterminated frontmatter: {path}')
    try:
        metadata = yaml.safe_load(match.group(1)) or {}
    except yaml.YAMLError as error:
        raise ContentError(f'Malformed YAML in {path}: {error}') from error
    if not isinstance(metadata, dict) or not all(isinstance(k, str) for k in metadata):
        raise ContentError('Frontmatter must be a mapping with string keys.')
    return metadata, text[match.end():]

def serialize(metadata: dict, body: str) -> str:
    return '---\n' + yaml.safe_dump(metadata, sort_keys=False, allow_unicode=True).rstrip() + '\n---\n' + body

def date_value(value, name='date') -> dt.date:
    if isinstance(value, dt.datetime):
        return value.date()
    if isinstance(value, dt.date):
        return value
    if not isinstance(value, str) or not re.fullmatch(r'\d{4}-\d{2}-\d{2}', value):
        raise ContentError(f'{name} must be an ISO date (YYYY-MM-DD).')
    try:
        return dt.date.fromisoformat(value)
    except ValueError as error:
        raise ContentError(f'Invalid {name}: {value}') from error

def validate(metadata: dict, body: str = '', directory: Path | None = None, assets: dict | None = None) -> list[str]:
    errors = []
    for key in SPEC['required']:
        if key not in metadata:
            errors.append(f'Missing required field: {key}')
    for key, value in metadata.items():
        rule = SPEC['properties'].get(key)
        if rule is None:
            print(f'Warning: unsupported metadata field preserved: {key}', file=sys.stderr)
            continue
        if value is None and ('null' in rule.get('type', []) or None in rule.get('enum', [])):
            continue
        if 'enum' in rule and value not in rule['enum']:
            errors.append(f'{key}: expected one of {rule["enum"]}')
        types = rule.get('type', [])
        types = [types] if isinstance(types, str) else types
        if 'boolean' in types and type(value) is not bool:
            errors.append(f'{key} must be true or false (not text).')
        if 'string' in types and not isinstance(value, (str, dt.date)):
            errors.append(f'{key} must be a string.')
        if 'string' in types and isinstance(value, str) and len(value.strip()) < rule.get('minLength', 0):
            errors.append(f'{key} cannot be empty.')
        if 'integer' in types and (type(value) is not int or value < rule.get('minimum', 0)):
            errors.append(f'{key} must be a positive integer.')
        if rule.get('format') == 'date':
            try:
                date_value(value, key)
            except ContentError as error:
                errors.append(str(error))
        if rule.get('format') == 'uri' and (not isinstance(value, str) or urlparse(value).scheme not in {'http', 'https'} or not urlparse(value).netloc):
            errors.append(f'{key} must be an absolute HTTP(S) URL.')
        if 'array' in types and (not isinstance(value, list) or not all(isinstance(t, str) and SLUG.fullmatch(t) for t in value)):
            errors.append(f'{key} must be a list of URL-friendly strings.')
    if metadata.get('cover') and not metadata.get('coverAlt'):
        errors.append('coverAlt is required when cover is set.')
    if metadata.get('updatedAt') and metadata.get('publishedAt'):
        try:
            if date_value(metadata['updatedAt']) < date_value(metadata['publishedAt']):
                errors.append('updatedAt cannot precede publishedAt.')
        except ContentError:
            pass
    if directory:
        local_paths = re.findall(r'(?:from\s+|import\s+)[\'"](\./[^\'"]+)[\'"]', body)
        local_paths += re.findall(r'!\[[^\]]*\]\((\./[^)]+)\)', body)
        for path in local_paths:
            path = path.split('?')[0].split('#')[0]
            if not (directory / path).resolve().is_relative_to(directory.resolve()):
                errors.append(f'Asset path escapes article directory: {path}')
            elif not (directory / path).exists() and path not in (assets or {}):
                errors.append(f'Missing asset: {path}. Select it with --asset.')
        cover = metadata.get('cover')
        if isinstance(cover, str) and cover.startswith('/') and not (ROOT / 'public' / cover.lstrip('/')).is_file():
            errors.append(f'Missing public cover image: {cover}')
        elif isinstance(cover, str) and cover and not cover.startswith(('https://', 'http://', '/')):
            errors.append('Cover metadata must use a public /path or an HTTPS URL. Use Figure imports for colocated images.')
    return errors

def ask(label, default=''):
    answer = input(f'{label} [{default if default != "" else "none"}]: ').strip()
    return answer if answer else default

def confirm(label, default=True):
    answer = input(f'{label} [{"Y/n" if default else "y/N"}]: ').strip().lower()
    return default if not answer else answer in {'y', 'yes'}

def all_articles():
    return sorted(CONTENT.glob('*/index.mdx'))

def tag_names():
    return sorted({tag for path in all_articles() for tag in read_article(path)[0].get('tags', [])})

def write(path: Path, metadata: dict, body: str, dry_run=False):
    if dry_run:
        print(f'DRY RUN: would write {path}\n{yaml.safe_dump(metadata, sort_keys=False)}')
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    # Atomic replacement avoids truncation on interrupted writes.
    with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', newline='', dir=path.parent, delete=False) as handle:
        temporary = Path(handle.name)
        handle.write(serialize(metadata, body))
    try:
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)

def add(args, new=False):
    original = Path(args.file).expanduser() if not new else None
    metadata, body = read_article(original) if original else ({}, '\n## A question worth asking\n\nStart writing here.\n')
    detected = metadata.get('title') or (re.search(r'^#\s+(.+)$', body, re.M).group(1) if re.search(r'^#\s+(.+)$', body, re.M) else '')
    for key in SPEC['properties']:
        arg = getattr(args, key, None)
        if arg is not None:
            metadata[key] = arg.split(',') if key == 'tags' and arg else ([] if key == 'tags' else arg)
    interactive = not args.non_interactive
    title = metadata.get('title', detected)
    if interactive:
        print(f'Detected title: {title or "none"}')
        title = ask('Title', title)
    metadata['title'] = title
    slug = args.slug or slugify(title)
    if interactive:
        slug = ask('Slug', slug)
    path = destination(slug)
    defaults = {'description':'','topic':'software-engineering','tags':[],'draft':True,'featured':False,'publishedAt':dt.date.today().isoformat()}
    for key, default in defaults.items():
        metadata.setdefault(key, default)
    if interactive:
        metadata['description'] = ask('Description', metadata['description'])
        print('Topics: ' + ', '.join(t['id'] for t in TOPICS))
        metadata['topic'] = ask('Topic', metadata['topic'])
        print('Existing tags: ' + ', '.join(tag_names()))
        metadata['tags'] = [t.strip() for t in ask('Tags (comma-separated)', ', '.join(metadata['tags'])).split(',') if t.strip()]
        metadata['draft'] = confirm('Draft?', metadata['draft'])
        metadata['featured'] = confirm('Featured?', metadata['featured'])
        metadata['publishedAt'] = ask('Publication date', str(metadata['publishedAt']))
        for key, label in [('cover','Cover image (public path or URL)'),('coverAlt','Cover alternative text'),('difficulty','Difficulty (beginner/intermediate/advanced)'),('series','Series'),('seriesOrder','Series order')]:
            value = ask(label, str(metadata.get(key) or ''))
            metadata[key] = (int(value) if key == 'seriesOrder' and value else value or None)
    selected = {}
    for specification in args.asset or []:
        # Explicit source=relative-target allows reproducible colocation.
        source, sep, target = specification.partition('=')
        source_path = Path(source).expanduser().resolve()
        relative = Path(target if sep else f'assets/{source_path.name}')
        if relative.is_absolute() or '..' in relative.parts or relative.as_posix() == 'index.mdx':
            raise ContentError(f'Unsafe asset destination: {relative}')
        if not source_path.is_file():
            raise ContentError(f'Asset not found: {source_path}')
        if not (path.parent / relative).resolve().is_relative_to(path.parent.resolve()):
            raise ContentError('Asset destination escapes article directory.')
        selected['./' + relative.as_posix()] = source_path
    errors = validate(metadata, body, path.parent, selected)
    if errors:
        raise ContentError('\n'.join(errors))
    if path.exists():
        if not interactive or not confirm(f'{slug} exists. Explicitly overwrite?', False):
            raise ContentError('Duplicate slug: existing article was not overwritten.')
    print(f'Destination: {path}')
    if interactive and not args.dry_run and not confirm('Confirm import?'):
        print('Cancelled. No files changed.')
        return
    for relative, source in selected.items():
        target = path.parent / relative
        if target.exists() and (not interactive or not confirm(f'Overwrite asset {target}?', False)):
            raise ContentError('Existing asset was not overwritten.')
    write(path, metadata, body, args.dry_run)
    if not args.dry_run:
        for relative, source in selected.items():
            target = path.parent / relative
            target.parent.mkdir(parents=True, exist_ok=True)
            if source != target.resolve():
                shutil.copy2(source, target)
    print(f'{"Dry run complete" if args.dry_run else "Article successfully imported"}. Status: {"Draft" if metadata["draft"] else "Published"}')

def change(args):
    path = destination(args.slug)
    metadata, body = read_article(path)
    if args.command in {'publish', 'unpublish'}:
        metadata['draft'] = args.command == 'unpublish'
        errors = validate(metadata, body, path.parent)
        if errors:
            raise ContentError('\n'.join(errors))
        write(path, metadata, body, args.dry_run)
        print(f'{args.slug}: {"draft" if metadata["draft"] else "published"}')
    elif args.command == 'edit':
        editor = os.environ.get('EDITOR')
        if not editor:
            raise ContentError('Set EDITOR to your text editor, then run edit again.')
        if args.dry_run:
            print(f'DRY RUN: would open {path} in {editor}')
            return
        subprocess.run([*shlex.split(editor), str(path)], check=True)
        metadata, body = read_article(path)
        errors = validate(metadata, body, path.parent)
        if errors:
            raise ContentError('\n'.join(errors))
        print('Article validated. Unknown fields and body remain under your editor’s control.')

def parser():
    p = argparse.ArgumentParser(description=__doc__)
    commands = p.add_subparsers(dest='command', required=True)
    for name in ['new', 'add']:
        c = commands.add_parser(name)
        if name == 'add':
            c.add_argument('file')
        c.add_argument('--slug')
        for key in ['title','description','topic','tags','publishedAt','updatedAt','cover','coverAlt','difficulty','series','canonicalUrl','socialImage']:
            flag = re.sub(r'([A-Z])', r'-\1', key).lower()
            c.add_argument('--'+flag, dest=key)
        c.add_argument('--series-order', dest='seriesOrder', type=int)
        for key in ['draft','featured','noindex']:
            c.add_argument('--'+key, action=argparse.BooleanOptionalAction, default=None)
        c.add_argument('--asset', action='append', help='Explicit source path, optionally =assets/target-name')
        c.add_argument('--non-interactive', action='store_true', help='Use supplied metadata and safe defaults without prompts')
        c.add_argument('--dry-run', action='store_true')
    c = commands.add_parser('list');c.add_argument('--drafts', action='store_true')
    for name in ['edit','publish','unpublish']:
        c=commands.add_parser(name);c.add_argument('slug');c.add_argument('--dry-run',action='store_true')
    for name in ['validate','tags','topics']:
        commands.add_parser(name)
    return p

def main(argv=None):
    args = parser().parse_args(argv)
    try:
        if args.command in {'add','new'}:
            add(args, args.command=='new')
        elif args.command in {'edit','publish','unpublish'}:
            change(args)
        elif args.command == 'list':
            for path in all_articles():
                meta,_=read_article(path)
                if not args.drafts or meta.get('draft',True):
                    print(f'{path.parent.name:42} {"DRAFT" if meta.get("draft",True) else "PUBLIC":6} {meta.get("title", "Untitled")}')
        elif args.command == 'tags':
            print('\n'.join(tag_names()))
        elif args.command == 'topics':
            print('\n'.join(f'{t["id"]}: {t["description"]}' for t in TOPICS))
        elif args.command == 'validate':
            count=0;failures=[]
            for path in all_articles():
                try:
                    meta,body=read_article(path)
                    failures.extend(f'{path.parent.name}: {error}' for error in validate(meta,body,path.parent))
                    if not SLUG.fullmatch(path.parent.name):
                        failures.append(f'Unsafe article directory: {path.parent.name}')
                except ContentError as error:
                    failures.append(str(error))
                count+=1
            if failures:
                raise ContentError('\n'.join(failures))
            print(f'Validated {count} articles against the shared metadata specification.')
        return 0
    except (ContentError, OSError, ValueError, yaml.YAMLError, subprocess.CalledProcessError) as error:
        print(f'Error: {error}',file=sys.stderr)
        return 1
    except (EOFError,KeyboardInterrupt):
        print('\nCancelled. No incomplete article was written.',file=sys.stderr)
        return 130

if __name__ == '__main__':
    sys.exit(main())
