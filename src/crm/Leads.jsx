/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import { newId } from './store';
import { CLOSED, invoiceTotals, money, today, waLink, ymd } from './calc';
import { gmailReady, sendEmail } from './gmail';
import { replyTemplate } from './replyTemplate';
import {
  Avatar, Badge, btn, btnGhost, card, Empty, Field, inputCls, nameOf, OPT, PageTitle,
  table, tbody, teamOptions, thead, TONE_OF,
} from './ui';

// Three tabs, like the "Lead Research & Entry" dialog from the old Google Sheet
const leadFields = (profiles) => [
  ['1. Lead', [
    ['leadId', 'Lead ID'],
    ['company', 'Business name *', { required: true }],
    ['industry', 'Industry'],
    ['source', 'Sourced from', { suggest: OPT.source }],
    ['dateSourced', 'Date sourced', { type: 'date' }],
    ['vatNo', 'VAT number (for invoices)'],
    ['address', 'Location / address', { type: 'textarea' }],
    ['contact', 'Contact name'],
    ['role', 'Role'],
    ['hasWhatsapp', 'Has WhatsApp?', { options: OPT.yesNo }],
    ['phone', 'WhatsApp / phone', { type: 'tel' }],
    ['email', 'Email', { type: 'email' }],
  ]],
  ['2. Digital', [
    ['website', 'Has website?', { options: OPT.website }],
    ['websiteUrl', 'Website URL'],
    ['googleRank', 'Google search rank', { options: OPT.googleRank }],
    ['googleProfile', 'Google Business Profile', { options: OPT.googleProfile }],
    ['instagram', 'Instagram URL'],
    ['facebook', 'Facebook URL'],
    ['linkedin', 'LinkedIn URL'],
    ['tiktok', 'TikTok / YouTube URL'],
  ]],
  ['3. Outreach', [
    ['ownerId', 'Owner', { options: teamOptions(profiles) }],
    ['priority', 'Priority', { options: OPT.priority }],
    ['outreachChannel', 'Outreach channel', { options: OPT.channel }],
    ['outreachStatus', 'Outreach status', { options: OPT.status }],
    ['lastContacted', 'Last contacted', { type: 'date' }],
    ['nextFollowUp', 'Next follow-up', { type: 'date' }],
    ['dealValue', 'Est. deal value (R)', { type: 'number', min: 0, step: 'any' }],
    ['auditNotes', 'Audit notes', { type: 'textarea' }],
  ]],
];

const SOCIALS = ['instagram', 'facebook', 'linkedin', 'tiktok'];
const activeSocials = (c) => SOCIALS.filter((k) => c[k]).length;
export const isDue = (c) => c.nextFollowUp && c.nextFollowUp <= today() && !CLOSED.includes(c.outreachStatus);

const nextCode = (prefix, list, key, start) =>
  prefix + (Math.max(start, ...list.map((x) => parseInt(String(x[key] || '').replace(/\D/g, '')) || 0)) + 1);

const blankClient = (clients, ownerId) => ({
  ...Object.fromEntries(leadFields([]).flatMap(([, fields]) => fields.map(([k]) => [k, '']))),
  id: newId(),
  leadId: nextCode('LD-', clients, 'leadId', 1000),
  dateSourced: today(),
  ownerId,
  outreachChannel: 'Not Contacted Yet',
  outreachStatus: 'To Contact',
});

function WhatsApp({ phone, label = 'WhatsApp' }) {
  const href = waLink(phone);
  return href ? <a href={href} target="_blank" rel="noreferrer" className="whitespace-nowrap text-mint hover:underline">{label}</a> : null;
}

