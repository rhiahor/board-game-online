import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function load(session) {
  const snapshot = { exists: () => true, get: key => session[key], data: () => session };
  const firestore = {
    serverTimestamp: () => 'now', Timestamp: { fromDate: date => date },
    getDoc: async () => ({ exists: () => true, data: () => ({ timeLimit: 5 }) }),
    runTransaction: (_, fn) => fn({ get: async () => snapshot, update: (_, v) => Object.assign(session, v) }),
  };
  const imports = {
    'firebase/firestore': firestore, './config': {}, './questionPool': { createQuestionPool() {} },
    './refs': { gameSessionRef() {}, roomRef() {} },
  };
  const source = readFileSync(new URL('../src/lib/firebase/ito.ts', import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  });
  const actions = {};
  new Function('require', 'exports', outputText)(key => imports[key] ?? {}, actions);
  return actions;
}

test('a phone waking up late cannot pull a new level back', async () => {
  const session = { phase: 'writing', currentLevel: 2, revealedNumbers: [] };
  const stale = { phase: 'reveal', currentLevel: 1, revealedNumbers: [5, 9] };
  const { updateSessionPhase, startVotingPhase } = load(session);
  await updateSessionPhase('s', stale, 'levelComplete');
  assert.equal(await startVotingPhase('s', 'r', stale), true);
  assert.equal(await startVotingPhase('s', 'r', { phase: 'writing', currentLevel: 1 }), true);
  assert.deepEqual(session, { phase: 'writing', currentLevel: 2, revealedNumbers: [] });
});

test('an earlier reveal cannot skip the current one, and the current one still advances', async () => {
  const session = { phase: 'reveal', currentLevel: 1, revealedNumbers: [5, 9] };
  const { startVotingPhase } = load(session);
  await startVotingPhase('s', 'r', { ...session, revealedNumbers: [5] });
  assert.equal(session.phase, 'reveal');
  await startVotingPhase('s', 'r', { ...session });
  assert.equal(session.phase, 'voting');
  const { phaseEndTime } = session;
  await startVotingPhase('s', 'r', { phase: 'reveal', currentLevel: 1, revealedNumbers: [5, 9] });
  assert.equal(session.phaseEndTime, phaseEndTime, 'a second client must not restart the timer');
});
