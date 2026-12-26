import React from 'react';

export function Brand() {
  return <a className="brand" href="/" aria-label="Sweety home"><svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
    <rect x="1" y="1" width="46" height="46" rx="15" fill="#146b5d"/>
    <path d="M32 14H21a7 7 0 0 0 0 14h6a4 4 0 0 1 0 8H16" fill="none" stroke="#fff9ed" strokeWidth="5" strokeLinecap="round"/>
    <circle cx="33" cy="13" r="4" fill="#edc777"/></svg><span>sweety</span></a>;
}
export function InfoPage({ path }) {
  if (path === '/privacy') return <main id="main" tabIndex="-1" className="card info-page">
    <span className="eyebrow">About your data</span><h1>Privacy & cookies</h1>
    <p>This notice describes this assignment demo. Use synthetic information only.</p>
    <h2>What is stored</h2><p>Names, email addresses, bcrypt password hashes and glucose readings are stored in the configured PostgreSQL database. Readings are associated with your account. The app does not request location, contacts or medical records.</p>
    <h2>One essential session cookie</h2><p><code>sweety_session</code> keeps you logged in for up to seven days. It contains a random token; the database stores only its hash. It uses HttpOnly and SameSite=Strict, and Secure in production. Logging out revokes the current session and clears its cookie.</p>
    <p>There are no advertising, analytics or third-party tracking cookies, and no analytics integration. A consent banner with non-functional choices would misrepresent this demo, so none is shown.</p>
    <h2>Retention and access</h2><p>You can edit or delete your readings in the journal. Account details and remaining readings stay in the configured database until its operator removes them. Expired session records are removed when a new session is issued. There is no self-service account deletion or recovery flow yet.</p>
    <p>On the hosted demo, requests and stored data are processed by Render. A local installation stores data on its own computer. Local and hosted databases are separate and are not automatically synchronized. The instance operator can access the database. Application code does not log passwords or reading payloads; the hosting provider may process IP addresses and request metadata. Do not enter real health information.</p>
    <p>These are factual implementation notes, not a claim of legal or regulatory compliance.</p><a href="/">Back to your journal</a>
  </main>;
  if (path === '/terms') return <main id="main" tabIndex="-1" className="card info-page">
    <span className="eyebrow">Demo boundaries</span><h1>Demo terms</h1>
    <p>Sweety is an educational take-home assignment for demonstrating software behavior. Use only accounts and readings you have made up for testing.</p>
    <h2>No medical use</h2><p>The app records numbers and calculates summaries. It does not diagnose, recommend treatment, interpret readings or provide emergency monitoring. Do not use it to make health decisions.</p>
    <h2>Demonstration only</h2><p>Availability, backups and durability are not guaranteed. The demo has not undergone a clinical, regulatory or independent security assessment. Its public demo credentials are for synthetic data only.</p>
    <h2>Responsible testing</h2><p>Use your own test accounts and the supplied demo. Do not enter someone else's personal information or try to access accounts you are not authorized to use.</p>
    <p>These notices explain scope and limitations; they do not assert legal compliance or replace a reviewed service agreement.</p><a href="/">Back to your journal</a>
  </main>;
  return <main id="main" tabIndex="-1" className="card info-page"><span className="eyebrow">404 · Page not found</span><h1>A little off track.</h1><p>This page does not exist. Your journal is still at home.</p><a className="button-link" href="/">Return to Sweety</a></main>;
}
export class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed:true }; }
  render() {
    return this.state.failed ? <main id="main" className="card info-page"><h1>We could not display this page.</h1><p>Your saved readings stay in the database. Reload to try again.</p><button onClick={() => window.location.reload()}>Reload Sweety</button></main> : this.props.children;
  }
}
