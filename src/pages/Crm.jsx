/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import '../crm/crm.css';
import { supabase, authLinkType } from '../crm/supabase';
import { useCrm, useSession } from '../crm/store';
import { CLOSED, invoiceTotals, isOverdue, money, summary, today, VAT_RATE, waLink } from '../crm/calc';
import { Login, NotConfigured, Pending, SetPassword } from '../crm/Auth';
import { Clients, Enquiries, isDue, Outreach } from '../crm/Leads';
import { Calendar, upcomingMeetings } from '../crm/Calendar';
import { Expenses, Invoices, Settings } from '../crm/Finance';
import { Team } from '../crm/Team';
import { Avatar, Badge, btnText, card, Empty, EXEC_ROLES, Field, nameOf, OPT, PageTitle, Stat } from '../crm/ui';

export default function Crm() {
  return supabase ? <Gate /> : <NotConfigured />;
}

function Gate() {
  const session = useSession();
  const [needsPassword, setNeedsPassword] = useState(authLinkType === 'invite' || authLinkType === 'recovery');
  if (session === undefined) return <Loading />;
  if (!session) return <Login />;
  if (needsPassword) return <SetPassword kind={authLinkType} onDone={() => setNeedsPassword(false)} />;
  return <Workspace session={session} />;
}

const Loading = () => <div className="crm flex items-center justify-center text-sm text-steel">Loading…</div>;

const TABS = [
  ['Dashboard', false],
  ['Leads', false],
  ['Outreach', false],
  ['Enquiries', false],
  ['Calendar', false],
  ['Invoices', true],
  ['Expenses', true],
  ['Team', false],
  ['Settings', true],
]; // [name, finance-only]

function Workspace({ session }) {
  const crm = useCrm();
  const [tab, setTab] = useState('Dashboard');
  const me = crm.data.profiles.find((p) => p.id === session.user.id);

  if (crm.loading) return <Loading />;
  if (!me?.role) return <Pending email={session.user.email} />;

  const isExec = EXEC_ROLES.includes(me.role);
  const props = { ...crm, me, isExec, setTab };
  const newEnquiries = crm.data.enquiries.filter((q) => q.status === 'new').length;

  return (
    <div className="crm">
      <header className="border-b border-graphite">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
          <div className="mr-auto flex shrink-0 items-center gap-2.5 lg:mr-0">
            <img src="/vision_sprint_logo123.png" alt="" className="h-6 w-6" />
            <span className="font-medium">Vision Sprint</span>
            <span className="hidden text-sm text-steel sm:inline">CRM</span>
          </div>
          <nav className="order-last -mx-1 flex w-full gap-1 overflow-x-auto lg:order-none lg:w-auto lg:flex-1" aria-label="CRM sections">
            {TABS.filter(([, finance]) => isExec || !finance).map(([t]) => (
              <button key={t} onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined}
                className={`relative whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm transition-colors ${tab === t ? 'text-white' : 'text-ash hover:text-white'}`}>
                {t}
                {t === 'Enquiries' && newEnquiries > 0 && <span className="ml-1.5 rounded-full bg-lavender/25 px-1.5 text-xs text-white">{newEnquiries}</span>}
                {tab === t && <span className="absolute inset-x-2.5 -bottom-[13px] h-px bg-white" />}
              </button>
            ))}
          </nav>
          <div className="flex shrink-0 items-center gap-3">
            <button onClick={() => setTab('Team')} className="flex items-center gap-2" title="Your profile">
              <Avatar person={me} size="h-7 w-7" />
              <span className="hidden text-sm lg:inline">{me.fullName || me.email}</span>
            </button>
            <button className={btnText} onClick={() => supabase.auth.signOut()}>Sign out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {tab === 'Dashboard' && <Dashboard {...props} />}
        {tab === 'Leads' && <Clients {...props} />}
        {tab === 'Outreach' && <Outreach {...props} />}
        {tab === 'Enquiries' && <Enquiries {...props} />}
        {tab === 'Calendar' && <Calendar {...props} />}
        {tab === 'Team' && <Team {...props} />}
        {isExec && tab === 'Invoices' && <Invoices {...props} />}
        {isExec && tab === 'Expenses' && <Expenses {...props} />}
        {isExec && tab === 'Settings' && <Settings {...props} />}
      </main>
    </div>
  );
}

