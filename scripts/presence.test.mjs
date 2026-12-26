import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import * as presence from '../src/lib/utils/presence.ts';
import { ITO_GAME_ID } from '../src/constants/ito.ts';

test('brief reloads stay online, reconnecting precedes offline', () => {
  assert.deepEqual([0, 14999, 15000, 29999, 30000].map(presence.presenceAt),
    ['online', 'online', 'reconnecting', 'reconnecting', 'offline']);
  assert.equal(presence.presenceLabel({ isOnline: false, absentMs: 125999 }), 'ออฟไลน์ · 02:05');
  assert.equal(presence.presenceLabel({ isOnline: false, absentMs: 2 * 3600_000 }), 'ออฟไลน์ · 2 ชั่วโมง');
  assert.equal(presence.presenceLabel({ isOnline: false, absentMs: 2533.5 * 60_000 }), 'ออฟไลน์ · 1 วัน');
});

test('a room is abandoned only when every other player is long gone', () => {
  const gone = { id: 'b', absentMs: presence.ABANDONED_AFTER_MS };
  const me = { id: 'a', absentMs: 0 };
  assert.equal(presence.isAbandoned([me, gone], 'a'), true);
  assert.equal(presence.isAbandoned([me, gone, { id: 'c', absentMs: gone.absentMs - 1 }], 'a'), false);
  assert.equal(presence.isAbandoned([me], 'a'), false);
});

test('announce each transition once and combine departure with succession', () => {
  const a = { id: 'a', name: 'A', isHost: true, isOnline: true };
  const b = { id: 'b', name: 'B', isOnline: true };
  const lost = { ...a, isOnline: false };
  const diff = (prev, next) => presence.changes(prev, next, 'b');
  assert.deepEqual(diff([], [a,b]), []);
  assert.deepEqual(diff([a,b], [lost,b]), ['A ขาดการเชื่อมต่อ']);
  assert.deepEqual(diff([lost,b], [lost,b]), []);
  assert.deepEqual(diff([lost,b], [a,b]), ['A กลับมาแล้ว']);
  assert.deepEqual(diff([a,b], [{ ...b, isHost: true }]), ['A ออกจากห้องแล้ว', 'คุณ เป็นหัวห้องคนใหม่']);
});

// Firestore double with separate session paths and deferred atomic writes.
function room() {
  const stamp = ms => ({ toMillis: () => ms });
  const data = new Map([
    ['room', { hostId: 'a', gameSessionId: 'old', status: 'playing', currentPlayers: 3, gameId: ITO_GAME_ID }],
    ['old', { roomId: 'r', currentLevel: 1, totalLevels: 3, status: 'playing', phase: 'voting', hearts: 2, currentRound: 1 }],
    ['game', { minPlayer: 2 }],
  ]);
  for (const [i,id] of ['a','b','c'].entries()) {
    data.set(id, { lastSeenAt: stamp(id === 'c' ? 1000 : 121000), isReady: true });
    data.set('old/' + id + '_0', { playerId: id, number: i + 1, answer: id, isRevealed: false });
  }
  const ref = path => ({ path, id: path.split('/').pop() });
  const update = (r,v) => Object.assign(data.get(r.path), v);
  const firestore = {
    updateDoc: update, serverTimestamp: () => stamp(121000), deleteField: () => undefined,
    collection: () => null, doc: () => ref('new'),
    async runTransaction(_, fn) {
      const writes = [];
      await fn({
        get: async r => ({ ...r, ref: r, exists: () => data.has(r.path),
          get: k => data.get(r.path)?.[k], data: () => data.get(r.path) }),
        update: (r,v) => writes.push(() => update(r,v)),
        set: (r,v) => writes.push(() => data.set(r.path,v)),
        delete: r => writes.push(() => data.delete(r.path)),
      });
      writes.forEach(write => write());
    },
  };
  const imports = {
    'firebase/firestore': firestore, './config': {}, '@/constants/ito': { ITO_GAME_ID },
    '@/lib/utils/presence': presence, '@/lib/utils/voteUtils': { createAnswerId: (id,i) => id + '_' + i },
    './refs': { roomRef: () => ref('room'), gameRef: () => ref('game'), roomPlayerRef: (_,id) => ref(id),
      gameSessionRef: ref, sessionSubdocRef: (session,_,id) => ref(session + '/' + id) },
  };
  const source = readFileSync(new URL('../src/lib/firebase/recoverIto.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const actions = {};
  new Function('require', 'exports', outputText)(key => imports[key], actions);
  return { data, remove: (host = 'a', lobby = false) => actions.recoverIto('r','old',host,['a','b','c'],'c',lobby) };
}

test('host can continue once with original cards, hearts and no stale votes', async () => {
  const {data,remove} = room();
  await assert.rejects(remove('b'));
  await remove();
  assert.equal(data.get('room').currentPlayers, 2);
  assert.equal(data.get('room').gameSessionId, 'new');
  assert.equal(data.get('new').totalRounds, 2);
  assert.equal(data.get('new').hearts, 2);
  assert.deepEqual(data.get('new/a_0'), data.get('old/a_0'));
  assert.ok(!data.has('new/c_0') && !data.has('c'));
  await assert.rejects(remove());
});

test('reconnect or insufficient players blocks continuing, lobby resets readiness', async () => {
  const {data,remove} = room();
  const old = data.get('c').lastSeenAt;
  data.get('c').lastSeenAt = { toMillis: () => 1001 };
  await assert.rejects(remove(), /2 นาที/);
  data.get('c').lastSeenAt = old;
  data.get('game').minPlayer = 3;
  await assert.rejects(remove(), /ไม่พอ/);
  await remove('a', true);
  assert.equal(data.get('room').status, 'waiting');
  assert.equal(data.get('room').gameSessionId, undefined);
  assert.equal(data.get('b').isReady, false);
});

test('if only the removed player had hidden cards, finish the level', async () => {
  const {data,remove} = room();
  for (const id of ['a','b']) data.get('old/' + id + '_0').isRevealed = true;
  await remove();
  assert.equal(data.get('new').phase, 'levelComplete');
  assert.deepEqual(data.get('new').revealedNumbers, [1,2]);
});
