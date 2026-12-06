from contextlib import redirect_stdout
from datetime import datetime, timezone
import importlib.util
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError, URLError

from PIL import Image

spec = importlib.util.spec_from_file_location(
    'refresh_instagram', Path(__file__).resolve().parents[1] / 'scripts/refresh-instagram.py'
)
feed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(feed)


def posts(count=7):
    return [
        {'url': f'https://www.instagram.com/p/post{i}/?igsh=tracking', 'image': f'{i}.jpg', 'alt': f'Photo {i}'}
        for i in range(count)
    ]


def jpeg():
    data = io.BytesIO()
    Image.new('RGB', (100, 100), 'green').save(data, 'JPEG')
    return data.getvalue()


class RefreshTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.output = Path(directory.name) / 'instagram.json'
        self.original = b'{"updatedAt":"original","posts":[]}\n'
        self.output.write_bytes(self.original)

    def test_publishes_decoded_images_and_canonical_links_in_order(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        manifest = json.loads(self.output.read_text())
        self.assertEqual([post['url'] for post in manifest['posts']], [
            f'https://www.instagram.com/p/post{i}/' for i in range(7)
        ])
        for post in manifest['posts']:
            path = self.output.parent / post['image']
            self.assertEqual(path.stem, feed.sha256(path.read_bytes()).hexdigest())
            with Image.open(path) as stored:
                stored.load()
                self.assertEqual(stored.format, 'JPEG')
        self.assertEqual(manifest['posts'][0]['alt'], 'Photo 0')
        self.assertEqual(len(list((self.output.parent / 'instagram-media').iterdir())), 1)

    def test_empty_or_short_feed_preserves_previous_bytes(self):
        for count in (0, 1, 5):
            with self.subTest(count=count), self.assertRaises(feed.RefreshError):
                feed.refresh(posts(count), lambda _: jpeg(), self.output)
            self.assertEqual(self.output.read_bytes(), self.original)
            self.assertFalse((self.output.parent / 'instagram-media').exists())

    def test_invalid_and_unavailable_images_preserve_previous_gallery(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        manifest = self.output.read_bytes()
        files = set(self.output.parent.rglob('*.jpg'))

        def failed_image(name):
            if name == '0.jpg':
                raise feed.RefreshError('Meta media: HTTP 404')
            return b'<html>HTTP 200 but no image</html>'

        with self.assertRaises(feed.RefreshError):
            feed.refresh(posts(), failed_image, self.output)
        self.assertEqual(self.output.read_bytes(), manifest)
        self.assertEqual(set(self.output.parent.rglob('*.jpg')), files)

    def test_skips_broken_images_when_six_still_work(self):
        feed.refresh(posts(), lambda name: b'broken' if name == '1.jpg' else jpeg(), self.output)
        records = json.loads(self.output.read_text())['posts']
        self.assertEqual([post['alt'] for post in records], ['Photo 0', 'Photo 2', 'Photo 3', 'Photo 4', 'Photo 5', 'Photo 6'])

    def test_unchanged_feed_preserves_timestamp_and_bytes(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        before = self.output.read_bytes()
        with patch.object(feed, 'atomic_write') as write:
            feed.refresh(posts(), lambda _: jpeg(), self.output)
        write.assert_not_called()
        self.assertEqual(self.output.read_bytes(), before)

    def test_duplicate_and_non_instagram_links_are_rejected(self):
        invalid = [{'url': 'https://www.instagram.com.example.test/p/fake/', 'image': 'x.jpg'}]
        reader = Mock(return_value=jpeg())
        feed.refresh(invalid + posts(6) + posts(6), reader, self.output)
        self.assertEqual(reader.call_count, 6)

    def test_failed_manifest_replace_leaves_previous_snapshot(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        previous = self.output.read_bytes()
        changed = posts()
        changed[0]['alt'] = 'Updated caption'
        with patch.object(feed.os, 'replace', side_effect=OSError), self.assertRaises(OSError):
            feed.refresh(changed, lambda _: jpeg(), self.output)
        self.assertEqual(self.output.read_bytes(), previous)

    def test_meta_network_and_http_errors_are_sanitized_and_keep_data(self):
        for error in (URLError('secret-url'), HTTPError('https://example.com/secret-url', 403, 'secret', {}, None)):
            with self.subTest(error=type(error)), patch.object(feed, 'build_opener') as opener:
                opener.return_value.open.side_effect = error
                with patch.dict(feed.os.environ, {'META_INSTAGRAM_TOKEN': 'secret-token', 'META_INSTAGRAM_API_VERSION': 'v27.0'}):
                    with patch('sys.argv', ['refresh', '--output', str(self.output)]), self.assertRaises(SystemExit) as result:
                        feed.main()
                self.assertIn('keeping previous data', str(result.exception))
                self.assertNotIn('secret', str(result.exception))
                self.assertEqual(self.output.read_bytes(), self.original)
                opener.return_value.open.assert_called_once()

    def test_wrong_account_is_rejected_before_loading_media(self):
        with patch.object(feed, 'graph', return_value={'username': 'other', 'user_id': '123'}) as graph:
            with self.assertRaises(feed.RefreshError):
                list(feed.meta_posts('token', 'v27.0'))
        graph.assert_called_once()

    def test_meta_maps_carousel_and_reel_preview_to_real_permalink(self):
        response = {'data': [
            {'media_type': 'CAROUSEL_ALBUM', 'permalink': 'album', 'media_url': 'cover', 'caption': 'Album'},
            {'media_type': 'VIDEO', 'permalink': 'reel', 'media_url': 'video', 'thumbnail_url': 'preview'},
        ]}
        with patch.object(feed, 'graph', side_effect=[{'username': 'timberstore.sk', 'user_id': '123'}, response]):
            items = list(feed.meta_posts('token', 'v27.0'))
        self.assertEqual([(post['url'], post['image']) for post in items], [('album', 'cover'), ('reel', 'preview')])

    def test_local_import_rejects_path_traversal(self):
        with self.assertRaises(feed.RefreshError):
            feed.read_local_image(self.output.parent, '../private.jpg')

    def test_checked_in_snapshot_passes(self):
        root = Path(__file__).resolve().parents[1]
        snapshot = root / feed.SNAPSHOT
        self.assertGreaterEqual(feed.check_snapshot(snapshot), 6)

    def test_snapshot_rejects_missing_files_and_tampered_images(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        self.assertEqual(feed.check_snapshot(self.output), 7)
        path = next(self.output.parent.rglob('*.jpg'))
        path.write_bytes(b'changed')
        with self.assertRaises(feed.RefreshError):
            feed.check_snapshot(self.output)
        path.unlink()
        with self.assertRaises(feed.RefreshError):
            feed.check_snapshot(self.output)

    def test_snapshot_rejects_duplicate_permalinks(self):
        feed.refresh(posts(), lambda _: jpeg(), self.output)
        manifest = json.loads(self.output.read_text())
        manifest['posts'][1]['url'] = manifest['posts'][0]['url']
        self.output.write_text(json.dumps(manifest))
        with self.assertRaises(feed.RefreshError):
            feed.check_snapshot(self.output)

    def test_legacy_production_manifest_cannot_be_refreshed(self):
        with patch.object(feed, 'LEGACY', self.output), patch('sys.argv', ['refresh', '--output', str(self.output)]):
            with self.assertRaisesRegex(SystemExit, 'legacy production manifest is read-only'):
                feed.main()
        self.assertEqual(self.output.read_bytes(), self.original)

    def test_monitor_reports_validity_and_warns_near_expiry(self):
        now = datetime(2026, 12, 6, 12, tzinfo=timezone.utc)
        for expires, warning in [('2027-01-01T12:00:00Z', False), ('2026-12-20T12:00:00Z', True)]:
            with self.subTest(expires=expires), patch.object(feed, 'meta_posts', return_value=iter(posts())):
                log = io.StringIO()
                step_output = self.output.with_name('github-output')
                step_output.write_text('')
                with redirect_stdout(log), patch.dict(feed.os.environ, {'GITHUB_OUTPUT': str(step_output)}):
                    feed.monitor('private-token', 'v27.0', expires, now)
                self.assertEqual(step_output.read_text(), f'renewal_due={str(warning).lower()}\n')
                self.assertIn('account and media are reachable', log.getvalue())
                self.assertEqual('::warning::' in log.getvalue(), warning)
                self.assertNotIn('private-token', log.getvalue())

    def test_monitor_rejects_missing_invalid_and_expired_metadata(self):
        now = datetime(2026, 12, 6, 12, tzinfo=timezone.utc)
        for expires in ('', 'private-value', '2026-12-06T12:00:00Z'):
            with self.subTest(expires=expires), patch.object(feed, 'meta_posts', return_value=iter(posts())):
                with redirect_stdout(io.StringIO()), self.assertRaises(feed.RefreshError) as result:
                    feed.monitor('private-token', 'v27.0', expires, now)
                self.assertNotIn('private', str(result.exception))

    def test_monitor_declines_empty_media_list(self):
        with patch.object(feed, 'meta_posts', return_value=iter(())):
            with self.assertRaisesRegex(feed.RefreshError, 'no supported media'):
                feed.monitor('private-token', 'v27.0', '2027-01-01T12:00:00Z',
                             datetime(2026, 12, 6, tzinfo=timezone.utc))

    def test_monitor_cli_cannot_write_snapshot_and_sanitizes_api_failure(self):
        env = {'META_INSTAGRAM_TOKEN': 'private-token', 'META_INSTAGRAM_API_VERSION': 'v27.0',
               'META_INSTAGRAM_TOKEN_EXPIRES_AT': '2027-01-01T12:00:00Z'}
        with patch.dict(feed.os.environ, env), patch('sys.argv', ['refresh', '--monitor', '--output', str(self.output)]):
            with patch.object(feed, 'meta_posts', return_value=iter(posts())), patch.object(feed, 'refresh') as refresh:
                with patch.object(feed, 'datetime', wraps=datetime) as clock, redirect_stdout(io.StringIO()):
                    clock.now.return_value = datetime(2026, 12, 6, tzinfo=timezone.utc)
                    feed.main()
                refresh.assert_not_called()
            with patch.object(feed, 'build_opener') as opener:
                opener.return_value.open.side_effect = URLError('private-url')
                with self.assertRaises(SystemExit) as result:
                    feed.main()
            self.assertIn('Meta API: network or invalid response', str(result.exception))
            self.assertNotIn('private', str(result.exception))
            self.assertEqual(self.output.read_bytes(), self.original)
