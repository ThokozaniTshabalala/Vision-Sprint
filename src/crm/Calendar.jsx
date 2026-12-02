/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import { newId } from './store';
import { monthGrid, today, waLink, ymd } from './calc';
import { Avatar, Badge, btn, btnGhost, card, Empty, Field, nameOf, PageTitle, TONE_OF } from './ui';

const PRE_MEETING = ['', 'To Contact', 'Message Sent', 'Follow-Up 1', 'Replied'];
const MONTHS = new Intl.DateTimeFormat('en-ZA', { month: 'long', year: 'numeric' });
const CHIP = { Scheduled: 'bg-lavender/20 text-white', Done: 'bg-mint/15 text-mint line-through', Cancelled: 'bg-steel/20 text-steel line-through' };

function gcalLink(m, c) {
  const start = new Date(`${m.date}T${m.time || '09:00'}`);
  const end = new Date(start.getTime() + (Number(m.duration) || 60) * 60000);
  const fmt = (d) => ymd(d).replace(/-/g, '') + 'T' + d.toTimeString().slice(0, 5).replace(':', '') + '00';
  const p = new URLSearchParams({
    action: 'TEMPLATE', text: `${m.title} — ${c.company || ''}`, dates: `${fmt(start)}/${fmt(end)}`,
    ctz: 'Africa/Johannesburg', location: m.location || '', details: [c.contact, c.phone, c.email, m.notes].filter(Boolean).join('\n'),
  });
  return 'https://calendar.google.com/calendar/render?' + p;
}

