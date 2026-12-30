import { useState } from 'react';
import type { DemoActor } from './AccessPanel';
import type { Role } from './access';

const labels: Record<Role, [string, string]> = {
  Owner: ['Super Admin', 'Switch branches, manage permissions and audit access'],
  'Branch Admin': ['Branch Admin', 'Dashboard and administration for one branch'],
  Manager: ['Restaurant Manager', 'Shift totals, order progress and floor operations'],
  Waiter: ['Waiter', 'Assigned tables and requests'],
  'Kitchen Staff': ['Kitchen Staff', 'Station tickets and preparation'],
  Cashier: ['Cashier', 'Bills, payments and receipts'],
  Guest: ['Guest', 'Table ordering without sign-in'],
};
const rank: Role[] = ['Owner', 'Branch Admin', 'Manager', 'Waiter', 'Kitchen Staff', 'Cashier', 'Guest'];

export function DemoLogin({ profiles, signedIn, notice, onLogin, onContinue, onGuest, onHome }: {
  profiles: DemoActor[];
  signedIn?: DemoActor;
  notice?: string;
  onLogin: (id: string) => void;
  onContinue: () => void;
  onGuest: () => void;
  onHome: () => void;
}) {
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const primary = (person: DemoActor) => rank.find(role => person.assignment.roles.includes(role)) ?? 'Guest';
  const sorted = [...profiles].sort((a, b) => rank.indexOf(primary(a)) - rank.indexOf(primary(b)));
  return <div className="min-h-screen bg-[#F4F5EF] px-4 py-5 sm:px-8 sm:py-8">
    <main className="mx-auto grid max-w-6xl overflow-hidden rounded-3xl border border-[#DCE3D7] bg-white shadow-sm lg:grid-cols-[.8fr_1.2fr]">
      <section className="relative isolate flex flex-col justify-between overflow-hidden bg-[#073B29] p-6 text-white sm:p-9 lg:p-10">
        <a href="/welcome" onClick={e => {e.preventDefault();onHome()}} className="inline-flex min-h-11 w-fit items-center gap-3 rounded font-semibold">
          <img src="/dj-cafe-logo.png" alt="DJ Cafe 24/7 logo" className="h-11 w-11 rounded-full object-cover shadow-md ring-2 ring-[#E8CFA1]/40" />
          <span className="text-lg tracking-tight">DJ Cafe 24/7</span>
        </a>
        <div className="relative z-10 mt-8 lg:mb-3 lg:mt-14"><p className="mb-3 text-sm font-semibold text-[#CDE7B8]">MUSIC &amp; COFFEE · GREAT FOOD · GOOD VIBES</p><p className="max-w-sm text-3xl font-semibold leading-tight tracking-tight sm:text-[42px]">DJ Cafe 24/7.<br/>A workspace for every role.</p><p className="mt-4 max-w-xs text-sm leading-6 text-[#E2EDDB]">From the dining room to the wok &amp; coffee bar, each profile opens the tools that team member uses.</p></div>
        <svg className="pointer-events-none mt-4 hidden h-60 w-full lg:block" viewBox="0 0 350 240" fill="none" aria-hidden="true"><circle cx="190" cy="118" r="103" stroke="#638A68"/><circle cx="190" cy="118" r="84" stroke="#638A68" strokeDasharray="4 6"/><circle cx="190" cy="118" r="68" fill="#0F4B34" stroke="#9DBB8B"/><path d="M170 155c-8-27 10-56 50-65 3 33-19 59-50 65Zm0 0c-4-21-20-35-42-38 3 21 18 38 42 38Zm-4 13 35-50" stroke="#D1E8BB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M58 71v94m-8-94v30c0 11 16 11 16 0V71m250 0c-11 16-15 35-15 52h15m0-52v94" stroke="#A8C397" strokeWidth="2" strokeLinecap="round"/><circle cx="270" cy="43" r="7" fill="#FFAB59"/><circle cx="102" cy="185" r="5" fill="#F48B7D"/><path d="M195 52v12m-6-6h12" stroke="#D1E8BB" strokeLinecap="round"/></svg>
      </section>
      <section className="p-5 sm:p-8 lg:p-10">
        <span className="inline-flex rounded-full bg-[#EAF4E4] px-3 py-1 text-xs font-semibold text-[#275831]">SIMULATED SIGN-IN</span>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#18251B]">Sign in to DJ Cafe 24/7</h1>
        <p className="mt-2 text-sm leading-6 text-[#526156]">{notice || 'Choose a demo profile. No email or password is required.'}</p>
        {signedIn && <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#EAF4E4] p-3 text-sm"><p>Signed in as <strong>{signedIn.name}</strong></p><button type="button" onClick={onContinue} className="min-h-11 rounded-lg px-3 font-semibold text-[#065902] underline underline-offset-4">Continue to workspace</button></div>}
        <form className="mt-5" onSubmit={e => {e.preventDefault();if (!profiles.some(profile => profile.id === selected)) {setError('Choose an available profile to continue.');return} onLogin(selected)}}>
          <fieldset><legend className="mb-3 text-sm font-semibold text-[#18251B]">Demo profiles</legend>
            <div className="grid gap-2.5 sm:grid-cols-2">{sorted.map(profile => {
              const [role, caption] = labels[primary(profile)];
              const secondary = profile.assignment.roles.filter(r => r !== primary(profile));
              return <label key={profile.id} className={`flex min-h-24 cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm transition focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#065902] ${selected===profile.id?'border-[#065902] bg-[#EEF6EA]':'border-[#DCE3D7] hover:bg-[#F7F9F4]'}`}>
                <input type="radio" name="demo-profile" value={profile.id} checked={selected===profile.id} onChange={() => {setSelected(profile.id);setError('')}} className="mt-1 h-4 w-4 shrink-0 accent-[#065902]" />
                <span className="min-w-0"><strong className="block break-words text-[#18251B]">{profile.name}</strong><span className="block font-medium text-[#275831]">{role}{secondary.length>0 ? ` + ${secondary.join(' + ')}` : ''}</span><span className="mt-1 block text-[#526156]">{profile.branch ? `${profile.branch} · `:''}{caption}</span></span>
              </label>;
            })}</div>
          </fieldset>
          {error && <p role="alert" className="mt-3 text-sm text-[#9F1E19]">{error}</p>}
          <button className="mt-4 min-h-12 w-full rounded-xl bg-[#065902] px-4 font-semibold text-white hover:bg-[#064D02]">Sign in with selected profile</button>
        </form>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E7ECE7] pt-3 text-sm"><span className="text-[#526156]">Dining at a table?</span><a className="inline-flex min-h-11 items-center rounded px-2 font-semibold text-[#065902] underline underline-offset-4" href="/guest" onClick={e=>{e.preventDefault();onGuest()}}>Continue as guest</a></div>
      </section>
    </main>
  </div>;
}
