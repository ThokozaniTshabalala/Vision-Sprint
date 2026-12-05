// Send mail from the signed-in Google account via the Gmail API, straight from the browser.
// Needs only a public OAuth Client ID (VITE_GOOGLE_CLIENT_ID); Google shows its own sign-in popup.
const CLIENT_ID = import.meta.env?.VITE_GOOGLE_CLIENT_ID; // ?. so the node check can import this file
export const gmailReady = Boolean(CLIENT_ID);

let token = null; // { value, expires }
let gis;

const loadGis = () =>
  (gis ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = resolve;
    s.onerror = () => reject(new Error('Could not load Google sign-in'));
    document.head.append(s);
  }));

// ponytail: token lives in memory (~1 hour); a page reload asks Google again, which is a one-click popup after first consent
async function accessToken() {
  if (token && token.expires > Date.now()) return token.value;
  await loadGis();
  return new Promise((resolve, reject) => {
    window.google.accounts.oauth2
      .initTokenClient({
        client_id: CLIENT_ID,
        scope: 'https://www.googleapis.com/auth/gmail.send',
        callback: (r) => {
          if (r.error) return reject(new Error(r.error_description || r.error));
          token = { value: r.access_token, expires: Date.now() + (r.expires_in - 60) * 1000 };
          resolve(token.value);
        },
        error_callback: (e) => reject(new Error(e.message || 'Google sign-in was closed')),
      })
      .requestAccessToken();
  });
}

// Header values come from the website form: strip line breaks so nobody can inject extra headers
const header = (s) => String(s).replace(/[\r\n]+/g, ' ').trim();
const b64 = (s) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(''));

export function buildMessage({ to, subject, body }) {
  return [
    `To: ${header(to)}`,
    `Subject: =?UTF-8?B?${b64(header(subject))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64(body),
  ].join('\r\n');
}

export async function sendEmail(mail) {
  const raw = b64(buildMessage(mail)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
  if (res.status === 401) token = null;
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error?.message || `Gmail error ${res.status}`);
}