export const upcomingMeetings = (meetings) =>
  meetings.filter((m) => m.status === 'Scheduled' && m.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

export function Calendar({ data, upsert, remove, me }) {
  const now = new Date();
  const [view, setView] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [form, setForm] = useState(null);
  const [mine, setMine] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const client = (id) => data.clients.find((c) => c.id === id) || {};
  const team = data.profiles.filter((p) => p.role);
  const meetings = data.meetings.filter((m) => !mine || m.attendeeIds.includes(me.id));
  const byDate = (d) => meetings.filter((m) => m.date === d).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const shift = (n) => setView(({ y, m }) => ({ y: new Date(y, m + n).getFullYear(), m: new Date(y, m + n).getMonth() }));
  const blank = (date = today()) => ({
    id: newId(), clientId: '', title: 'Discovery call', date, time: '10:00', duration: 60, location: '', status: 'Scheduled', notes: '', attendeeIds: [me.id],
  });
  const toggleAttendee = (id) =>
    setForm({ ...form, attendeeIds: form.attendeeIds.includes(id) ? form.attendeeIds.filter((x) => x !== id) : [...form.attendeeIds, id] });

  const save = async (e) => {
    e.preventDefault();
    if (!(await upsert('meetings', { ...form, duration: Number(form.duration) || 60 }))) return;
    const c = client(form.clientId);
    if (form.status === 'Scheduled' && PRE_MEETING.includes(c.outreachStatus || '')) upsert('clients', { ...c, outreachStatus: 'Meeting Booked' });
    setForm(null);
  };

  const upcoming = upcomingMeetings(meetings);

  if (!data.clients.length) return <div className={card}>Add a lead first, then you can book meetings.</div>;

  return (
    <>
      <PageTitle
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="mr-2 flex items-center gap-2 text-sm text-ash">
              <input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} className="accent-white" /> My meetings
            </label>
            <button className={btnGhost} onClick={() => shift(-1)} aria-label="Previous month">‹</button>
            <span className="w-36 text-center text-sm font-medium">{MONTHS.format(new Date(view.y, view.m))}</span>
            <button className={btnGhost} onClick={() => shift(1)} aria-label="Next month">›</button>
            <button className={btnGhost} onClick={() => setView({ y: now.getFullYear(), m: now.getMonth() })}>Today</button>
            <button className={btn} onClick={() => setForm(blank())}>New meeting</button>
          </div>
        }
      >
        Calendar
      </PageTitle>

      {form && (
        <form onSubmit={save} className={card + ' grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
          <Field label="Lead / client" required value={form.clientId} onChange={set('clientId')}
            options={data.clients.map((c) => [c.id, `${c.leadId} · ${c.company}`])} />
          <Field label="Title" name="meetingTitle" required value={form.title} onChange={set('title')}
            suggest={['Discovery call', 'Website audit walkthrough', 'Proposal presentation', 'Strategy session', 'Project kickoff', 'Follow-up']} />
          <Field label="Date" type="date" required value={form.date} onChange={set('date')} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Time" type="time" required value={form.time} onChange={set('time')} />
            <Field label="Minutes" type="number" min="5" step="5" value={form.duration} onChange={set('duration')} />
          </div>
          <Field className="sm:col-span-2" label="Location / meeting link" value={form.location} onChange={set('location')} />
          <Field label="Status" options={['Scheduled', 'Done', 'Cancelled']} required value={form.status} onChange={set('status')} />
          <fieldset className="sm:col-span-2 lg:col-span-4">
            <legend className="mb-2 text-sm text-ash">Who’s attending</legend>
            <div className="flex flex-wrap gap-2">
              {team.map((p) => (
                <button type="button" key={p.id} onClick={() => toggleAttendee(p.id)}
                  className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-[13px] ${form.attendeeIds.includes(p.id) ? 'border-white text-white' : 'border-graphite text-steel'}`}>
                  <Avatar person={p} size="h-6 w-6" />{p.fullName || p.email} <span className="text-steel">{p.role}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <Field className="sm:col-span-2 lg:col-span-4" label="Agenda / notes" type="textarea" value={form.notes} onChange={set('notes')} />
          <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-4">
            <button className={btn}>Save meeting</button>
            <button type="button" className={btnGhost} onClick={() => setForm(null)}>Cancel</button>
            {form.createdBy && <span className="text-xs text-steel">Booked by {nameOf(data.profiles, form.createdBy)}</span>}
            {data.meetings.some((m) => m.id === form.id) && (
              <button type="button" className={btnGhost + ' ml-auto'} onClick={() => { if (confirm('Delete this meeting?')) { remove('meetings', form.id); setForm(null); } }}>Delete</button>
            )}
          </div>
        </form>
      )}

      <div className={card + ' p-2 sm:p-4'}>
        <div className="mb-2 grid grid-cols-7 text-center text-xs text-steel">
          {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-graphite bg-graphite">
          {monthGrid(view.y, view.m).map((d, i) => (
            <div key={d || 'pad' + i} onClick={() => d && setForm(blank(d))}
              className={`min-h-20 p-1 text-xs sm:min-h-24 ${d ? 'cursor-pointer bg-carbon hover:bg-[#0c0d10]' : 'bg-void'}`}>
              {d && (
                <p className={`mb-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 ${d === today() ? 'bg-white font-medium text-black' : 'text-steel'}`}>
                  {Number(d.slice(8))}
                </p>
              )}
              {d && byDate(d).map((m) => (
                <button key={m.id} onClick={(e) => { e.stopPropagation(); setForm(m); }}
                  className={`mb-0.5 block h-1.5 w-full truncate rounded px-1 text-left sm:h-auto ${CHIP[m.status]}`}
                  title={`${m.time} ${m.title} — ${client(m.clientId).company || ''}`}>
                  <span className="hidden sm:inline">{m.time} {client(m.clientId).company || m.title}</span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <h2 className="mb-3 text-sm font-medium">Upcoming</h2>
        {upcoming.length === 0 ? <Empty>Nothing scheduled.</Empty> : (
          <ul className="divide-y divide-graphite text-sm">
            {upcoming.map((m) => {
              const c = client(m.clientId);
              return (
                <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-white"><span className="font-medium">{m.date} · {m.time}</span> — {m.title} with {c.company}{c.contact && <span className="text-ash"> ({c.contact})</span>}</p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-steel">
                      <Badge tone={TONE_OF[m.status]}>{m.status}</Badge>
                      {m.attendeeIds.map((id) => nameOf(data.profiles, id)).filter(Boolean).join(', ')}
                      {m.location && <span>· {m.location}</span>}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {waLink(c.phone) && <a href={waLink(c.phone)} target="_blank" rel="noreferrer" className={btnGhost}>WhatsApp</a>}
                    <a href={gcalLink(m, c)} target="_blank" rel="noreferrer" className={btnGhost}>Add to Google Calendar</a>
                    <button className={btnGhost} onClick={() => setForm(m)}>Edit</button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
  );
}
