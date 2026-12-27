import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { fetchCms } from '../content/fetch-cms.ts';

async function answers(statuses, attempts) {
  let calls = 0;
  const server = createServer((_, response) => { response.statusCode = statuses[calls++]; response.end(); });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const response = await fetchCms(new URL(`http://127.0.0.1:${server.address().port}`), attempts, 1);
  server.closeAllConnections();
  server.close();
  return [response.status, calls];
}

test('waits while the CMS restarts', async () => assert.deepEqual(await answers([502, 503, 200], 5), [200, 3]));
test('gives up after the last attempt', async () => assert.deepEqual(await answers([503, 503], 2), [503, 2]));
test('does not repeat a request the CMS refused', async () => assert.deepEqual(await answers([404], 5), [404, 1]));
test('reports a CMS that never answers', () => assert.rejects(fetchCms(new URL('http://127.0.0.1:1'), 2, 1)));
