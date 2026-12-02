import { createClient } from '@supabase/supabase-js';

// Invite / password-reset links land with tokens in the URL hash. Read the type before
// the client consumes the hash, so the CRM knows to ask for a new password.
const hash = new URLSearchParams(window.location.hash.slice(1));
export const authLinkType = hash.get('type'); // 'invite' | 'recovery' | null
export const authLinkError = hash.get('error_description');

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// null when not configured, so the public site still renders without env vars
export const supabase = url && key ? createClient(url, key) : null;
