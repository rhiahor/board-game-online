import { useEffect, useRef, useState } from 'react';
import {
  collection, doc, getDoc, getDocs, getCountFromServer, limit, onSnapshot,
  orderBy, query, startAfter, where, type QueryDocumentSnapshot, type Timestamp,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export interface ItoGameLog {
  id: string;
  questionId: string;
  ageRange: string | null;
  number: number;
  answer: string;
  isEdited: boolean;
  previousAnswer: string | null;
  isTest: boolean;
  createdAt: Timestamp | null;
}

const history = collection(db, 'ito_game_logs');
const newest = query(history, orderBy('createdAt', 'desc'));
const pageSize = 20;

async function totals() {
  const [all, test, edited] = await Promise.all([
    getCountFromServer(newest),
    getCountFromServer(query(history, where('isTest', '==', true))),
    getCountFromServer(query(history, where('isEdited', '==', true))),
  ]);
  return { total: all.data().count, test: test.data().count, edited: edited.data().count };
}

export type LogSource = 'recent' | 'all' | 'questionId' | 'ageRange' | 'isTest' | 'isEdited' | 'createdAt' | 'number';

function historyQuery(source: Exclude<LogSource, 'recent'>, value: string | boolean, upper: string) {
  if (source === 'all') return newest;
  if (source !== 'createdAt' && source !== 'number') return query(history, where(source, '==', value));
  function bound(input: string, end: boolean) {
    if (source === 'number') return parseInt(input);
    const date = new Date(input);
    if (end) date.setHours(23, 59, 59, 999);
    else date.setHours(0, 0, 0, 0);
    return date;
  }
  return query(history,
    ...(value ? [where(source, '>=', bound(String(value), false))] : []),
    ...(upper ? [where(source, '<=', bound(upper, true))] : []),
  );
}

export function useItoGameLogs(enabled: boolean, size: number, source: LogSource, value: string | boolean, upper: string) {
  const [head, setHead] = useState<QueryDocumentSnapshot[] | null>(null);
  const [logs, setLogs] = useState<ItoGameLog[]>([]);
  const [counts, setCounts] = useState({ total: 0, test: 0, edited: 0 });
  const [counted, setCounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let request = 0;
    const fail = () => { if (active) setError(true); };
    const stop = onSnapshot(query(newest, limit(pageSize)), snapshot => {
      const id = ++request;
      setHead(snapshot.docs);
      totals().then(result => {
        if (!active || request !== id) return;
        setCounts(result);
        setCounted(true);
      }).catch(fail);
    }, fail);
    return () => { active = false; stop(); };
  }, [enabled, revision]);

  // Reuse pages only while the live boundary is unchanged. A new first page
  // can displace rows into the static tail, including rows with equal timestamps.
  const cache = useRef<{ head: QueryDocumentSnapshot[]; rows: QueryDocumentSnapshot[] } | null>(null);
  const requested = source === 'recent' ? size : 0;
  // Advanced queries are point-in-time views. Don't re-read the entire
  // filtered history every time a new answer arrives.
  const liveHead = source === 'recent' ? head : null;
  const [snapshotHead, setSnapshotHead] = useState<QueryDocumentSnapshot[] | null>(null);
  const latest = useRef(head);
  useEffect(() => { latest.current = head; }, [head]);
  useEffect(() => {
    if (!enabled || (source === 'recent' && !liveHead)) return;
    let active = true;
    const currentHead = liveHead ?? [];
    async function load() {
      let rows: QueryDocumentSnapshot[];
      if (source === 'recent') {
        rows = cache.current?.head === currentHead ? cache.current.rows : currentHead;
        if (rows.length >= pageSize && requested > rows.length) {
          const tail = await getDocs(query(newest, startAfter(rows[rows.length - 1]), limit(requested - rows.length)));
          rows = rows.concat(tail.docs);
        }
        if (active) cache.current = { head: currentHead, rows };
      } else {
        // Narrow by one indexed field before applying compound filters and
        // Thai locale sorting locally. Never subscribe to the entire history.
        const q = historyQuery(source, value, upper);
        const boundary = latest.current;
        rows = (await getDocs(q)).docs;
        if (active) setSnapshotHead(boundary);
      }
      if (active) {
        setLogs(rows.map(row => ({ ...row.data(), id: row.id } as ItoGameLog)));
        setLoading(false);
      }
    }
    const timer = setTimeout(() => {
      load().catch(() => { if (active) setError(true); });
    }, source === 'recent' ? 0 : 200);
    return () => { active = false; clearTimeout(timer); };
  }, [enabled, liveHead, requested, source, value, upper, revision]);

  return { logs, counts, counted, loading, error, refresh, stale: source !== 'recent' && snapshotHead !== head };
}

export function useItoQuestions(visible: ItoGameLog[]) {
  const [questions, setQuestions] = useState<Record<string, string>>({});
  const [all, setAll] = useState(false);
  const [failed, setFailed] = useState(false);
  const ids = JSON.stringify([...new Set(visible.map(log => log.questionId).filter(Boolean))]);
  useEffect(() => {
    let active = true;
    const missing = (JSON.parse(ids) as string[]).filter(id => !Object.hasOwn(questions, id));
    if (!missing.length) return;
    Promise.all(missing.map(id => getDoc(doc(db, 'ito_questions', id))))
      .then(rows => {
        if (active) setQuestions(prev => ({ ...prev, ...Object.fromEntries(
          rows.map(row => [row.id, row.get('questionsTH') || 'ไม่มีโจทย์'])
        ) }));
      }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [ids, questions]);

  async function loadOptions() {
    if (all) return;
    setAll(true);
    try {
      const rows = await getDocs(collection(db, 'ito_questions'));
      setQuestions(Object.fromEntries(rows.docs.map(row => [row.id, row.get('questionsTH') || 'ไม่มีโจทย์'])));
    } catch {
      setAll(false);
      setFailed(true);
    }
  }
  return { questions, loadOptions, failed };
}
