import { useEffect, useState } from 'react';
import {
  average, collection, getAggregateFromServer, getCountFromServer,
  getDocs, limit, onSnapshot, orderBy, query, startAfter, where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

const events = collection(db, 'user_analytics');

// Skip an entire group with a field-value cursor, including legacy labels
// that are no longer emitted by the current client.
async function distribution(field: string) {
  const groups: Record<string, number> = Object.create(null);
  const first = query(events, orderBy(field), limit(1));
  let page = await getDocs(first);
  while (!page.empty) {
    const value = page.docs[0].get(field);
    const [size, next] = await Promise.all([
      getCountFromServer(query(events, where(field, '==', value))),
      getDocs(query(first, startAfter(value))),
    ]);
    groups[String(value)] = size.data().count;
    page = next;
  }
  return groups;
}

async function summarize() {
  const [summary, widths, heights, ageRanges, deviceTypes, osList, browsers] = await Promise.all([
    getCountFromServer(query(events, orderBy('timestamp'))),
    getAggregateFromServer(events, { width: average('screenWidth') }),
    getAggregateFromServer(events, { height: average('screenHeight') }),
    distribution('ageRange'), distribution('deviceType'), distribution('os'), distribution('browser'),
  ]);
  const total = summary.data().count;
  const { width } = widths.data();
  const { height } = heights.data();
  return total ? {
    total, ageRanges, deviceTypes, osList, browsers,
    avgScreenWidth: Math.round(width ?? 0),
    avgScreenHeight: Math.round(height ?? 0),
  } : null;
}

export function useUserAnalytics(enabled: boolean) {
  const [stats, setStats] = useState<Awaited<ReturnType<typeof summarize>>>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    let running = false;
    let dirty = false;
    function fail() {
      if (active) {
        setError(true);
        setLoading(false);
      }
    }
    // Keep at most one summary in flight, even during a burst of visits.
    async function update() {
      dirty = false;
      running = true;
      try {
        const result = await summarize();
        if (active) {
          setStats(result);
          setError(false);
          setLoading(false);
        }
      } catch {
        fail();
      } finally {
        if (active && dirty) timer = setTimeout(update, 1000);
        else running = false;
      }
    }
    const stop = onSnapshot(query(events, orderBy('timestamp', 'desc'), limit(1)), () => {
      if (running) dirty = true;
      else void update();
    }, fail);
    return () => { active = false; clearTimeout(timer); stop(); };
  }, [enabled]);

  return { stats, loading, error };
}
