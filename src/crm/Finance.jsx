/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import { supabase } from './supabase';
import { newId } from './store';
import { invoiceTotals, isOverdue, money, today, VAT_RATE, ymd } from './calc';
import { Badge, btn, btnGhost, card, Empty, Field, inputCls, nameOf, PageTitle, table, tbody, thead, TONE_OF } from './ui';

const nextNumber = (invoices) =>
  'INV-' + String(Math.max(0, ...invoices.map((i) => parseInt(i.number.replace(/\D/g, '')) || 0)) + 1).padStart(4, '0');

const CLIENT_ON_INVOICE = ['company', 'contact', 'address', 'email', 'phone', 'vatNo'];

export function Invoices({ data, upsert, remove }) {
  const [form, setForm] = useState(null);
  const [filter, setFilter] = useState('all');
  const [busy, setBusy] = useState(null);
  const client = (id) => data.clients.find((c) => c.id === id) || {};

  const snapshotFor = (inv) => ({
    business: data.settings,
    client: Object.fromEntries(CLIENT_ON_INVOICE.map((k) => [k, client(inv.clientId)[k] || ''])),
  });

  const blank = () => ({
    id: newId(), number: nextNumber(data.invoices), clientId: '', date: today(), dueDate: ymd(new Date(Date.now() + 30 * 864e5)),
    status: 'draft', paidDate: '', vatRate: VAT_RATE, notes: '', items: [{ desc: '', qty: 1, price: 0 }],
  });

  const setItem = (idx, k, v) => setForm({ ...form, items: form.items.map((it, i) => (i === idx ? { ...it, [k]: v } : it)) });

  const save = async (e) => {
    e.preventDefault();
    const items = form.items.filter((i) => i.desc || Number(i.price)).map((i) => ({ desc: i.desc, qty: Number(i.qty) || 0, price: Number(i.price) || 0 }));
    if (await upsert('invoices', { ...form, items })) setForm(null);
  };

  const openPdf = async (inv) => {
    const tab = window.open('', '_blank'); // open now, before any await, so popup blockers allow it
    try {
      let url;
      if (inv.pdfPath) {
        const { data: signed, error } = await supabase.storage.from('invoices').createSignedUrl(inv.pdfPath, 300);
        if (error) throw error;
        url = signed.signedUrl;
      } else {
        const { invoicePdfBlob } = await import('./pdf');
        url = URL.createObjectURL(await invoicePdfBlob(inv, inv.snapshot || snapshotFor(inv), inv.status === 'draft'));
      }
      tab.location.href = url;
    } catch (e) {
      tab?.close();
      alert('Could not open the PDF: ' + e.message);
    }
  };

  // Issue = freeze client/business details, archive the PDF (storage allows no overwrite or delete),
  // then flip to "sent". The database refuses any later edit except payment status.
  const issue = async (inv) => {
    if (!data.settings.bank && !confirm('Your banking details are empty (Settings). Issue anyway?')) return;
    if (!confirm(`Issue ${inv.number}? It will be locked: no edits or deletion, only marking it paid.`)) return;
    setBusy(inv.id);
    try {
      const snapshot = snapshotFor(inv);
      const { invoicePdfBlob } = await import('./pdf');
      const blob = await invoicePdfBlob(inv, snapshot, false);
      const pdfPath = `${inv.number.replace(/[^\w-]/g, '_')}_${Date.now()}.pdf`;
      const { error } = await supabase.storage.from('invoices').upload(pdfPath, blob, { contentType: 'application/pdf', upsert: false });
      if (error) throw error;
      await upsert('invoices', { ...inv, status: 'sent', snapshot, pdfPath });
    } catch (e) {
      alert('Could not issue the invoice: ' + e.message);
    } finally {
      setBusy(null);
    }
  };

  const setPaid = (inv, paid) => upsert('invoices', { ...inv, status: paid ? 'paid' : 'sent', paidDate: paid ? today() : '' });

  const shown = data.invoices
    .filter((i) => filter === 'all' || (filter === 'overdue' ? isOverdue(i) : i.status === filter))
    .sort((a, b) => b.number.localeCompare(a.number, undefined, { numeric: true }));

  if (!data.clients.length) return <div className={card}>Add a client first, then you can create invoices.</div>;

  return (
    <>
      <PageTitle
        sub="Drafts can be edited. Issued invoices are locked and their PDF is archived."
        actions={
          <div className="flex gap-2">
            <select className={inputCls + ' w-auto'} value={filter} onChange={(e) => setFilter(e.target.value)}>
              {['all', 'draft', 'sent', 'overdue', 'paid'].map((f) => <option key={f}>{f}</option>)}
            </select>
            <button className={btn} onClick={() => setForm(blank())}>New invoice</button>
          </div>
        }
      >
        Invoices
      </PageTitle>

      {form && (
        <form onSubmit={save} className={card + ' space-y-6'}>
          <div className="grid gap-4 sm:grid-cols-4">
            <Field label="Invoice #" required value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
            <Field label="Client" required value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}
              options={data.clients.map((c) => [c.id, c.company])} />
            <Field label="Date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            <Field label="Due date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </div>

          <div className="space-y-3">
            {form.items.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 items-end gap-2">
                <Field className="col-span-12 sm:col-span-6" label="Description" value={it.desc} onChange={(e) => setItem(idx, 'desc', e.target.value)} />
                <Field className="col-span-3 sm:col-span-2" label="Qty" type="number" min="0" step="any" value={it.qty} onChange={(e) => setItem(idx, 'qty', e.target.value)} />
                <Field className="col-span-5 sm:col-span-2" label="Price (excl. VAT)" type="number" min="0" step="0.01" value={it.price} onChange={(e) => setItem(idx, 'price', e.target.value)} />
                <div className="col-span-4 flex items-center justify-between gap-2 pb-2 sm:col-span-2">
                  <span className="text-sm text-white">{money((Number(it.qty) || 0) * (Number(it.price) || 0))}</span>
                  <button type="button" className="text-steel hover:text-white" aria-label="Remove line"
                    onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })}>✕</button>
                </div>
              </div>
            ))}
            <button type="button" className={btnGhost} onClick={() => setForm({ ...form, items: [...form.items, { desc: '', qty: 1, price: 0 }] })}>Add line</button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Notes (shown on invoice)" type="textarea" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            <div className="space-y-1 self-end text-sm text-ash sm:text-right">
              <p>Subtotal {money(invoiceTotals(form).subtotal)}</p>
              <label className="block">
                <input type="checkbox" className="mr-2 accent-white" checked={form.vatRate > 0}
                  onChange={(e) => setForm({ ...form, vatRate: e.target.checked ? VAT_RATE : 0 })} />
                VAT 15% {money(invoiceTotals(form).vat)}
              </label>
              <p className="text-2xl font-semibold text-white">{money(invoiceTotals(form).total)}</p>
            </div>
          </div>

          <div className="flex gap-3">
            <button className={btn}>Save draft</button>
            <button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      <div className={card + ' overflow-x-auto'}>
        <table className={table}>
          <thead className={thead}>
            <tr><th>#</th><th>Client</th><th>Date</th><th>Due</th><th className="text-right">Total</th><th>Status</th><th>Issued</th><th /></tr>
          </thead>
          <tbody className={tbody}>
            {shown.map((i) => (
              <tr key={i.id}>
                <td className="font-medium text-white">{i.number}</td>
                <td>{client(i.clientId).company}</td>
                <td className="whitespace-nowrap">{i.date}</td>
                <td className={`whitespace-nowrap ${isOverdue(i) ? 'font-medium text-rose-300' : ''}`}>{i.dueDate}</td>
                <td className="whitespace-nowrap text-right text-white">{money(invoiceTotals(i).total)}</td>
                <td>
                  <Badge tone={TONE_OF[isOverdue(i) ? 'overdue' : i.status]}>{isOverdue(i) ? 'overdue' : i.status}</Badge>
                  {i.paidDate && <p className="mt-1 text-xs text-steel">{i.paidDate}</p>}
                </td>
                <td className="whitespace-nowrap text-xs">
                  {i.issuedAt && <>{ymd(new Date(i.issuedAt))}<br /><span className="text-steel">{nameOf(data.profiles, i.issuedBy)}</span></>}
                </td>
                <td className="whitespace-nowrap text-right">
                  <div className="flex justify-end gap-2">
                    <button className={btnGhost} onClick={() => openPdf(i)}>{i.status === 'draft' ? 'Preview' : 'PDF'}</button>
                    {i.status === 'draft' ? (
                      <>
                        <button className={btnGhost} onClick={() => setForm(i)}>Edit</button>
                        <button className={btn + ' py-1.5'} disabled={busy === i.id} onClick={() => issue(i)}>{busy === i.id ? 'Issuing…' : 'Issue'}</button>
                        <button className={btnGhost} onClick={() => confirm(`Delete draft ${i.number}?`) && remove('invoices', i.id)}>Delete</button>
                      </>
                    ) : (
                      <button className={btnGhost} onClick={() => setPaid(i, i.status !== 'paid')}>{i.status === 'paid' ? 'Mark unpaid' : 'Mark paid'}</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown.length === 0 && <Empty>No invoices.</Empty>}
      </div>
    </>
  );
}

export function Expenses({ data, upsert, remove }) {
  const blank = () => ({ id: newId(), date: today(), description: '', amount: '' });
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const total = data.expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const save = async (e) => {
    e.preventDefault();
    if (await upsert('expenses', { ...form, amount: Number(form.amount) })) setForm(blank());
  };

  return (
    <>
      <PageTitle sub={`Total recorded: ${money(total)}`}>Expenses</PageTitle>
      <form onSubmit={save} className={card + ' grid items-end gap-4 sm:grid-cols-4'}>
        <Field label="Date" type="date" required value={form.date} onChange={set('date')} />
        <Field className="sm:col-span-2" label="Description" required value={form.description} onChange={set('description')} />
        <Field label="Amount (R)" type="number" min="0" step="0.01" required value={form.amount} onChange={set('amount')} />
        <button className={btn + ' sm:w-fit'}>{data.expenses.some((x) => x.id === form.id) ? 'Update' : 'Add'} expense</button>
      </form>
      <div className={card + ' overflow-x-auto'}>
        <table className={table}>
          <thead className={thead}><tr><th>Date</th><th>Description</th><th>By</th><th className="text-right">Amount</th><th /></tr></thead>
          <tbody className={tbody}>
            {[...data.expenses].sort((a, b) => b.date.localeCompare(a.date)).map((x) => (
              <tr key={x.id}>
                <td className="whitespace-nowrap">{x.date}</td>
                <td className="text-white">{x.description}</td>
                <td>{nameOf(data.profiles, x.createdBy)}</td>
                <td className="text-right text-white">{money(x.amount)}</td>
                <td className="whitespace-nowrap text-right">
                  <button className={btnGhost} onClick={() => setForm(x)}>Edit</button>{' '}
                  <button className={btnGhost} onClick={() => confirm('Delete this expense?') && remove('expenses', x.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.expenses.length === 0 && <Empty>No expenses yet.</Empty>}
      </div>
    </>
  );
}

const OLD_LOCAL_KEY = 'vision-sprint-crm-v1';

export function Settings({ data, setSettings, exportJson, importJson, importData }) {
  const [s, setS] = useState(data.settings);
  const set = (k) => (e) => setS({ ...s, [k]: e.target.value });
  let oldLocal = null;
  try {
    oldLocal = JSON.parse(localStorage.getItem(OLD_LOCAL_KEY));
  } catch { /* storage blocked or empty */ }

  return (
    <>
      <PageTitle sub="Business details printed on invoices, and data backups.">Settings</PageTitle>
      <form className={card + ' grid gap-4 sm:grid-cols-2'} onSubmit={async (e) => { e.preventDefault(); if (await setSettings(s)) alert('Saved'); }}>
        <Field label="Business name" value={s.name || ''} onChange={set('name')} />
        <Field label="VAT number" value={s.vatNo || ''} onChange={set('vatNo')} />
        <Field label="Email" type="email" value={s.email || ''} onChange={set('email')} />
        <Field label="Phone" value={s.phone || ''} onChange={set('phone')} />
        <Field label="Address" type="textarea" value={s.address || ''} onChange={set('address')} />
        <Field label="Banking details" type="textarea" value={s.bank || ''} onChange={set('bank')} />
        <button className={btn + ' sm:w-fit'}>Save settings</button>
      </form>
      <div className={card + ' space-y-4'}>
        <h2 className="text-sm font-medium">Backup & import</h2>
        <p className="text-sm text-ash">Import merges records by ID: matching ones are updated, nothing is deleted. Use it for the leads file from your spreadsheet.</p>
        <div className="flex flex-wrap gap-2">
          <button className={btn} onClick={exportJson}>Export backup</button>
          <label className={btnGhost + ' cursor-pointer py-2'}>
            Import file
            <input type="file" accept="application/json" className="hidden" onChange={(e) => { if (e.target.files[0]) importJson(e.target.files[0]); e.target.value = ''; }} />
          </label>
          {oldLocal && (
            <button className={btnGhost + ' py-2'} onClick={async () => {
              if (!confirm('Copy the data saved in this browser (from before the CRM went online) into the database?')) return;
              await importData(oldLocal);
              if (confirm('Done. Remove the old browser copy now?')) localStorage.removeItem(OLD_LOCAL_KEY);
            }}>
              Import data saved in this browser
            </button>
          )}
        </div>
      </div>
    </>
  );
}
