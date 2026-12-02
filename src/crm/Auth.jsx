/* eslint-disable react/prop-types -- internal components; project doesn't use PropTypes */
import { useState } from 'react';
import { supabase, authLinkError } from './supabase';
import { btn, btnText, card, Field } from './ui';

export function AuthShell({ title, subtitle, children, footer = 'Access is by invitation only. Ask your CEO for an invite.' }) {
  return (
    <div className="crm relative flex flex-col items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[-260px] h-[560px] w-[min(900px,140vw)] -translate-x-1/2 rounded-full"
        style={{ background: 'radial-gradient(closest-side, rgba(163,102,255,0.38), rgba(123,78,245,0.24) 45%, rgba(82,49,184,0.12) 70%, transparent)' }}
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-12 flex items-center justify-center gap-2.5">
          <img src="/vision_sprint_logo123.png" alt="" className="h-6 w-6" />
          <span className="font-medium">Vision Sprint</span>
        </div>
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-steel px-3 py-1 text-[13px] font-medium">
            <span className="h-2 w-2 rounded-full bg-mint shadow-[0_0_8px_#3fcb7f]" />
            Team workspace
          </span>
          <h1 className="font-display mt-6 text-5xl leading-none">{title}</h1>
          {subtitle && <p className="mx-auto mt-4 max-w-xs text-lg leading-snug text-ash">{subtitle}</p>}
        </div>
        <div className={card + ' mt-10'}>{children}</div>
        {footer && <p className="mt-6 text-center text-[13px] text-ash">{footer}</p>}
      </div>
    </div>
  );
}

const Note = ({ tone, children }) =>
  children ? <p className={`text-sm ${tone === 'ok' ? 'text-mint' : 'text-rose-300'}`} role="status">{children}</p> : null;

export function Login() {
  const [mode, setMode] = useState('signin'); // 'signin' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(authLinkError ? { tone: 'err', text: `${authLinkError}. Ask for a new invite or reset your password.` } : null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    if (mode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMsg({ tone: 'err', text: error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message });
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/crm` });
      // Same message either way, so the form doesn't reveal who has an account
      setMsg(error ? { tone: 'err', text: error.message } : { tone: 'ok', text: 'If that email belongs to a team member, a reset link is on its way.' });
    }
    setBusy(false);
  };

  return (
    <AuthShell
      title={mode === 'signin' ? 'Welcome back' : 'Reset password'}
      subtitle={mode === 'signin' ? 'Sign in to manage leads, meetings and invoices.' : 'We’ll email you a link to set a new password.'}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        {mode === 'signin' && (
          <Field label="Password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        )}
        <Note tone={msg?.tone}>{msg?.text}</Note>
        <button className={btn + ' w-full'} disabled={busy}>
          {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Send reset link'}
        </button>
        <button type="button" className={btnText + ' block w-full text-center'} onClick={() => { setMode(mode === 'signin' ? 'reset' : 'signin'); setMsg(null); }}>
          {mode === 'signin' ? 'Forgot password?' : 'Back to sign in'}
        </button>
      </form>
    </AuthShell>
  );
}

export function SetPassword({ kind, onDone }) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setErr('Use at least 8 characters.');
    if (password !== confirm) return setErr('Passwords don’t match.');
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setErr(error.message);
    window.history.replaceState(null, '', window.location.pathname);
    onDone();
  };

  return (
    <AuthShell
      title={kind === 'invite' ? 'Join the team' : 'New password'}
      subtitle={kind === 'invite' ? 'You’ve been invited to the Vision Sprint CRM. Choose a password to finish setting up.' : 'Choose a new password for your account.'}
      footer={null}
    >
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        <Field label="Confirm password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <Note>{err}</Note>
        <button className={btn + ' w-full'} disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      </form>
    </AuthShell>
  );
}

export function Pending({ email }) {
  return (
    <AuthShell title="Almost there" subtitle="Your account is set up, but a role hasn’t been assigned yet." footer={null}>
      <p className="text-sm text-ash">
        Signed in as <span className="text-white">{email}</span>. Ask the CEO to give you a role on the Team page, then refresh.
      </p>
      <div className="mt-5 flex gap-3">
        <button className={btn} onClick={() => window.location.reload()}>Refresh</button>
        <button className={btnText} onClick={() => supabase.auth.signOut()}>Sign out</button>
      </div>
    </AuthShell>
  );
}

export function NotConfigured() {
  return (
    <AuthShell title="Not connected" subtitle="The CRM database isn’t configured for this site yet." footer={null}>
      <p className="text-sm text-ash">
        Set <code className="text-white">VITE_SUPABASE_URL</code> and <code className="text-white">VITE_SUPABASE_ANON_KEY</code> in{' '}
        <code className="text-white">.env.local</code> (and in Netlify’s environment variables), then rebuild.
      </p>
    </AuthShell>
  );
}
