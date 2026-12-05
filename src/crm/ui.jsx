/* eslint-disable react/prop-types, react-refresh/only-export-components -- internal components; project doesn't use PropTypes */
// Shared CRM look: black canvas, carbon cards (16px), white primary buttons (6px), mint/violet only for status.

export const btn = 'inline-flex items-center justify-center rounded-md bg-white px-5 py-2.5 text-sm font-medium text-black transition-colors hover:bg-bone disabled:opacity-50';
export const btnGhost = 'inline-flex items-center justify-center rounded-md border border-steel px-3 py-1.5 text-sm font-medium text-white transition-colors hover:border-white disabled:opacity-50';
export const btnText = 'text-sm font-medium text-white hover:underline';
export const card = 'rounded-2xl border border-graphite bg-carbon p-4 sm:p-5';
// Fixed min height so text, date and select boxes line up (Safari renders empty date inputs shorter)
export const inputCls = 'w-full max-w-full min-h-[42px] rounded-md border border-graphite bg-void px-3 py-2 text-base sm:min-h-[38px] text-white placeholder:text-steel sm:text-sm focus:border-lavender focus:outline-none';
export const table = 'w-full text-sm text-ash';
export const thead = 'border-b border-graphite text-left text-steel [&_th]:py-2 [&_th]:pr-3 [&_th]:font-medium';
export const tbody = 'divide-y divide-graphite [&_td]:py-2.5 [&_td]:pr-3 [&_td]:align-top';

export const ROLES = ['CEO', 'COO', 'CTO', 'CMO', 'Software Engineer'];
export const EXEC_ROLES = ['CEO', 'COO', 'CTO'];

// Dropdown values from the "Vision Sprint Custom CRM" spreadsheet
export const OPT = {
  yesNo: ['Yes', 'No', 'Unverified'],
  website: ['Yes - Modern', 'Yes - Outdated', 'No', 'Broken / Down'],
  googleRank: ['Not Found / Page 3+', 'Page 2', 'Page 1 (4-10)', 'Page 1 (Top 3)'],
  googleProfile: ['Claimed & Active', 'Unclaimed', 'None'],
  priority: ['Hot - High Gap', 'Warm', 'Cold'],
  channel: ['Not Contacted Yet', 'WhatsApp', 'Cold Email', 'Instagram DM', 'LinkedIn DM', 'Facebook Msg', 'Cold Call', 'TikTok DM', 'Twitter DM', 'Other'],
  status: ['To Contact', 'Message Sent', 'Follow-Up 1', 'Replied', 'Meeting Booked', 'Won', 'Not Interested'],
  source: ['Website', 'Google Search / Maps', 'Instagram', 'Facebook', 'LinkedIn', 'TikTok', 'Referral', 'Other'],
};

const TONES = {
  mint: 'border-mint/50 text-mint',
  violet: 'border-lavender/60 text-lavender',
  plain: 'border-steel text-ash',
  danger: 'border-rose-400/50 text-rose-300',
  muted: 'border-graphite text-steel',
};

export const TONE_OF = {
  'Hot - High Gap': 'danger', Warm: 'violet', Cold: 'plain',
  Won: 'mint', 'Meeting Booked': 'violet', Replied: 'violet', 'Not Interested': 'muted',
  draft: 'plain', sent: 'violet', paid: 'mint', overdue: 'danger',
  new: 'violet', converted: 'mint', archived: 'muted',
  Scheduled: 'violet', Done: 'mint', Cancelled: 'muted',
};

export function Badge({ tone = 'plain', dot, children }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}>
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function Field({ label, options, suggest, className = '', ...props }) {
  const listId = suggest && 'dl-' + props.name;
  return (
    // Boxes sit at the bottom of each field, so a label that wraps to two lines doesn't push its box out of line
    <label className={`flex flex-col justify-end text-sm text-ash ${className}`}>
      <span className="mb-1 block">{label}</span>
      {options ? (
        <select className={inputCls} {...props}>
          <option value="">—</option>
          {options.map((o) => (Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o}>{o}</option>))}
        </select>
      ) : props.type === 'textarea' ? (
        <textarea className={inputCls} rows={3} {...props} />
      ) : (
        <input className={inputCls} list={listId} {...props} />
      )}
      {suggest && <datalist id={listId}>{suggest.map((o) => <option key={o} value={o} />)}</datalist>}
    </label>
  );
}

export function PageTitle({ children, sub, actions }) {
  return (
    <div className="flex flex-wrap items-end gap-4">
      <div className="mr-auto">
        <h1 className="font-display text-4xl leading-none sm:text-5xl">{children}</h1>
        {sub && <p className="mt-3 text-ash">{sub}</p>}
      </div>
      {actions}
    </div>
  );
}

export function Stat({ label, value, tone, note }) {
  const color = { mint: 'text-mint', danger: 'text-rose-300' }[tone] || 'text-white';
  return (
    <div className={card}>
      <p className="text-sm text-ash">{label}</p>
      <p className={`mt-2 text-[28px] font-semibold leading-tight sm:text-[34px] ${color}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-steel">{note}</p>}
    </div>
  );
}

export function Avatar({ person, size = 'h-8 w-8' }) {
  const initials = (person?.fullName || person?.email || '?').split(/[\s@]/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return person?.avatarUrl ? (
    <img src={person.avatarUrl} alt="" className={`${size} shrink-0 rounded-full object-cover`} />
  ) : (
    <span className={`${size} inline-flex shrink-0 items-center justify-center rounded-full border border-graphite bg-carbon text-xs font-medium text-ash`}>{initials}</span>
  );
}

export const nameOf = (profiles, id) => {
  const p = profiles.find((x) => x.id === id);
  return p ? p.fullName || p.email : '';
};

// Team members who have a role (i.e. real access) — for owner / attendee pickers
export const teamOptions = (profiles) => profiles.filter((p) => p.role).map((p) => [p.id, `${p.fullName || p.email} · ${p.role}`]);

export const Empty = ({ children }) => <p className="py-6 text-center text-sm text-steel">{children}</p>;