export function Clients({ data, upsert, remove, me, isExec }) {
  const [form, setForm] = useState(null);
  const [tab, setTab] = useState(0);
  const [logFor, setLogFor] = useState(null); // client id whose outreach is being logged
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [owner, setOwner] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const fields = leadFields(data.profiles);

  const totals = (id) => {
    const inv = data.invoices.filter((i) => i.clientId === id);
    const sum = (st) => inv.filter((i) => i.status === st).reduce((s, i) => s + invoiceTotals(i).total, 0);
    return { paid: sum('paid'), owing: sum('sent'), count: inv.length };
  };

  const shown = data.clients
    .filter((c) =>
      (!status || c.outreachStatus === status) && (!priority || c.priority === priority) &&
      (!owner || c.ownerId === (owner === 'me' ? me.id : owner)) &&
      [c.leadId, c.company, c.contact, c.email, c.phone, c.industry, c.address].join(' ').toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => String(b.leadId).localeCompare(String(a.leadId), undefined, { numeric: true }));

  const save = async (e) => {
    e.preventDefault();
    // As the sheet did: a lead saved as already contacted gets today as last contacted
    const lastContacted = form.lastContacted || (form.outreachStatus && form.outreachStatus !== 'To Contact' ? today() : '');
    if (await upsert('clients', { ...form, lastContacted, dealValue: form.dealValue === '' ? '' : Number(form.dealValue) })) setForm(null);
  };

  const open = (f) => {
    setForm(f);
    setTab(0);
    setLogFor(null);
  };

  const del = (c) => {
    if (totals(c.id).count) return alert('This client has invoices, so it can’t be deleted.');
    if (confirm(`Delete ${c.company}? Their meetings are deleted too; outreach logs are kept.`)) remove('clients', c.id);
  };

  return (
    <>
      <PageTitle sub={`${data.clients.length} leads and clients`} actions={<button className={btn} onClick={() => open(blankClient(data.clients, me.id))}>New lead</button>}>
        Leads
      </PageTitle>

      <div className="flex flex-wrap gap-2">
        <input className={inputCls + ' sm:max-w-xs'} placeholder="Search leads…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputCls + ' w-auto'} value={owner} onChange={(e) => setOwner(e.target.value)}>
          <option value="">All owners</option>
          <option value="me">My leads</option>
          {teamOptions(data.profiles).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <select className={inputCls + ' w-auto'} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>{OPT.status.map((o) => <option key={o}>{o}</option>)}
        </select>
        <select className={inputCls + ' w-auto'} value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">All priorities</option>{OPT.priority.map((o) => <option key={o}>{o}</option>)}
        </select>
      </div>

      {form && (
        // A required field on a hidden tab can't show its error, so jump to that tab first
        <form onSubmit={save} className={card + ' space-y-6'}
          onInvalidCapture={(e) => setTab(fields.findIndex(([, list]) => list.some(([k]) => k === e.target.name)))}>
          <div className="flex border-b border-graphite" role="tablist">
            {fields.map(([title], i) => (
              <button key={title} type="button" role="tab" aria-selected={tab === i} onClick={() => setTab(i)}
                className={`-mb-px flex-1 border-b-2 py-2 text-sm font-medium ${tab === i ? 'border-white text-white' : 'border-transparent text-steel hover:text-white'}`}>
                {title}
              </button>
            ))}
          </div>
          {fields.map(([title, list], i) => (
            <fieldset key={title} className={tab === i ? '' : 'hidden'}>
              <legend className="sr-only">{title}</legend>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {list.map(([k, label, extra]) => (
                  <Field key={k} className={extra?.type === 'textarea' ? 'sm:col-span-2 lg:col-span-3' : ''} label={label} name={k} value={form[k] ?? ''} onChange={set(k)} {...extra} />
                ))}
              </div>
            </fieldset>
          ))}
          <p className="text-sm text-steel">
            {activeSocials(form)} active socials
            {form.createdBy && <> · added by {nameOf(data.profiles, form.createdBy)} on {ymd(new Date(form.createdAt))}</>}
            {waLink(form.phone) && <> · <WhatsApp phone={form.phone} label="Test WhatsApp link" /></>}
          </p>
          <div className="flex flex-wrap gap-3">
            {tab < fields.length - 1 && <button type="button" className={btnGhost} onClick={() => setTab(tab + 1)}>Next</button>}
            <button className={btn}>Save lead</button>
            <button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </form>
      )}

      {logFor && <LogForm key={logFor} data={data} upsert={upsert} clientId={logFor} onDone={() => setLogFor(null)} />}

      <div className={card + ' overflow-x-auto'}>
        <table className={table}>
          <thead className={thead}>
            <tr>
              <th>Lead</th><th>Business</th><th>Contact</th><th>Owner</th><th>Priority</th><th>Status</th><th>Follow-up</th>
              <th className="text-right">Deal value</th>{isExec && <th className="text-right">Paid / owing</th>}<th />
            </tr>
          </thead>
          <tbody className={tbody}>
            {shown.map((c) => {
              const t = totals(c.id);
              const ownerP = data.profiles.find((p) => p.id === c.ownerId);
              return (
                <tr key={c.id}>
                  <td className="whitespace-nowrap text-steel">{c.leadId}</td>
                  <td>
                    <p className="font-medium text-white">{c.company}</p>
                    <p className="text-xs text-steel">{[c.industry, `${activeSocials(c)} socials`, c.website && `site: ${c.website}`].filter(Boolean).join(' · ')}</p>
                  </td>
                  <td>
                    {c.contact && <p className="text-white">{c.contact}{c.role && <span className="text-steel"> · {c.role}</span>}</p>}
                    <WhatsApp phone={c.phone} label={`WhatsApp ${c.phone}`} />
                    {c.email && <a href={`mailto:${c.email}`} className="block hover:text-white hover:underline">{c.email}</a>}
                  </td>
                  <td>{ownerP && <span className="flex items-center gap-2 whitespace-nowrap"><Avatar person={ownerP} size="h-6 w-6" />{ownerP.fullName || ownerP.email}</span>}</td>
                  <td>{c.priority && <Badge tone={TONE_OF[c.priority]}>{c.priority}</Badge>}</td>
                  <td>
                    <select className="rounded-md border border-graphite bg-void px-2 py-1 text-white" value={c.outreachStatus || ''} onChange={(e) => upsert('clients', { ...c, outreachStatus: e.target.value })}>
                      <option value="">—</option>{OPT.status.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  </td>
                  <td className={`whitespace-nowrap ${isDue(c) ? 'font-medium text-rose-300' : ''}`}>{c.nextFollowUp}</td>
                  <td className="whitespace-nowrap text-right text-white">{c.dealValue === '' ? '' : money(c.dealValue)}</td>
                  {isExec && <td className="whitespace-nowrap text-right">{money(t.paid)}<br /><span className="text-steel">{money(t.owing)}</span></td>}
                  <td className="whitespace-nowrap text-right">
                    <button className={btnGhost} onClick={() => { setForm(null); setLogFor(c.id); }}>Log</button>{' '}
                    <button className={btnGhost} onClick={() => open({ ...blankClient(data.clients, ''), ...c })}>Edit</button>{' '}
                    <button className={btnGhost} onClick={() => del(c)}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <Empty>No leads match.</Empty>}
      </div>
    </>
  );
}

// "Log Outreach" from the old sheet: saves a log entry and moves the lead's channel, status and dates along
function LogForm({ data, upsert, clientId = '', onDone }) {
  const client = (id) => data.clients.find((c) => c.id === id) || {};
  // Start from the lead's current channel and status, as the sheet's dialog did
  const forLead = (id) => {
    const c = client(id);
    return {
      clientId: id,
      channel: OPT.channel.slice(1).includes(c.outreachChannel) ? c.outreachChannel : 'WhatsApp',
      status: c.outreachStatus && c.outreachStatus !== 'To Contact' ? c.outreachStatus : 'Message Sent',
    };
  };
  const blank = () => ({ id: newId(), date: today(), notes: '', nextFollowUp: '', ...forLead(clientId) });
  const [form, setForm] = useState(blank);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const { status, ...log } = form; // status belongs to the lead, not the log row
    if (!(await upsert('logs', { ...log, logId: nextCode('OL-', data.logs, 'logId', 0) }))) return;
    const c = client(form.clientId);
    upsert('clients', {
      ...c,
      lastContacted: !c.lastContacted || form.date > c.lastContacted ? form.date : c.lastContacted,
      outreachChannel: form.channel,
      outreachStatus: status,
      nextFollowUp: form.nextFollowUp || c.nextFollowUp,
    });
    setForm(blank());
    onDone?.();
  };

  return (
    <form onSubmit={save} className={card + ' grid gap-4 sm:grid-cols-2 lg:grid-cols-5'}>
      {clientId && <h2 className="text-sm font-medium sm:col-span-2 lg:col-span-5">Log outreach: {client(clientId).company} <span className="text-steel">{client(clientId).leadId}</span></h2>}
      <Field label="Date" type="date" required value={form.date} onChange={set('date')} />
      {!clientId && (
        <Field label="Lead / business" required value={form.clientId} onChange={(e) => setForm({ ...form, ...forLead(e.target.value) })}
          options={data.clients.map((c) => [c.id, `${c.leadId} · ${c.company}`])} />
      )}
      <Field label="Channel used" required options={OPT.channel.slice(1)} value={form.channel} onChange={set('channel')} />
      <Field label="Updated status" required options={OPT.status} value={form.status} onChange={set('status')} />
      <Field label="Next follow-up" type="date" value={form.nextFollowUp} onChange={set('nextFollowUp')} />
      <Field className="sm:col-span-2 lg:col-span-5" label="Outcome / notes" type="textarea" required value={form.notes} onChange={set('notes')}
        placeholder="e.g. Sent Loom audit on WhatsApp; asked to follow up Thursday" />
      <div className="flex flex-wrap gap-3 sm:col-span-2 lg:col-span-5">
        <button className={btn}>Save interaction</button>
        {onDone && <button type="button" className={btnGhost} onClick={onDone}>Cancel</button>}
      </div>
    </form>
  );
}

export function Outreach({ data, upsert, remove }) {
  const client = (id) => data.clients.find((c) => c.id === id) || {};

  if (!data.clients.length) return <div className={card}>Add a lead first, then you can log outreach.</div>;

  return (
    <>
      <PageTitle sub="Every message, call and DM, and who sent it.">Outreach</PageTitle>
      <LogForm data={data} upsert={upsert} />
      <div className={card + ' overflow-x-auto'}>
        <table className={table}>
          <thead className={thead}>
            <tr><th>Log</th><th>Date</th><th>Business</th><th>Channel</th><th>Outcome / notes</th><th>Next follow-up</th><th>By</th><th /></tr>
          </thead>
          <tbody className={tbody}>
            {[...data.logs].sort((a, b) => b.date.localeCompare(a.date)).map((l) => (
              <tr key={l.id}>
                <td className="text-steel">{l.logId}</td>
                <td className="whitespace-nowrap">{l.date}</td>
                <td className="text-white">{client(l.clientId).company || '(deleted)'} <span className="text-steel">{client(l.clientId).leadId}</span></td>
                <td>{l.channel}</td>
                <td className="whitespace-pre-line">{l.notes}</td>
                <td className="whitespace-nowrap">{l.nextFollowUp}</td>
                <td className="whitespace-nowrap">{nameOf(data.profiles, l.createdBy)}</td>
                <td className="text-right"><button className={btnGhost} onClick={() => confirm('Delete this log entry?') && remove('logs', l.id)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.logs.length === 0 && <Empty>No outreach logged yet.</Empty>}
      </div>
    </>
  );
}

export function Enquiries({ data, upsert, me }) {
  const [view, setView] = useState('new');
  const [reply, setReply] = useState(null); // { id, to, subject, body, sending }
  const shown = data.enquiries
    .filter((q) => view === 'all' || q.status === view)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const convert = async (q) => {
    const received = ymd(new Date(q.createdAt));
    const client = {
      ...blankClient(data.clients, me.id),
      company: q.company || q.name, contact: q.name, email: q.email, phone: q.phone,
      source: 'Website', dateSourced: received, priority: 'Warm',
      auditNotes: `Website enquiry, ${received}\nProject: ${q.projectType || '—'}\nBudget: ${q.budget || '—'}\nTimeline: ${q.timeline || '—'}\n\n${q.message}`,
    };
    const saved = await upsert('clients', client);
    if (saved) await upsert('enquiries', { ...q, status: 'converted', clientId: saved.id, handledBy: me.id });
  };

  const setStatus = (q, status) => upsert('enquiries', { ...q, status, handledBy: me.id });

  const send = async (e, q) => {
    e.preventDefault();
    setReply({ ...reply, sending: true });
    try {
      await sendEmail(reply);
      setReply(null);
      upsert('enquiries', { ...q, handledBy: me.id });
      alert(`Reply sent to ${reply.to}`);
    } catch (err) {
      setReply({ ...reply, sending: false });
      alert('Email not sent: ' + err.message);
    }
  };

  return (
    <>
      <PageTitle sub="Requests from the “Discuss a project” form on the website.">Enquiries</PageTitle>
      <div className="flex flex-wrap gap-2">
        {['new', 'converted', 'archived', 'all'].map((v) => (
          <button key={v} onClick={() => setView(v)}
            className={`rounded-full border px-3 py-1 text-[13px] font-medium capitalize ${view === v ? 'border-white text-white' : 'border-graphite text-ash hover:text-white'}`}>
            {v} {v !== 'all' && <span className="text-steel">{data.enquiries.filter((q) => q.status === v).length}</span>}
          </button>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        {shown.map((q) => (
          <article key={q.id} className={card + ' space-y-3'}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-white">{q.name}{q.company && <span className="text-ash"> · {q.company}</span>}</p>
                <p className="text-xs text-steel">{new Date(q.createdAt).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              <Badge tone={TONE_OF[q.status]} dot={q.status === 'new'}>{q.status}</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {[q.projectType, q.budget, q.timeline].filter(Boolean).map((t) => <Badge key={t}>{t}</Badge>)}
            </div>
            <p className="whitespace-pre-line text-sm text-ash">{q.message}</p>
            <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
              <a href={`mailto:${q.email}`} className="text-white hover:underline">{q.email}</a>
              {q.phone && <span className="text-ash">{q.phone}</span>}
              <WhatsApp phone={q.phone} />
            </p>
            {reply?.id === q.id && (
              <form onSubmit={(e) => send(e, q)} className="space-y-3 border-t border-graphite pt-3">
                <Field label="To" type="email" required value={reply.to} onChange={(e) => setReply({ ...reply, to: e.target.value })} />
                <Field label="Subject" required value={reply.subject} onChange={(e) => setReply({ ...reply, subject: e.target.value })} />
                <Field label="Message" type="textarea" rows={10} required value={reply.body} onChange={(e) => setReply({ ...reply, body: e.target.value })} />
                <div className="flex flex-wrap gap-2">
                  <button className={btn + ' py-1.5'} disabled={reply.sending}>{reply.sending ? 'Sending…' : 'Send via Gmail'}</button>
                  <button type="button" className={btnGhost} onClick={() => setReply(null)}>Cancel</button>
                </div>
              </form>
            )}
            <div className="flex flex-wrap items-center gap-2 border-t border-graphite pt-3">
              {gmailReady && reply?.id !== q.id && (
                <button className={btnGhost} onClick={() => setReply({ id: q.id, to: q.email, ...replyTemplate(q, me) })}>Reply</button>
              )}
              {q.status === 'new' && (
                <>
                  <button className={btn + ' py-1.5'} onClick={() => convert(q)}>Convert to lead</button>
                  <button className={btnGhost} onClick={() => setStatus(q, 'archived')}>Archive</button>
                </>
              )}
              {q.status === 'archived' && <button className={btnGhost} onClick={() => setStatus(q, 'new')}>Restore</button>}
              {q.handledBy && <span className="ml-auto text-xs text-steel">Handled by {nameOf(data.profiles, q.handledBy)}</span>}
            </div>
          </article>
        ))}
      </div>
      {shown.length === 0 && <Empty>No {view === 'all' ? '' : view} enquiries.</Empty>}
    </>
  );
}
