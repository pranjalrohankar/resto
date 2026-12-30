import { useState } from 'react';
import { limits, permissions, roles, roleName, type Assignment, type Audit, type Grants, type Permission, type Role } from './access';

export type DemoActor = { id: string; name: string; assignment: Assignment; branch?: string };
export const fieldClass = 'min-h-11 rounded-lg border border-[#CED9CE] bg-white px-3 text-sm text-[#18251B] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#065902]';
const panelClass = 'rounded-xl border border-[#E7ECE7] bg-white p-5';
const assignable: Role[] = ['Branch Admin', 'Manager', 'Waiter', 'Kitchen Staff', 'Cashier'];

export function AccessPanel({ actors, grants, audit, stations, onGrant, onAssignment, onPreview }: {
  actors: DemoActor[]; grants: Grants; audit: Audit[]; stations: string[];
  onGrant: (role: Role, permission: Permission, checked: boolean) => void;
  onAssignment: (id: string, assignment: Assignment) => void;
  onPreview: (id: string) => void;
}) {
  const [tab, setTab] = useState('Assignments');
  const [query, setQuery] = useState('');
  const matched = audit.filter(event => `${event.actor} ${event.roles.join(' ')} ${event.action} ${event.target}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="space-y-5 text-sm">
    <div>
      <p className="font-semibold text-[#065902]">Workspace administration</p>
      <h1 className="mt-1 text-[28px] font-semibold tracking-tight">Roles & permissions</h1>
      <p className="mt-2 max-w-3xl text-[#526156]">Assign one or more roles to each staff member. Access is combined across roles, but table and station assignments still apply. This browser demo does not provide real authentication or a tamper-resistant audit log.</p>
    </div>
    <nav aria-label="Access management views" className="flex flex-wrap gap-2">{['Assignments','Permission matrix','Audit log'].map(label => <button key={label} type="button" aria-pressed={tab === label} className={`${fieldClass} ${tab === label ? '!border-[#065902] !bg-[#EAF5E9] font-semibold' : ''}`} onClick={() => setTab(label)}>{label}</button>)}</nav>
    {tab === 'Assignments' && <>
      <div className={`${panelClass} flex flex-wrap items-center justify-between gap-3`}><div><h2 className="font-semibold">Try the guest experience</h2><p className="mt-1 text-[#526156]">Guests can see only orders and requests created in their own table session.</p></div><button className={fieldClass} onClick={() => onPreview('guest')}>Preview guest</button></div>
      <div className="grid gap-4 md:grid-cols-2">{actors.map(actor => {
        const fixed = actor.id === 'owner';
        return <section key={actor.id} className={panelClass}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">{actor.name}</h2><p className="mt-1 text-[#526156]">{actor.branch ?? 'Fixed demo identity'} · {actor.assignment.roles.map(roleName).join(' + ') || 'No roles assigned'}</p></div>{actor.id !== 'owner' && <button className={fieldClass} onClick={() => onPreview(actor.id)}>Preview <span className="sr-only">{actor.name}</span></button>}</div>
          {!fixed && <fieldset className="mt-4 border-t border-[#E7ECE7] pt-2"><legend className="font-medium">Assigned roles</legend><div className="grid sm:grid-cols-2">{assignable.map(role => <label key={role} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#065902]" checked={actor.assignment.roles.includes(role)} onChange={e => onAssignment(actor.id, {...actor.assignment, roles: e.target.checked ? [...actor.assignment.roles,role] : actor.assignment.roles.filter(r => r !== role)})}/>{role}</label>)}</div></fieldset>}
          {!fixed && actor.assignment.roles.includes('Kitchen Staff') && <fieldset className="mt-3 border-t border-[#E7ECE7] pt-2"><legend className="font-medium">Assigned stations</legend><div className="grid sm:grid-cols-2">{stations.map(station => <label key={station} className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-[#065902]" checked={actor.assignment.stations.includes(station)} onChange={e => onAssignment(actor.id, {...actor.assignment, stations: e.target.checked ? [...actor.assignment.stations,station] : actor.assignment.stations.filter(s => s !== station)})}/>{station}</label>)}</div></fieldset>}
        </section>;
      })}</div>
    </>}
    {tab === 'Permission matrix' && <section className={panelClass}><h2 className="font-semibold">Permission matrix</h2><p className="mt-1 text-[#526156]">Changes apply immediately. An unavailable permission is outside that role’s scope.</p><div className="mt-4 overflow-x-auto" tabIndex={0} aria-label="Scrollable permission matrix"><table className="w-full text-left"><thead><tr><th scope="col" className="p-3">Permission</th>{roles.map(role => <th scope="col" key={role} className="min-w-24 p-3">{roleName(role)}</th>)}</tr></thead><tbody>{(Object.keys(permissions) as Permission[]).map(permission => <tr key={permission} className="border-t border-[#E7ECE7]"><th scope="row" className="min-w-44 p-3 font-medium">{permissions[permission]}</th>{roles.map(role => {const managerHome=role==='Manager'&&permission==='operations';return <td className="px-3" key={role}>{limits[role].includes(permission) ? <label className="flex min-h-11 min-w-11 items-center"><input aria-label={`${roleName(role)}: ${permissions[permission]}`} type="checkbox" className="h-5 w-5 accent-[#065902]" checked={managerHome||(grants[role] ?? limits[role]).includes(permission)} disabled={managerHome||role === 'Guest' || permission === 'access'} onChange={e => onGrant(role, permission, e.target.checked)}/></label> : <span aria-label="Not available">—</span>}</td>})}</tr>)}</tbody></table></div></section>}
    {tab === 'Audit log' && <section className={panelClass}><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Activity trail</h2><p className="mt-1 text-[#526156]">Role changes, access attempts, and operational updates in this browser.</p></div><input className={fieldClass} type="search" aria-label="Search audit log" placeholder="Search audit log…" value={query} onChange={e => setQuery(e.target.value)}/></div><div className="mt-4 overflow-x-auto" tabIndex={0} aria-label="Scrollable audit log"><table className="w-full text-left"><thead><tr>{['Time','Actor','Action','Target'].map(label => <th scope="col" className="p-3" key={label}>{label}</th>)}</tr></thead><tbody>{matched.map(item => <tr key={item.id} className="border-t border-[#E7ECE7]"><td className="p-3"><time dateTime={item.at}>{new Date(item.at).toLocaleString('en-IN')}</time></td><td className="p-3">{item.actor}<div className="text-[#526156]">{item.roles.join(' + ') || 'No role'}</div></td><td className="p-3">{item.action}</td><td className="p-3 break-words">{item.target}</td></tr>)}</tbody></table>{!matched.length && <p className="p-4 text-[#526156]">No matching activity yet.</p>}</div></section>}
  </div>;
}
