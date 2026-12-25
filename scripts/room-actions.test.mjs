import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { ITO_GAME_ID, PLAYABLE_GAME_IDS } from '../src/constants/ito.ts';

// In-memory Firestore transaction double. Reads see committed documents only.
// Serial execution represents the state seen after Firestore retries a conflict.
function fixture() {
  const docs = new Map([
    ['room', { hostId: 'a', currentPlayers: 3, maxPlayers: 6, status: 'waiting', hostSeenAt: { toMillis: () => 1 } }],
    ['game', { name: 'Ito', maxPlayer: 8, minPlayer: 2 }],
    ['session', { roomId: 'r', phase: 'finished' }],
    ...['a','b','c'].map(id => [id, { isHost: id === 'a', isReady: true }]),
  ]);
  const ref = id => ({ id });
  const snapshot = r => ({
    id: r.id, ref: r, get: key => docs.get(r.id)?.[key], exists: () => docs.has(r.id),
  });
  const firestore = {
    orderBy() {}, query() {}, deleteField: () => undefined,
    serverTimestamp: () => ({ toMillis: () => Date.now() }),
    getDocs: async () => ({ docs: ['a','b','c'].filter(id => docs.has(id)).map(id => snapshot(ref(id))) }),
    async runTransaction(_, fn) {
      const writes = [];
      await fn({
        get: async r => snapshot(r),
        update: (r, values) => writes.push(() => Object.assign(docs.get(r.id), values)),
        delete: r => writes.push(() => docs.delete(r.id)),
      });
      writes.forEach(write => write());
    },
  };
  const imports = {
    'firebase/firestore': firestore, './config': {}, '@/constants/ito': { PLAYABLE_GAME_IDS },
    './refs': {
      gameRef: () => ref('game'), gameSessionRef: () => ref('session'),
      roomRef: () => ref('room'), roomPlayerRef: (_, id) => ref(id), roomPlayersRef() {},
    },
  };
  const source = readFileSync(new URL('../src/lib/firebase/roomActions.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const actions = {};
  new Function('require', 'exports', outputText)(key => imports[key], actions);
  return { docs, ...actions };
}

test('fresh heartbeat prevents takeover and stale handoff cannot create two hosts', async () => {
  const { docs, heartbeat, transferHost } = fixture();
  await heartbeat('r', 'a');
  await assert.rejects(transferHost('r', 'a', 'b', 'b'));
  await transferHost('r', 'a', 'a', 'b');
  await assert.rejects(transferHost('r', 'a', 'a', 'c'));
  assert.equal(docs.get('room').hostId, 'b');
  assert.deepEqual(['a','b','c'].filter(id => docs.get(id).isHost), ['b']);
});

test('a member can take over after timeout and leave without duplicating host or count', async () => {
  const { docs, transferHost, removeMember } = fixture();
  await transferHost('r', 'a', 'c', 'c');
  await assert.rejects(removeMember('r', 'c', 'a'));
  await removeMember('r', 'c', 'c');
  await removeMember('r', 'c', 'c');
  assert.equal(docs.get('room').currentPlayers, 2);
  assert.equal(docs.get('room').hostId, 'a');
  assert.equal(docs.get('a').isHost, true);
});

test('only the current host can reopen a finished session, preserving members', async () => {
  const { docs, reopenRoom } = fixture();
  const room = docs.get('room');
  Object.assign(room, { status: 'playing', gameSessionId: 's', gameId: ITO_GAME_ID });
  const play = (actor = 'a') => reopenRoom('r', 's', actor, ITO_GAME_ID);
  await assert.rejects(play('b'));
  docs.get('session').phase = 'voting';
  await assert.rejects(play());
  docs.get('session').phase = 'finished';
  await play();
  assert.equal(room.status, 'waiting');
  assert.equal(room.gameSessionId, undefined);
  assert.equal(room.currentPlayers, 3);
  for (const id of ['a','b','c']) assert.equal(docs.get(id).isReady, false);
  await assert.rejects(play());
});

test('recent presence blocks takeover and host departure prefers an online successor', async () => {
  const { docs, transferHost, removeMember } = fixture();
  docs.get('a').lastSeenAt = { toMillis: () => Date.now() };
  docs.get('b').lastSeenAt = { toMillis: () => 1 };
  docs.get('c').lastSeenAt = { toMillis: () => Date.now() };
  await assert.rejects(transferHost('r','a','c','c'));
  await assert.rejects(transferHost('r','a','a','b'));
  await removeMember('r','a','a');
  assert.equal(docs.get('room').hostId, 'c');
});
