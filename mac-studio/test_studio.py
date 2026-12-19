import http.client
import json
import threading
import unittest
from unittest.mock import patch

from studio import HOST, LIVE, ENDPOINT, make_server


class StudioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = make_server(0)
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, method='POST', path=ENDPOINT, **kwargs):
        conn = http.client.HTTPConnection(HOST, self.server.server_port, timeout=3)
        headers = {'Content-Type': 'application/json', 'Origin': LIVE, 'X-IW-Pair': self.server.key}
        headers.update(kwargs.get('headers', {}))
        body = kwargs.get('body', dict(seed=0, shape='portrait', prompt='Horse in profile'))
        conn.request(method, path, json.dumps(body), headers)
        res = conn.getresponse()
        data = res.read()
        conn.close()
        return res.status, res.headers, data

    def test_session(self):
        path = '/api/local-session'
        self.assertEqual(self.request('GET', path)[0], 403)
        self.assertEqual(self.request('OPTIONS', path)[0], 403)
        status, headers, key = self.request('GET', path, headers={
            'Sec-Fetch-Site': 'same-origin', 'X-IW-Session': '1', 'Origin': 'http://' + self.server.host})
        self.assertEqual(status, 200)
        self.assertIsNone(headers.get('Access-Control-Allow-Origin'))
        self.assertEqual(key.decode(), self.server.key)
        self.assertEqual(self.request('GET', '/')[0], 200)
        self.assertEqual(self.request('GET', '/../mac-studio/studio.py')[0], 404)

    @patch('studio.generate', return_value=b'png')
    def test_pairing(self, generate):
        for headers in [{'Origin': 'null'}, {'Origin': LIVE + '.example'}, {'Host': 'example'},
                        {'X-IW-Pair': 'bad'}, {'X-IW-Pair': ''}]:
            self.assertEqual(self.request(headers=headers)[0], 403)
        self.assertEqual(self.request(path='/api/generate')[0], 403)
        generate.assert_not_called()
        self.assertEqual(self.request('OPTIONS')[1]['Access-Control-Allow-Origin'], LIVE)
        self.assertEqual(self.request()[2], b'png')
        self.assertEqual(self.request(headers={'Origin': 'http://' + self.server.host})[0], 200)

    @patch('studio.generate')
    def test_invalid_or_busy(self, generate):
        for extra in [dict(seed=True), dict(seed=-1), dict(seed=2**32), dict(shape='big'),
                      dict(prompt=' '), dict(prompt='a'*721), dict(image='ref'), dict(notes='private')]:
            job = dict(seed=99, shape='square', prompt='marble')
            job.update(extra)
            self.assertEqual(self.request(body=job)[0], 400)
        with self.server.busy:
            self.assertEqual(self.request()[0], 409)
        generate.assert_not_called()
        generate.side_effect = OSError('private')
        self.assertEqual(self.request()[0], 503)
        self.assertFalse(self.server.busy.locked())
