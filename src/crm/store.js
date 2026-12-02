import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { fromRow, toRow } from './calc';

// UI collection -> Supabase table. Finance tables come back empty for non-execs (row level security).
const TABLES = {
  profiles: 'profiles',
  clients: 'clients',
  logs: 'outreach_logs',
  meetings: 'meetings',
  enquiries: 'enquiries',
  invoices: 'invoices',
  expenses: 'expenses',
};
const EMPTY = { ...Object.fromEntries(Object.keys(TABLES).map((k) => [k, []])), settings: {} };

export const newId = () => crypto.randomUUID();

export function useSession() {
  const [session, setSession] = useState(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return session;
}

export function useCrm() {
  const [data, setData] = useState(EMPTY);
  const [loading, setLoading] = useState(true);

  // ponytail: full reload on load/focus; switch to Supabase realtime if several people edit at once
  const reload = useCallback(async () => {
    const keys = Object.keys(TABLES);
    const [settings, ...results] = await Promise.all([
      supabase.from('settings').select('*').maybeSingle(),
      ...keys.map((k) => supabase.from(TABLES[k]).select('*')),
    ]);
    const failed = [settings, ...results].find((r) => r.error);
    if (failed) alert('Could not load CRM data: ' + failed.error.message);
    setData({
      ...Object.fromEntries(keys.map((k, i) => [k, (results[i].data || []).map(fromRow)])),
      settings: settings.data ? fromRow(settings.data) : {},
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload]);

  const fail = (error) => {
    alert(error.message);
    reload();
    return null;
  };

  // Optimistic local update, then save. Resolves to the saved record (with DB-stamped fields) or null.
  const upsert = async (col, item) => {
    const exists = data[col].some((x) => x.id === item.id);
    setData((d) => ({ ...d, [col]: exists ? d[col].map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [...d[col], item] }));
    const t = supabase.from(TABLES[col]);
    const { data: row, error } = await (exists ? t.update(toRow(item)).eq('id', item.id) : t.insert(toRow(item))).select().single();
    if (error) return fail(error);
    const saved = fromRow(row);
    setData((d) => ({ ...d, [col]: d[col].map((x) => (x.id === saved.id ? saved : x)) }));
    return saved;
  };

  const remove = async (col, id) => {
    setData((d) => ({ ...d, [col]: d[col].filter((x) => x.id !== id) }));
    const { error } = await supabase.from(TABLES[col]).delete().eq('id', id);
    if (error) fail(error);
  };

  const setSettings = async (settings) => {
    setData((d) => ({ ...d, settings }));
    const { error } = await supabase.from('settings').update(toRow({ ...settings, id: 1 })).eq('id', 1);
    if (error) fail(error);
    return !error;
  };

  const exportJson = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `vision-sprint-crm-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  // Merge a backup (or the old browser-only data) into the database. Parents first for foreign keys.
  const importData = async (d) => {
    const renameOld = ({ hasWhatsApp, ...c }) => (hasWhatsApp === undefined ? c : { ...c, hasWhatsapp: hasWhatsApp });
    for (const k of ['clients', 'invoices', 'expenses', 'logs', 'meetings']) {
      if (!Array.isArray(d[k]) || !d[k].length) continue;
      const rows = d[k].map((x) => toRow(k === 'clients' ? renameOld(x) : x));
      const { error } = await supabase.from(TABLES[k]).upsert(rows);
      if (error) return alert(`Import stopped at ${k}: ${error.message}`);
    }
    if (d.settings && Object.values(d.settings).some(Boolean)) {
      await supabase.from('settings').update(toRow({ ...d.settings, id: 1 })).eq('id', 1);
    }
    await reload();
    alert('Import complete.');
  };

  const importJson = async (file) => {
    try {
      await importData(JSON.parse(await file.text()));
    } catch (e) {
      alert('Import failed: ' + e.message);
    }
  };

  return { data, loading, reload, upsert, remove, setSettings, exportJson, importJson, importData };
}
