/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import { supabase } from './supabase';
import { waLink } from './calc';
import { Avatar, Badge, btn, btnGhost, card, EXEC_ROLES, Field, inputCls, PageTitle, ROLES } from './ui';

export function Team({ data, upsert, me }) {
  const [form, setForm] = useState({ fullName: me.fullName, phone: me.phone });
  const [uploading, setUploading] = useState(false);
  const isCeo = me.role === 'CEO';
  const members = data.profiles.filter((p) => p.role).sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  const pending = data.profiles.filter((p) => !p.role);

  const saveMe = async (e) => {
    e.preventDefault();
    if (await upsert('profiles', { ...me, ...form })) alert('Profile saved');
  };

  const uploadPhoto = async (file) => {
    if (!file.type.startsWith('image/')) return alert('Please choose an image.');
    if (file.size > 2e6) return alert('Please use a photo under 2 MB.');
    setUploading(true);
    const path = `${me.id}/${Date.now()}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type });
    if (error) alert(error.message);
    else await upsert('profiles', { ...me, ...form, avatarUrl: supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl });
    setUploading(false);
  };

  const setRole = (p, role) => {
    if (p.id === me.id && role !== 'CEO' && !confirm('Give up your CEO role? Only a CEO can change roles.')) return;
    if (!role && !confirm(`Remove ${p.fullName || p.email}'s access?`)) return;
    upsert('profiles', { ...p, role });
  };

  const Person = ({ p }) => (
    <div className={card + ' flex gap-4'}>
      <Avatar person={p} size="h-16 w-16" />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="truncate font-medium text-white">{p.fullName || 'No name yet'}{p.id === me.id && <span className="text-steel"> (you)</span>}</p>
        <div className="flex flex-wrap gap-1.5">
          {p.role ? <Badge tone="plain">{p.role}</Badge> : <Badge tone="muted">No access</Badge>}
          {EXEC_ROLES.includes(p.role) && <Badge tone="violet">Finance access</Badge>}
        </div>
        <p className="truncate text-sm text-ash">{p.email}</p>
        {p.phone && (
          <p className="text-sm text-ash">
            {p.phone}{waLink(p.phone) && <> · <a href={waLink(p.phone)} target="_blank" rel="noreferrer" className="text-mint hover:underline">WhatsApp</a></>}
          </p>
        )}
        {isCeo && (
          <select className={inputCls + ' mt-2 w-auto py-1'} value={p.role || ''} onChange={(e) => setRole(p, e.target.value)} aria-label={`Role for ${p.email}`}>
            <option value="">No access</option>
            {ROLES.map((r) => <option key={r}>{r}</option>)}
          </select>
        )}
      </div>
    </div>
  );

  return (
    <>
      <PageTitle sub="CEO, COO and CTO see finance. Everyone else sees leads, outreach, meetings and enquiries.">Team</PageTitle>

      <form onSubmit={saveMe} className={card + ' grid items-end gap-4 sm:grid-cols-[auto_1fr_1fr_auto]'}>
        <div className="flex items-center gap-3">
          <Avatar person={me} size="h-16 w-16" />
          <label className={btnGhost + ' cursor-pointer'}>
            {uploading ? 'Uploading…' : 'Change photo'}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={(e) => e.target.files[0] && uploadPhoto(e.target.files[0])} />
          </label>
        </div>
        <Field label="Your name" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
        <Field label="Phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <button className={btn}>Save profile</button>
      </form>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {members.map((p) => <Person key={p.id} p={p} />)}
      </div>

      {(pending.length > 0 || isCeo) && (
        <div className="space-y-3">
          <h2 className="text-sm font-medium">Waiting for a role</h2>
          {isCeo && (
            <p className="text-sm text-ash">
              To add someone: Supabase dashboard → Authentication → Users → <span className="text-white">Invite user</span>. Once they accept, they appear here; choose their role to give access.
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pending.map((p) => <Person key={p.id} p={p} />)}
          </div>
        </div>
      )}
    </>
  );
}
