import test from 'node:test';
import assert from 'node:assert/strict';
import { savePlayerSession, getRoomPlayerId, lastSession, clearRoomPlayerId } from '../src/lib/utils/playerSession.ts';

test.beforeEach(() => {
  const values = {};
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: Object.assign(values, {
    getItem: key => values[key] ?? null,
    setItem: (key, value) => { values[key] = value; },
    removeItem: key => { delete values[key]; },
  }) });
});

test('leaving an older room preserves other sessions and preferences', () => {
  localStorage.setItem('theme', 'dark');
  localStorage.setItem('user_age', '25-34');
  savePlayerSession('A', 'one', '001122');
  savePlayerSession('B', 'two', '222333');
  assert.equal(getRoomPlayerId('A'), 'one');
  clearRoomPlayerId('A');
  assert.deepEqual(lastSession(), { roomId: 'B', code: '222333' });
  assert.equal(getRoomPlayerId('A'), null);
  clearRoomPlayerId('B');
  assert.equal(lastSession(), null);
  assert.equal(localStorage.getItem('user_age'), '25-34');
  assert.equal(localStorage.getItem('theme'), 'dark');
});

test('sessions saved before the upgrade can resume', () => {
  localStorage.setItem('playerId', 'one');
  localStorage.setItem('room_old_playerId', 'one');
  assert.deepEqual(lastSession(), { roomId: 'old', code: null });
});
