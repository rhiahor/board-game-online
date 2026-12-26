import { useEffect, useState } from 'react';
import {
  collection, getCountFromServer,
  getDocs, limit, onSnapshot, orderBy, query, startAfter, where,
} from 'firebase/firestore';
import { db } from '@/lib/firebase/config';
import { getBrowser } from '@/lib/utils/browser';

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

// รายการเก่าบันทึกแอปอย่าง LINE เป็น Unknown จึงอ่าน userAgent ที่เก็บไว้มาแยกใหม่ (ไม่แก้ข้อมูลเดิม)
let resolved: { count: number; names: string[] } | undefined;
async function browserDistribution() {
  const { Unknown: count = 0, ...groups } = await distribution('browser');
  if (count && resolved?.count !== count) {
    const old = await getDocs(query(events, where('browser', '==', 'Unknown')));
    resolved = { count, names: old.docs.map(d => getBrowser(String(d.get('userAgent') ?? ''))) };
  }
  if (count) for (const name of resolved!.names) groups[name] = (groups[name] ?? 0) + 1;
  return groups;
}

async function summarize() {
  const [summary, ageRanges, deviceTypes, osList, browsers] = await Promise.all([
    getCountFromServer(query(events, orderBy('timestamp'))),
    distribution('ageRange'), distribution('deviceType'), distribution('os'), browserDistribution(),
  ]);
  const total = summary.data().count;
  return total ? { total, ageRanges, deviceTypes, osList, browsers } : null;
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