function Dashboard({ data, me, isExec, setTab }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const s = summary(data.invoices, data.expenses, from, to);
  const company = (id) => data.clients.find((c) => c.id === id)?.company || '—';
  const open = data.clients.filter((c) => !CLOSED.includes(c.outreachStatus));
  const value = (list) => list.reduce((t, c) => t + (Number(c.dealValue) || 0), 0);
  const due = data.clients.filter(isDue).sort((a, b) => a.nextFollowUp.localeCompare(b.nextFollowUp));
  const meetings = upcomingMeetings(data.meetings).slice(0, 6);
  const overdue = data.invoices.filter(isOverdue);
  const newEnquiries = data.enquiries.filter((q) => q.status === 'new').length;
  const firstName = (me.fullName || '').split(' ')[0];

  return (
    <>
      <PageTitle
        sub={<span className="inline-flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_#3fcb7f]" />Live · {me.role}</span>}
        actions={isExec && (
          <div className="flex gap-2">
            <Field label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Field label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        )}
      >
        {firstName ? `Hello, ${firstName}` : 'Overview'}
      </PageTitle>

      {isExec && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Revenue (paid, excl. VAT)" value={money(s.revenue)} />
          <Stat label="Expenses" value={money(s.expenses)} />
          <Stat label="Profit" value={money(s.profit)} tone={s.profit < 0 ? 'danger' : 'mint'} />
          <Stat label="Outstanding" value={money(s.outstanding)} note="Issued, unpaid, incl. VAT (all time)" />
          <Stat label="VAT to pay SARS" value={money(s.vat)} note={`${VAT_RATE * 100}% output VAT on paid invoices`} />
          <Stat label="Income tax estimate" value={money(s.incomeTax)} note="27% of profit (company rate)" />
          <Stat label="Total tax to set aside" value={money(s.taxOwed)} />
          <Stat label="Open pipeline" value={money(value(open))} note={`${open.length} open leads, est. deal value`} />
        </div>
      )}
      {!isExec && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label="Open leads" value={open.length} note={`${data.clients.filter((c) => c.ownerId === me.id && !CLOSED.includes(c.outreachStatus)).length} owned by you`} />
          <Stat label="Follow-ups due" value={due.length} tone={due.length ? 'danger' : undefined} />
          <Stat label="New website enquiries" value={newEnquiries} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-3 text-sm font-medium">Upcoming meetings</h2>
          {meetings.length === 0 ? <Empty>Nothing scheduled.</Empty> : (
            <ul className="divide-y divide-graphite text-sm">
              {meetings.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-ash">
                    <span className="text-white">{m.date === today() ? 'Today' : m.date} {m.time}</span> · {m.title} · {company(m.clientId)}
                  </span>
                  {m.attendeeIds.includes(me.id) && <Badge tone="violet">You</Badge>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-3 text-sm font-medium">Follow-ups due</h2>
          {due.length === 0 ? <Empty>No follow-ups due.</Empty> : (
            <ul className="divide-y divide-graphite text-sm">
              {due.slice(0, 8).map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-ash">
                    <span className="text-white">{c.company}</span> · {c.outreachStatus} · <span className="text-rose-300">{c.nextFollowUp}</span>
                    {c.ownerId && <span className="text-steel"> · {nameOf(data.profiles, c.ownerId)}</span>}
                  </span>
                  {waLink(c.phone) && <a href={waLink(c.phone)} target="_blank" rel="noreferrer" className="text-mint hover:underline">WhatsApp</a>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={card}>
          <h2 className="mb-3 text-sm font-medium">Pipeline</h2>
          <ul className="divide-y divide-graphite text-sm">
            {OPT.status.map((st) => {
              const leads = data.clients.filter((c) => c.outreachStatus === st);
              return (
                <li key={st} className="flex justify-between py-2">
                  <span className="text-ash">{st}</span>
                  <span className="text-white">{leads.length} <span className="text-steel">· {money(value(leads))}</span></span>
                </li>
              );
            })}
          </ul>
        </section>

        <section className={card}>
          <h2 className="mb-3 flex items-center justify-between text-sm font-medium">
            {isExec ? 'Overdue invoices' : 'Website enquiries'}
            {!isExec && newEnquiries > 0 && <button className={btnText} onClick={() => setTab('Enquiries')}>Open inbox →</button>}
          </h2>
          {isExec ? (
            overdue.length === 0 ? <Empty>Nothing overdue.</Empty> : (
              <ul className="divide-y divide-graphite text-sm">
                {overdue.map((i) => (
                  <li key={i.id} className="flex justify-between py-2.5">
                    <span className="text-ash"><span className="text-white">{i.number}</span> · {company(i.clientId)} · due {i.dueDate}</span>
                    <span className="font-medium text-rose-300">{money(invoiceTotals(i).total)}</span>
                  </li>
                ))}
              </ul>
            )
          ) : (
            <p className="text-sm text-ash">{newEnquiries ? `${newEnquiries} new enquiries waiting.` : 'No new enquiries.'}</p>
          )}
        </section>
      </div>
    </>
  );
}
