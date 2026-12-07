import contextlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('blog',Path(__file__).parents[1]/'scripts/blog.py')
blog=importlib.util.module_from_spec(spec);spec.loader.exec_module(blog)

class BlogTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory();self.root=Path(self.temp.name)
        self.content=self.root/'content';self.content.mkdir()
        self.patch=patch.object(blog,'CONTENT',self.content);self.patch.start()
        self.valid={'title':'Café & Systems','description':'A useful article','publishedAt':'2026-12-06','topic':'software-engineering','draft':True,'tags':['python']}
    def tearDown(self):
        self.patch.stop();self.temp.cleanup()
    def run_cli(self,*args):
        with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
            return blog.main(list(args))
    def source(self,meta=None,body='\n# Original body\r\n\nKeep this exactly.\n'):
        f=self.root/'source.mdx';f.write_bytes(blog.serialize(meta or self.valid,body).encode());return f
    def test_slug_matches_typescript(self):
        self.assertEqual(blog.slugify('  Café & Signals  '),'cafe-signals')
    def test_import_preserves_body_and_source(self):
        source=self.source();body=blog.read_article(source)[1]
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),0)
        target=self.content/'cafe-systems/index.mdx'
        self.assertEqual(blog.read_article(target)[1],body);self.assertTrue(source.exists())
    def test_no_overwrite(self):
        source=self.source();self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),0)
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),1)
    def test_dry_run_and_unsafe_paths(self):
        source=self.source();self.assertEqual(self.run_cli('add',str(source),'--non-interactive','--dry-run'),0)
        self.assertEqual(list(self.content.iterdir()),[])
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive','--slug','../escape'),1)
    def test_publish_unpublish_and_unknown_metadata(self):
        meta={**self.valid,'custom':{'preserved':42}};source=self.source(meta)
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),0)
        self.assertEqual(self.run_cli('publish','cafe-systems'),0)
        path=self.content/'cafe-systems/index.mdx';self.assertFalse(blog.read_article(path)[0]['draft'])
        self.assertEqual(blog.read_article(path)[0]['custom'],meta['custom'])
        self.assertEqual(self.run_cli('unpublish','cafe-systems'),0);self.assertTrue(blog.read_article(path)[0]['draft'])
    def test_malformed_yaml_invalid_encoding_and_types(self):
        source=self.root/'bad.mdx';source.write_text('---\ntitle: [broken\n---\nbody')
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),1)
        source.write_bytes(b'\xff');self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),1)
        for extra in [{'draft':'false'},{'publishedAt':'2026-02-31'},{'seriesOrder':True},{'tags':'python'},{'title':''},{'topic':'none'},{'canonicalUrl':'javascript:alert(1)'},{'cover':'/missing.png'},{'updatedAt':'2026-12-01'}]:
            self.assertTrue(blog.validate({**self.valid,**extra},directory=self.content))
    def test_selected_assets_and_missing_assets(self):
        source=self.source(body="import a from './assets/figure.svg';\n\n# Body\n")
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),1)
        asset=self.root/'a.svg';asset.write_text('<svg/>')
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive','--asset',f'{asset}=assets/figure.svg'),0)
        self.assertTrue((self.content/'cafe-systems/assets/figure.svg').exists())
    def test_asset_traversal_and_symlink(self):
        source=self.source();asset=self.root/'a.svg';asset.write_text('<svg/>')
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive','--asset',f'{asset}=../outside.svg'),1)
        (self.content/'escape').symlink_to(self.root,target_is_directory=True)
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive','--slug','escape'),1)
    def test_commands_and_new(self):
        self.assertEqual(self.run_cli('new','--non-interactive','--title','New note','--description','Description','--topic','mathematics'),0)
        for command in [('validate',),('topics',),('tags',),('list',),('list','--drafts')]:
            self.assertEqual(self.run_cli(*command),0)
    def test_date_and_nonmapping_metadata(self):
        source=self.root/'bad.mdx';source.write_text('---\n- list\n---\ntext')
        self.assertEqual(self.run_cli('add',str(source),'--non-interactive'),1)
        with self.assertRaises(blog.ContentError):blog.date_value(None)

if __name__=='__main__':unittest.main()
