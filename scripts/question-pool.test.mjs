import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQuestionPool } from '../src/lib/firebase/questionPool.ts';

for (const n of [100, 10000]) {
  test(`one candidate read per warm draw with ${n} questions`, async () => {
    let scans = 0;
    let reads = 0;
    const pick = createQuestionPool(
      async () => { scans++; return Array.from({length: n}, (_, i) => String(i)); },
      async id => { reads++; return { id }; },
    );
    await Promise.all([pick(), pick()]);
    for (let i = 0; i < 100; i++) assert.ok(await pick());
    assert.equal(scans, 1);
    assert.equal(reads, 102);
  });
}

test('refreshes disabled and deleted candidates and accepts legacy questions', async () => {
  let ids = ['a'];
  const data = new Map([['a', {}], ['b', { isActive: true }]]);
  const pick = createQuestionPool(async () => ids, async id => data.get(id));
  assert.deepEqual(await pick(), {});
  ids = ['b'];
  data.set('a', { isActive: false });
  assert.equal(await pick(), data.get('b'));
  data.clear();
  ids = [];
  assert.equal(await pick(), null);
});

test('retries an empty or failed load and refreshes expired IDs', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: 1000 });
  let ids;
  const pick = createQuestionPool(async () => {
    if (!ids) throw new Error('offline');
    return ids;
  }, async id => ({ id }));
  await assert.rejects(pick, /offline/);
  ids = [];
  assert.equal(await pick(), null);
  ids = ['old'];
  assert.equal((await pick()).id, 'old');
  t.mock.timers.tick(300001);
  ids = ['new'];
  assert.equal((await pick()).id, 'new');
});
