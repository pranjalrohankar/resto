import { useCallback, useEffect, useState } from 'react';
import {
  addMenuItemApi,
  addStaffApi,
  deleteMenuItemApi,
  deleteStaffApi,
  fetchAdminOverview,
  recordOrderPaymentApi,
  saveSettingsApi,
  toggleMenuItemAvailability,
  updateKitchenOrderStatus,
  updateServiceRequestApi,
  type AdminOverview,
} from './api';
import { kitchenStations, menuCategories } from './menuData';

const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const orderTotal = (o: AdminOverview['orders'][number]) =>
  Math.max(0, Math.round(o.items.reduce((s, i) => s + i.food.price * i.qty, 0) * 1.05) - (o.discount || 0));

export function AdminPanel({
  branch,
  onNavigate,
  onDataChanged,
  onNotify,
}: {
  branch: string;
  onNavigate: (path: string) => void;
  onDataChanged: () => void;
  onNotify: (msg: string) => void;
}) {
  const [tab, setTab] = useState<'overview' | 'menu' | 'orders' | 'staff' | 'settings'>('overview');
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuQuery, setMenuQuery] = useState('');

  // Quick add menu item state
  const [newDishName, setNewDishName] = useState('');
  const [newDishPrice, setNewDishPrice] = useState('');
  const [newDishCategory, setNewDishCategory] = useState('Maggi Specials');
  const [newDishStation, setNewDishStation] = useState('Maggi Counter');
  const [newDishVeg, setNewDishVeg] = useState(true);

  // Quick add staff state
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('Waiter');

  // Settings form state
  const [settingsDraft, setSettingsDraft] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try {
      const overview = await fetchAdminOverview(branch);
      setData(overview);
      setSettingsDraft(overview.settings || {});
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backend unavailable');
    } finally {
      setLoading(false);
    }
  }, [branch]);

  useEffect(() => {
    setLoading(true);
    void load();
    const timer = setInterval(() => void load(), 5000);
    return () => clearInterval(timer);
  }, [load]);

  const refreshAll = async () => {
    await load();
    onDataChanged();
  };

  if (loading && !data) {
    return (
      <div className="rounded-2xl border border-[#E7ECE7] bg-white p-12 text-center text-sm text-[#647169]">
        Loading DJ Cafe 24/7 Admin Panel from backend…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <img
            src="/dj-cafe-logo.png"
            alt="DJ Cafe 24/7"
            className="h-12 w-12 rounded-full object-cover shadow-sm ring-1 ring-[#03462B]/20"
          />
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-1px]">Admin Control Panel</h1>
            <p className="text-sm text-[#647169]">
              {data?.brand || 'DJ Cafe 24/7'} · {branch} · Live backend management
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refreshAll()}
            className="min-h-10 rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238] hover:bg-[#F7F9F6]"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/kitchen')}
            className="min-h-10 rounded-lg bg-[#03462B] px-4 text-sm font-medium text-white hover:brightness-110"
          >
            Open Kitchen Panel
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/scanner')}
            className="min-h-10 rounded-lg bg-[#EAF5E9] px-4 text-sm font-semibold text-[#065902] hover:brightness-95"
          >
            Table Scanner / QR
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error} — Start the backend server with `npm run dev:backend`.
        </div>
      )}

      <div className="flex flex-wrap gap-1 rounded-xl border border-[#E7ECE7] bg-white p-1">
        {[
          ['overview', 'Overview'],
          ['menu', `Menu (${data?.kpis.menuItems ?? 0})`],
          ['orders', `Orders (${data?.kpis.totalOrders ?? 0})`],
          ['staff', `Staff & Requests (${data?.kpis.openRequests ?? 0})`],
          ['settings', 'Settings'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key as typeof tab)}
            className={`min-h-10 rounded-lg px-4 text-sm font-medium transition ${
              tab === key ? 'bg-[#03462B] text-white' : 'text-[#536054] hover:bg-[#F3F6F1]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {data && tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              ['Total Revenue', money(data.kpis.totalRevenue), `Collected ${money(data.kpis.collected)}`, true],
              ['Active Orders', String(data.kpis.activeOrders), `${data.kpis.totalOrders} total orders`, false],
              ['Occupied Tables', `${data.kpis.occupiedTables} / ${data.kpis.totalTables}`, 'Live floor status', false],
              ['Menu Available', `${data.kpis.availableItems} / ${data.kpis.menuItems}`, `${data.kpis.staffCount} staff members`, false],
            ].map(([label, val, sub, dark]) => (
              <div
                key={String(label)}
                className={`rounded-2xl border border-[#E7ECE7] p-5 ${
                  dark ? 'bg-[#03462B] text-white' : 'bg-white text-[#18251B]'
                }`}
              >
                <p className={`text-xs font-medium ${dark ? 'text-[#C8DEC4]' : 'text-[#647169]'}`}>{label}</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">{val}</p>
                <p className={`mt-1 text-xs ${dark ? 'text-[#C8DEC4]' : 'text-[#647169]'}`}>{sub}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold">Open Service Requests</h2>
                <span className="rounded-full bg-[#FFF3E4] px-2.5 py-0.5 text-xs font-semibold text-[#945000]">
                  {data.kpis.openRequests} open
                </span>
              </div>
              {data.requests.filter((r) => r.status !== 'Completed').length === 0 ? (
                <p className="text-sm text-[#647169]">No pending service requests right now.</p>
              ) : (
                <div className="space-y-3">
                  {data.requests
                    .filter((r) => r.status !== 'Completed')
                    .map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#E7ECE7] p-3 text-sm">
                        <div>
                          <p className="font-semibold">
                            Table {r.table} · {r.type}
                          </p>
                          <p className="text-xs text-[#647169]">Assigned to {r.waiter} · {r.status}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateServiceRequestApi(r.id, 'Completed', branch);
                            onNotify(`Table ${r.table} ${r.type} completed`);
                            await refreshAll();
                          }}
                          className="min-h-9 rounded-lg bg-[#EAF5E9] px-3 text-xs font-semibold text-[#065902]"
                        >
                          Complete
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
              <h2 className="mb-4 text-lg font-semibold">Recent Backend Activity</h2>
              {data.audit.length === 0 ? (
                <p className="text-sm text-[#647169]">No backend actions logged yet.</p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto text-xs">
                  {data.audit.slice(0, 12).map((a) => (
                    <div key={a.id} className="flex justify-between gap-3 border-b border-[#EFF2EF] pb-2">
                      <div>
                        <p className="font-medium text-[#18251B]">{a.action}</p>
                        <p className="text-[#647169]">{a.target}</p>
                      </div>
                      <span className="shrink-0 text-[#647169]">
                        {new Date(a.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {data && tab === 'menu' && (
        <div className="space-y-5">
          <form
            className="grid gap-3 rounded-2xl border border-[#E7ECE7] bg-white p-5 md:grid-cols-6"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await addMenuItemApi({
                  name: newDishName,
                  price: Number(newDishPrice),
                  category: newDishCategory,
                  station: newDishStation,
                  veg: newDishVeg,
                  branch,
                });
                setNewDishName('');
                setNewDishPrice('');
                onNotify(`${newDishName} added to backend menu`);
                await refreshAll();
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Failed to add dish');
              }
            }}
          >
            <input
              required
              placeholder="Dish name"
              value={newDishName}
              onChange={(e) => setNewDishName(e.target.value)}
              className="min-h-10 rounded-lg border border-[#CED9CE] px-3 text-sm md:col-span-2"
            />
            <input
              required
              type="number"
              min={1}
              placeholder="Price (₹)"
              value={newDishPrice}
              onChange={(e) => setNewDishPrice(e.target.value)}
              className="min-h-10 rounded-lg border border-[#CED9CE] px-3 text-sm"
            />
            <select
              value={newDishCategory}
              onChange={(e) => setNewDishCategory(e.target.value)}
              className="min-h-10 rounded-lg border border-[#CED9CE] bg-white px-2 text-sm"
            >
              {menuCategories.filter((c) => c !== 'All').map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              value={newDishStation}
              onChange={(e) => setNewDishStation(e.target.value)}
              className="min-h-10 rounded-lg border border-[#CED9CE] bg-white px-2 text-sm"
            >
              {kitchenStations.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button className="min-h-10 rounded-lg bg-[#03462B] px-4 text-sm font-semibold text-white">
              + Add Dish
            </button>
            <label className="flex items-center gap-2 text-xs text-[#536054] md:col-span-6">
              <input
                type="checkbox"
                checked={newDishVeg}
                onChange={(e) => setNewDishVeg(e.target.checked)}
                className="accent-[#065902]"
              />
              Vegetarian item
            </label>
          </form>

          <div className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
            <input
              value={menuQuery}
              onChange={(e) => setMenuQuery(e.target.value)}
              placeholder="Filter menu items..."
              className="mb-4 min-h-10 w-full max-w-sm rounded-lg border border-[#CED9CE] px-3 text-sm"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-[#E7ECE7] bg-[#F9FBF8] text-xs text-[#647169]">
                    <th className="px-3 py-2.5">Dish</th>
                    <th className="px-3 py-2.5">Category</th>
                    <th className="px-3 py-2.5">Station</th>
                    <th className="px-3 py-2.5">Price</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.foods
                    .filter((f) => `${f.name} ${f.category}`.toLowerCase().includes(menuQuery.toLowerCase()))
                    .map((f) => (
                      <tr key={f.id} className="border-b border-[#EFF2EF] last:border-0">
                        <td className="px-3 py-3 font-medium">
                          <span
                            className={`mr-2 inline-block h-2 w-2 rounded-full ${
                              f.veg === false ? 'bg-red-600' : 'bg-green-600'
                            }`}
                          />
                          {f.name}
                        </td>
                        <td className="px-3 py-3 text-[#647169]">{f.category}</td>
                        <td className="px-3 py-3 text-[#647169]">{f.station}</td>
                        <td className="px-3 py-3">
                          {f.halfPrice && f.fullPrice
                            ? `${money(f.halfPrice)} / ${money(f.fullPrice)}`
                            : money(f.price)}
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await toggleMenuItemAvailability(f.id, !f.available, branch);
                              onNotify(`${f.name} marked ${!f.available ? 'Available' : 'Sold out'}`);
                              await refreshAll();
                            }}
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              f.available ? 'bg-[#EAF5E9] text-[#065902]' : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {f.available ? 'Available' : 'Sold out'}
                          </button>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteMenuItemApi(f.id, branch);
                              onNotify(`${f.name} removed`);
                              await refreshAll();
                            }}
                            className="text-xs font-medium text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {data && tab === 'orders' && (
        <div className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm">
              <thead>
                <tr className="border-y border-[#E7ECE7] bg-[#F9FBF8] text-xs text-[#647169]">
                  <th className="px-3 py-2.5">Order</th>
                  <th className="px-3 py-2.5">Table</th>
                  <th className="px-3 py-2.5">Items</th>
                  <th className="px-3 py-2.5">Total</th>
                  <th className="px-3 py-2.5">Paid</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Quick Action</th>
                </tr>
              </thead>
              <tbody>
                {data.orders.map((o) => {
                  const totalAmt = orderTotal(o);
                  const due = Math.max(0, totalAmt - o.paid);
                  return (
                    <tr key={o.id} className="border-b border-[#EFF2EF] last:border-0">
                      <td className="px-3 py-3 font-semibold">#{o.id}</td>
                      <td className="px-3 py-3">Table {o.table}</td>
                      <td className="max-w-52 truncate px-3 py-3 text-[#647169]">
                        {o.items.map((i) => `${i.qty}× ${i.food.name}`).join(', ')}
                      </td>
                      <td className="px-3 py-3 font-medium">{money(totalAmt)}</td>
                      <td className="px-3 py-3 text-[#065902]">{money(o.paid)}</td>
                      <td className="px-3 py-3">
                        <span className="rounded-full bg-[#EAF5E9] px-2.5 py-1 text-xs font-medium text-[#065902]">
                          {o.status}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex gap-2">
                          {o.status !== 'Completed' && o.status !== 'Cancelled' && due > 0 && (
                            <button
                              type="button"
                              onClick={async () => {
                                await recordOrderPaymentApi(o.id, branch, 'UPI', due);
                                onNotify(`Order #${o.id} settled (${money(due)})`);
                                await refreshAll();
                              }}
                              className="rounded-lg bg-[#03462B] px-3 py-1.5 text-xs font-medium text-white"
                            >
                              Mark Paid
                            </button>
                          )}
                          {o.status === 'New' && (
                            <button
                              type="button"
                              onClick={async () => {
                                await updateKitchenOrderStatus(o.id, 'Preparing', branch, 'Admin');
                                onNotify(`Order #${o.id} sent to kitchen`);
                                await refreshAll();
                              }}
                              className="rounded-lg border border-[#CED9CE] px-3 py-1.5 text-xs font-medium"
                            >
                              Start Prep
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {data && tab === 'staff' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
            <h2 className="mb-4 text-lg font-semibold">Manage Staff</h2>
            <form
              className="mb-4 grid gap-2 sm:grid-cols-2"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  await addStaffApi({
                    name: newStaffName,
                    email: newStaffEmail,
                    role: newStaffRole,
                    branch,
                  });
                  setNewStaffName('');
                  setNewStaffEmail('');
                  onNotify('Staff member added');
                  await refreshAll();
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Failed to add staff');
                }
              }}
            >
              <input
                required
                placeholder="Name"
                value={newStaffName}
                onChange={(e) => setNewStaffName(e.target.value)}
                className="min-h-10 rounded-lg border border-[#CED9CE] px-3 text-sm"
              />
              <input
                required
                type="email"
                placeholder="Email"
                value={newStaffEmail}
                onChange={(e) => setNewStaffEmail(e.target.value)}
                className="min-h-10 rounded-lg border border-[#CED9CE] px-3 text-sm"
              />
              <select
                value={newStaffRole}
                onChange={(e) => setNewStaffRole(e.target.value)}
                className="min-h-10 rounded-lg border border-[#CED9CE] bg-white px-2 text-sm"
              >
                <option>Waiter</option>
                <option>Kitchen Staff</option>
                <option>Cashier</option>
                <option>Manager</option>
                <option>Branch Admin</option>
              </select>
              <button className="min-h-10 rounded-lg bg-[#03462B] px-4 text-sm font-semibold text-white">
                + Add Staff
              </button>
            </form>
            <div className="space-y-2">
              {data.staff.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#E7ECE7] p-3 text-sm">
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    <p className="text-xs text-[#647169]">
                      {s.role} · {s.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteStaffApi(s.id, branch);
                      onNotify(`${s.name} removed`);
                      await refreshAll();
                    }}
                    className="text-xs font-medium text-red-700 hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
            <h2 className="mb-4 text-lg font-semibold">All Service Requests</h2>
            <div className="space-y-2">
              {data.requests.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl border border-[#E7ECE7] p-3 text-sm">
                  <div>
                    <p className="font-semibold">
                      Table {r.table} · {r.type}
                    </p>
                    <p className="text-xs text-[#647169]">
                      {r.waiter} · {r.status}
                    </p>
                  </div>
                  {r.status !== 'Completed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateServiceRequestApi(r.id, 'Completed', branch);
                        onNotify(`Request #${r.id} completed`);
                        await refreshAll();
                      }}
                      className="rounded-lg bg-[#EAF5E9] px-3 py-1.5 text-xs font-semibold text-[#065902]"
                    >
                      Mark Done
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {data && tab === 'settings' && (
        <form
          className="rounded-2xl border border-[#E7ECE7] bg-white p-6"
          onSubmit={async (e) => {
            e.preventDefault();
            await saveSettingsApi(settingsDraft, branch);
            onNotify('Settings saved to backend');
            await refreshAll();
          }}
        >
          <h2 className="mb-4 text-lg font-semibold">Cafe Settings ({branch})</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {['Restaurant name', 'Tagline', 'Email', 'Phone', 'Address', 'Tax rate'].map((key) => (
              <label key={key} className="text-sm font-medium">
                {key}
                <input
                  value={settingsDraft[key] || ''}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, [key]: e.target.value })}
                  className="mt-1.5 min-h-10 w-full rounded-lg border border-[#CED9CE] px-3 font-normal"
                />
              </label>
            ))}
          </div>
          <button className="mt-5 min-h-11 rounded-lg bg-[#03462B] px-6 text-sm font-semibold text-white">
            Save Settings to Backend
          </button>
        </form>
      )}
    </div>
  );
}
