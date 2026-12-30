import { useCallback, useEffect, useState } from 'react';
import {
  fetchKitchenTickets,
  updateKitchenItemPrep,
  updateKitchenOrderStatus,
  type KitchenResponse,
} from './api';
import { kitchenStations } from './menuData';

const nextItemPrep: Record<string, string> = {
  New: 'Accepted',
  Accepted: 'Preparing',
  Preparing: 'Ready',
};

const nextOrderStatus: Record<string, [string, string]> = {
  New: ['Accepted', 'Accept ticket'],
  Accepted: ['Preparing', 'Start preparing'],
  Preparing: ['Ready', 'Mark ready'],
  Ready: ['Served', 'Mark served'],
  Served: ['Completed', 'Complete ticket'],
};

export function KitchenPanel({
  branch,
  actorName,
  onNavigate,
  onDataChanged,
  onNotify,
}: {
  branch: string;
  actorName?: string;
  onNavigate: (path: string) => void;
  onDataChanged: () => void;
  onNotify: (msg: string) => void;
}) {
  const [station, setStation] = useState('All');
  const [data, setData] = useState<KitchenResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetchKitchenTickets(branch, station);
      setData(res);
      setError('');
      setLastSync(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Backend unavailable');
    } finally {
      setLoading(false);
    }
  }, [branch, station]);

  useEffect(() => {
    setLoading(true);
    void load();
    const timer = setInterval(() => void load(), 3000);
    return () => clearInterval(timer);
  }, [load]);

  const handleOrderStep = async (orderId: number, status: string) => {
    setBusyId(`order-${orderId}`);
    try {
      await updateKitchenOrderStatus(orderId, status, branch, actorName);
      onNotify(`Order #${orderId} → ${status}`);
      await load();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleItemStep = async (orderId: number, itemIndex: number, prep: string) => {
    setBusyId(`item-${orderId}-${itemIndex}`);
    try {
      await updateKitchenItemPrep(orderId, itemIndex, prep, branch, actorName);
      onNotify(`Item updated → ${prep}`);
      await load();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Item update failed');
    } finally {
      setBusyId(null);
    }
  };

  const counts = data?.counts ?? { total: 0, new: 0, preparing: 0, ready: 0, served: 0 };
  const tickets = data?.tickets ?? [];

  return (
    <div className="min-h-screen bg-[#0D2116] p-4 text-white md:p-7">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#133020] p-4">
        <div className="flex items-center gap-3">
          <img
            src="/dj-cafe-logo.png"
            alt="DJ Cafe 24/7"
            className="h-12 w-12 rounded-full object-cover ring-2 ring-[#E8CFA1]/50"
          />
          <div>
            <h1 className="text-xl font-semibold tracking-tight md:text-2xl">
              DJ Cafe 24/7 — Kitchen Panel
            </h1>
            <p className="text-xs text-[#C7DEC4]">
              {branch} · Live backend sync {lastSync ? `· Updated ${lastSync.toLocaleTimeString('en-IN')}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void load()}
            className="min-h-10 rounded-lg border border-white/20 bg-white/10 px-3.5 text-sm font-medium text-white hover:bg-white/20"
          >
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
              else void document.exitFullscreen?.();
            }}
            className="min-h-10 rounded-lg border border-white/20 bg-white/10 px-3.5 text-sm font-medium text-white hover:bg-white/20"
          >
            Full screen
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="min-h-10 rounded-lg bg-[#D8F0AF] px-3.5 text-sm font-semibold text-[#03462B] hover:brightness-95"
          >
            Admin Panel
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            className="min-h-10 rounded-lg bg-white px-3.5 text-sm font-medium text-[#18251B] hover:brightness-95"
          >
            Dashboard
          </button>
        </div>
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          ['Active', counts.total, 'bg-white/10 text-white'],
          ['New', counts.new, 'bg-orange-500/20 text-orange-200'],
          ['Preparing', counts.preparing, 'bg-amber-500/20 text-amber-100'],
          ['Ready', counts.ready, 'bg-emerald-500/25 text-emerald-200'],
          ['Served', counts.served, 'bg-sky-500/20 text-sky-200'],
        ].map(([label, value, cls]) => (
          <div key={String(label)} className={`rounded-xl border border-white/10 p-3.5 ${cls}`}>
            <p className="text-xs opacity-80">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>

      <div className="mb-6 flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#133020] p-1.5">
        {['All', ...kitchenStations].map((st) => {
          const count = st === 'All' ? counts.total : data?.stationCounts?.[st] || 0;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStation(st)}
              className={`min-h-10 rounded-lg px-3.5 text-xs font-medium transition md:text-sm ${
                station === st
                  ? 'bg-[#D8F0AF] text-[#03462B]'
                  : 'text-[#DCEAD9] hover:bg-white/10'
              }`}
            >
              {st} {count > 0 && <span className="ml-1 opacity-75">({count})</span>}
            </button>
          );
        })}
      </div>

      {error && (
        <div role="alert" className="mb-5 rounded-xl border border-red-400/40 bg-red-900/40 p-4 text-sm text-red-100">
          {error} — Make sure the backend server is running on port 3001 (`npm run dev:backend`).
        </div>
      )}

      {loading && !data ? (
        <div className="py-20 text-center text-[#C7DEC4]">Loading kitchen tickets from backend…</div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/20 bg-white/5 py-24 text-center">
          <p className="text-xl font-medium">All caught up!</p>
          <p className="mt-2 text-sm text-[#C7DEC4]">No active kitchen tickets for {station}.</p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {tickets.map((ticket) => {
            const elapsed = Math.max(0, Math.floor((Date.now() - Date.parse(ticket.time)) / 60000));
            const nextAction = nextOrderStatus[ticket.status];
            return (
              <article
                key={ticket.id}
                className="flex flex-col overflow-hidden rounded-2xl bg-white text-[#18251B] shadow-lg"
              >
                <header
                  className={`border-b p-4 ${
                    ticket.status === 'New'
                      ? 'border-orange-200 bg-orange-50'
                      : ticket.status === 'Ready'
                        ? 'border-emerald-200 bg-emerald-50'
                        : 'border-amber-200 bg-amber-50/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <strong className="text-xl">#{ticket.id}</strong>
                    <span className="rounded-lg bg-[#03462B] px-2.5 py-1 text-xs font-semibold text-white">
                      Table {String(ticket.table).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs font-medium">
                    <span className="rounded-full bg-white px-2.5 py-1 text-[#03462B] shadow-xs">
                      {ticket.status}
                    </span>
                    <span className={elapsed >= 15 ? 'font-semibold text-red-700' : 'text-[#536054]'}>
                      {elapsed} min ago
                    </span>
                  </div>
                </header>

                <div className="flex-1 space-y-3 p-4">
                  {ticket.items.map((item) => {
                    const nextPrep = nextItemPrep[item.prep];
                    return (
                      <div key={item.index} className="rounded-xl border border-[#E7ECE7] bg-[#F9FBF8] p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex gap-2.5">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#03462B] text-xs font-bold text-white">
                              {item.qty}
                            </span>
                            <div>
                              <p className="text-sm font-semibold leading-snug">{item.food.name}</p>
                              <p className="text-xs text-[#647169]">{item.food.station}</p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-[#065902] ring-1 ring-[#DCE6DA]">
                            {item.prep}
                          </span>
                        </div>
                        {item.note && (
                          <p className="mt-2 rounded-md bg-orange-50 px-2 py-1 text-xs text-orange-800">
                            Note: {item.note}
                          </p>
                        )}
                        {nextPrep && (
                          <button
                            type="button"
                            disabled={busyId === `item-${ticket.id}-${item.index}`}
                            onClick={() => void handleItemStep(ticket.id, item.index, nextPrep)}
                            className="mt-2.5 min-h-9 w-full rounded-lg border border-[#065902]/25 bg-white text-xs font-semibold text-[#065902] hover:bg-[#EAF5E9]"
                          >
                            Mark {nextPrep}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {nextAction && (
                  <footer className="border-t border-[#E7ECE7] p-3">
                    <button
                      type="button"
                      disabled={busyId === `order-${ticket.id}`}
                      onClick={() => void handleOrderStep(ticket.id, nextAction[0])}
                      className="min-h-11 w-full rounded-xl bg-[#03462B] text-sm font-semibold text-white hover:brightness-110"
                    >
                      {busyId === `order-${ticket.id}` ? 'Updating…' : nextAction[1]}
                    </button>
                  </footer>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
