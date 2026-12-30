import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import QRCode from 'qrcode';
import { createTableInBackend, fetchNetworkInfo, scanTableCode, type ScanResult } from './api';

export type ScannerTable = {
  id: number;
  seats: number;
  status: string;
  waiter: string;
  floor: string;
};

type StaffOption = {
  id: number;
  name: string;
};

export function tableGuestUrl(tableNo: number, branch?: string, baseUrl?: string) {
  const origin = (baseUrl || window.location.origin).replace(/\/+$/, '');
  const params = new URLSearchParams({ table: String(tableNo) });
  if (branch) params.set('branch', branch);
  return `${origin}/guest/menu?${params.toString()}`;
}

export function TableQrCode({
  tableNo,
  branch,
  size = 180,
  baseUrl,
}: {
  tableNo: number;
  branch?: string;
  size?: number;
  baseUrl?: string;
}) {
  const [dataUrl, setDataUrl] = useState('');
  const url = tableGuestUrl(tableNo, branch, baseUrl);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(url, {
      width: size,
      margin: 2,
      color: { dark: '#03462B', light: '#FFFFFF' },
    })
      .then((img) => {
        if (active) setDataUrl(img);
      })
      .catch(() => {
        if (active) setDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        style={{ width: size, height: size }}
        className="flex items-center justify-center rounded-xl border border-dashed border-[#CED9CE] bg-[#F7F9F6] text-xs text-[#647169]"
      >
        Generating QR…
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={`QR code for Table ${tableNo}`}
      className="rounded-xl border border-[#E7ECE7] bg-white p-1.5"
    />
  );
}

async function downloadTableQr(tableNo: number, branch?: string, baseUrl?: string) {
  const url = tableGuestUrl(tableNo, branch, baseUrl);
  const dataUrl = await QRCode.toDataURL(url, {
    width: 600,
    margin: 3,
    color: { dark: '#03462B', light: '#FFFFFF' },
  });
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = `djcafe247-table-${tableNo}-qr.png`;
  a.click();
}

function parseTableNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed) || trimmed.includes('table=')) {
    try {
      const normalized = trimmed.startsWith('http')
        ? trimmed
        : `http://local${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
      const u = new URL(normalized);
      const t = u.searchParams.get('table') || u.searchParams.get('tableno') || u.searchParams.get('tableNo');
      if (t && Number.isInteger(Number(t)) && Number(t) > 0) return Number(t);
    } catch {
      // fall through
    }
  }
  const m = trimmed.match(/(\d+)/);
  if (m && Number(m[1]) > 0) return Number(m[1]);
  return null;
}

export function TableScanner({
  tables,
  staff,
  branch,
  branches,
  guestMode = false,
  initialMode = 'gallery',
  apiOnline,
  onTableAdded,
  onOpenGuestTable,
  onNotify,
}: {
  tables: ScannerTable[];
  staff: StaffOption[];
  branch: string;
  branches: string[];
  guestMode?: boolean;
  initialMode?: 'scan' | 'add' | 'gallery';
  apiOnline: boolean;
  onTableAdded: (table: ScannerTable, targetBranch: string) => void;
  onOpenGuestTable: (tableNo: number) => void;
  onNotify: (message: string) => void;
}) {
  const [mode, setMode] = useState<'scan' | 'add' | 'gallery'>(guestMode ? 'scan' : initialMode);
  const [qrBaseUrl, setQrBaseUrl] = useState(window.location.origin);
  const [lanUrl, setLanUrl] = useState('');
  const [manualInput, setManualInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [busy, setBusy] = useState(false);
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  // Add-table form state (used both in "Add Table + QR" tab and inline when a scanned table isn't found)
  const suggestedNext = Math.max(0, ...tables.map((t) => t.id)) + 1;
  const [newTableNo, setNewTableNo] = useState(String(suggestedNext));
  const [newSeats, setNewSeats] = useState('4');
  const [newFloor, setNewFloor] = useState('Ground Floor');
  const [newWaiter, setNewWaiter] = useState(staff[0]?.name || 'Unassigned');
  const [newBranch, setNewBranch] = useState(branch);
  const [createdTable, setCreatedTable] = useState<{ table: ScannerTable; branch: string } | null>(null);
  const [gallerySearch, setGallerySearch] = useState('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setNewBranch(branch);
  }, [branch]);

  useEffect(() => {
    let mounted = true;
    void fetchNetworkInfo().then((info) => {
      if (!mounted || !info) return;
      setLanUrl(info.lanUrl);
      if (window.location.hostname === 'localhost' && info.lanUrl && info.lanUrl !== 'http://localhost:5173') {
        setQrBaseUrl(info.lanUrl);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const handleResolveCode = async (rawCode: string, source: 'camera' | 'manual' | 'upload') => {
    setErrorMsg('');
    setBusy(true);
    try {
      if (apiOnline) {
        const result = await scanTableCode(rawCode, source, branch);
        setScanResult(result);
        if (!result.found) {
          setNewTableNo(String(result.tableNo));
          setNewBranch(result.branch || branch);
        } else {
          onNotify(`Table ${result.tableNo} found in ${result.branch}`);
        }
      } else {
        const num = parseTableNumber(rawCode);
        if (!num) {
          setErrorMsg('Please enter or scan a valid table number (for example: 12 or Table 12).');
          return;
        }
        const match = tables.find((t) => t.id === num);
        if (match) {
          setScanResult({
            found: true,
            tableNo: num,
            branch,
            source,
            table: match,
            activeOrders: 0,
            guestPath: `/guest/menu?table=${num}`,
          });
          onNotify(`Table ${num} found (offline mode)`);
        } else {
          setScanResult({
            found: false,
            tableNo: num,
            branch,
            source,
            message: `Table ${num} is not registered yet. Add it below.`,
          });
          setNewTableNo(String(num));
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to scan table code');
    } finally {
      setBusy(false);
    }
  };

  const startCamera = async () => {
    setCameraError('');
    setErrorMsg('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. You can upload a QR image or enter the table number below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
        tickScan();
      });
    } catch {
      setCameraError('Could not access camera permission. Please allow camera access, upload a QR image, or enter the table number manually.');
    }
  };

  const tickScan = () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;

    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });
        if (decoded?.data) {
          stopCamera();
          setManualInput(decoded.data);
          void handleResolveCode(decoded.data, 'camera');
          return;
        }
      }
    }
    rafRef.current = requestAnimationFrame(tickScan);
  };

  const handleUploadQr = (file: File) => {
    setErrorMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded?.data) {
          setErrorMsg('No QR code detected in that image. Try a clearer photo or enter the table number manually.');
          return;
        }
        setManualInput(decoded.data);
        void handleResolveCode(decoded.data, 'upload');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleAddTable = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const tableNo = Number(newTableNo);
    const seats = Math.max(1, Number(newSeats) || 4);
    if (!Number.isInteger(tableNo) || tableNo <= 0) {
      setErrorMsg('Please enter a valid positive whole table number.');
      return;
    }

    setBusy(true);
    try {
      let table: ScannerTable = {
        id: tableNo,
        seats,
        status: 'Available',
        waiter: newWaiter || 'Unassigned',
        floor: newFloor || 'Ground Floor',
      };
      let targetBranch = newBranch;

      if (apiOnline) {
        const created = await createTableInBackend({
          tableNo,
          seats,
          floor: table.floor,
          waiter: table.waiter,
          branch: newBranch,
        });
        table = created.table;
        targetBranch = created.branch;
      } else if (tables.some((t) => t.id === tableNo)) {
        throw new Error(`Table ${tableNo} already exists in ${branch}.`);
      }

      onTableAdded(table, targetBranch);
      setCreatedTable({ table, branch: targetBranch });
      setScanResult({
        found: true,
        tableNo: table.id,
        branch: targetBranch,
        source: 'manual',
        table,
        activeOrders: 0,
        guestPath: `/guest/menu?table=${table.id}`,
      });
      setNewTableNo(String(Math.max(tableNo, ...tables.map((t) => t.id)) + 1));
      onNotify(`Table ${table.id} added with QR code ready`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to add table');
    } finally {
      setBusy(false);
    }
  };

  const filteredTables = tables.filter((t) =>
    `${t.id} ${t.floor} ${t.waiter} ${t.status}`.toLowerCase().includes(gallerySearch.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-1px]">
            {guestMode ? 'Scan your table' : 'Table QR Scanner & Generator'}
          </h1>
          <p className="mt-1 text-sm text-[#647169]">
            {guestMode
              ? 'Scan your table QR code or enter your table number to view the menu and order.'
              : 'Scan a table QR code, look up any table number, or add a new table number with an instant scannable QR code.'}
          </p>
        </div>
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ${
            apiOnline ? 'bg-[#EAF5E9] text-[#065902]' : 'bg-[#FFF3E4] text-[#945000]'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-current" />
          {apiOnline ? 'Backend API connected' : 'Local fallback mode'}
        </span>
      </div>

      {!guestMode && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE5D9] bg-[#F4F8F2] p-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#065902]">
              QR Code Base URL (Phone Scanning)
            </p>
            <p className="mt-0.5 text-xs text-[#536054]">
              When guests scan a QR code on their phone (same Wi-Fi), it opens the menu using this address.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="QR Code Base URL"
              value={qrBaseUrl}
              onChange={(e) => setQrBaseUrl(e.target.value)}
              className="min-h-10 w-64 rounded-lg border border-[#CED9CE] bg-white px-3 text-xs font-medium"
            />
            {lanUrl && lanUrl !== qrBaseUrl && (
              <button
                type="button"
                onClick={() => setQrBaseUrl(lanUrl)}
                className="min-h-10 rounded-lg bg-[#03462B] px-3 text-xs font-medium text-white"
              >
                Use Phone Wi-Fi IP
              </button>
            )}
            <button
              type="button"
              onClick={() => setQrBaseUrl(window.location.origin)}
              className="min-h-10 rounded-lg border border-[#CED9CE] bg-white px-3 text-xs font-medium text-[#344238]"
            >
              Use Localhost
            </button>
          </div>
        </div>
      )}

      {!guestMode && (
        <div className="flex flex-wrap gap-1 rounded-xl border border-[#E7ECE7] bg-white p-1">
          {[
            ['gallery', `All Table QR Codes (${tables.length})`],
            ['add', 'Add Table Number + QR'],
            ['scan', 'Scan Table QR'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key as 'scan' | 'add' | 'gallery');
                setErrorMsg('');
                if (key !== 'scan') stopCamera();
              }}
              className={`min-h-11 rounded-lg px-4 text-sm font-medium transition ${
                mode === key ? 'bg-[#03462B] text-white' : 'text-[#536054] hover:bg-[#F3F6F1]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {mode === 'scan' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
            <h2 className="text-lg font-semibold">Camera & QR Image Scanner</h2>
            <p className="mt-1 text-sm text-[#647169]">
              Point your camera at a DJ Cafe 24/7 table QR code or upload a QR screenshot.
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#E7ECE7] bg-[#102419]">
              {cameraActive ? (
                <div className="relative">
                  <video ref={videoRef} playsInline muted className="h-72 w-full object-cover" />
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="h-44 w-44 rounded-2xl border-2 border-[#D8F0AF] shadow-[0_0_0_999px_rgba(16,36,25,0.45)]" />
                  </div>
                </div>
              ) : (
                <div className="flex h-64 flex-col items-center justify-center gap-3 px-6 text-center text-white">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
                      <rect x="7" y="7" width="4" height="4" />
                      <rect x="13" y="7" width="4" height="4" />
                      <rect x="7" y="13" width="4" height="4" />
                      <path d="M13 13h4v4" />
                    </svg>
                  </div>
                  <p className="text-sm text-green-100">Ready to scan a table QR code</p>
                </div>
              )}
              <canvas ref={canvasRef} className="hidden" />
            </div>

            {cameraError && <p className="mt-3 text-sm text-[#945000]">{cameraError}</p>}

            <div className="mt-4 flex flex-wrap gap-3">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={() => void startCamera()}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-[#065902] px-4 text-sm font-medium text-white hover:brightness-95"
                >
                  Start camera scanner
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#18251B]"
                >
                  Stop camera
                </button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadQr(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238] hover:bg-[#F7F9F6]"
              >
                Upload QR image
              </button>
            </div>

            <form
              className="mt-6 border-t border-[#E7ECE7] pt-5"
              onSubmit={(e) => {
                e.preventDefault();
                void handleResolveCode(manualInput, 'manual');
              }}
            >
              <label className="block text-sm font-medium text-[#18251B]">
                Or enter table number (`tableno`) / QR link
                <div className="mt-2 flex gap-2">
                  <input
                    required
                    value={manualInput}
                    onChange={(e) => setManualInput(e.target.value)}
                    placeholder="e.g. 5 or Table 12"
                    className="min-h-11 flex-1 rounded-lg border border-[#CED9CE] bg-white px-3 text-sm outline-none focus:border-[#065902]"
                  />
                  <button
                    disabled={busy}
                    className="min-h-11 rounded-lg bg-[#03462B] px-5 text-sm font-medium text-white hover:brightness-95"
                  >
                    {busy ? 'Checking…' : 'Find Table'}
                  </button>
                </div>
              </label>
            </form>
          </section>

          <section className="rounded-2xl border border-[#E7ECE7] bg-white p-5">
            <h2 className="text-lg font-semibold">Scan Result</h2>
            {!scanResult ? (
              <div className="mt-5 flex min-h-72 flex-col items-center justify-center rounded-xl border border-dashed border-[#CED9CE] bg-[#F7F9F6] p-6 text-center text-sm text-[#647169]">
                <p className="font-medium text-[#344238]">Waiting for a scan or table number</p>
                <p className="mt-2 max-w-xs">
                  Scan a QR code or enter a table number. If the table doesn&apos;t exist yet, you can add it right here.
                </p>
              </div>
            ) : scanResult.found && scanResult.table ? (
              <div className="mt-4 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EAF5E9] p-4">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-[#065902]">
                      Table verified · {scanResult.branch}
                    </p>
                    <h3 className="mt-1 text-2xl font-semibold text-[#03462B]">
                      Table {String(scanResult.table.id).padStart(2, '0')}
                    </h3>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#065902]">
                    {scanResult.table.status}
                  </span>
                </div>

                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <TableQrCode tableNo={scanResult.table.id} branch={scanResult.branch} size={156} baseUrl={qrBaseUrl} />
                  <div className="flex-1 space-y-2 text-sm">
                    <p>
                      <span className="text-[#647169]">Floor:</span> <strong>{scanResult.table.floor}</strong>
                    </p>
                    <p>
                      <span className="text-[#647169]">Seats:</span> <strong>{scanResult.table.seats}</strong>
                    </p>
                    <p>
                      <span className="text-[#647169]">Waiter:</span> <strong>{scanResult.table.waiter}</strong>
                    </p>
                    <p>
                      <span className="text-[#647169]">Active orders:</span>{' '}
                      <strong>{scanResult.activeOrders ?? 0}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenGuestTable(scanResult.table!.id)}
                    className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-[#065902] px-4 text-sm font-medium text-white hover:brightness-95"
                  >
                    Open Guest Menu (Table {scanResult.table.id}) →
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadTableQr(scanResult.table!.id, scanResult.branch, qrBaseUrl)}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238]"
                  >
                    Download QR
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(tableGuestUrl(scanResult.table!.id, scanResult.branch, qrBaseUrl));
                      onNotify(`Copied link for Table ${scanResult.table!.id}`);
                    }}
                    className="inline-flex min-h-11 items-center justify-center rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238]"
                  >
                    Copy Link
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="rounded-xl border border-amber-200 bg-[#FFF3E4] p-4 text-sm text-[#945000]">
                  <strong>Table {scanResult.tableNo} not found.</strong>{' '}
                  {guestMode
                    ? 'Ask a staff member to register this table number, or try another table number.'
                    : 'Register this table number below to add it to your floor and generate its QR code.'}
                </div>

                {!guestMode && (
                  <form onSubmit={(e) => void handleAddTable(e)} className="space-y-3 rounded-xl border border-[#E7ECE7] bg-[#F7F9F6] p-4">
                    <h3 className="font-semibold text-[#18251B]">Add Table {scanResult.tableNo} Now</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-sm">
                        Table Number (`tableno`)
                        <input
                          required
                          type="number"
                          min={1}
                          value={newTableNo}
                          onChange={(e) => setNewTableNo(e.target.value)}
                          className="mt-1 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3"
                        />
                      </label>
                      <label className="text-sm">
                        Seats
                        <input
                          required
                          type="number"
                          min={1}
                          value={newSeats}
                          onChange={(e) => setNewSeats(e.target.value)}
                          className="mt-1 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3"
                        />
                      </label>
                      <label className="text-sm">
                        Floor
                        <select
                          value={newFloor}
                          onChange={(e) => setNewFloor(e.target.value)}
                          className="mt-1 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3"
                        >
                          <option>Ground Floor</option>
                          <option>First Floor</option>
                          <option>Rooftop</option>
                          <option>Outdoor Patio</option>
                        </select>
                      </label>
                      <label className="text-sm">
                        Waiter
                        <select
                          value={newWaiter}
                          onChange={(e) => setNewWaiter(e.target.value)}
                          className="mt-1 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3"
                        >
                          <option>Unassigned</option>
                          {staff.map((s) => (
                            <option key={s.id} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                    <button
                      disabled={busy}
                      className="min-h-11 w-full rounded-lg bg-[#065902] px-4 text-sm font-semibold text-white hover:brightness-95"
                    >
                      {busy ? 'Adding table…' : `Add Table #${newTableNo} & Generate QR`}
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      )}

      {!guestMode && mode === 'add' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[#E7ECE7] bg-white p-6">
            <h2 className="text-lg font-semibold">Add New Table Number</h2>
            <p className="mt-1 text-sm text-[#647169]">
              Create a table with its custom number (`tableno`) and get a scannable QR code immediately.
            </p>
            <form onSubmit={(e) => void handleAddTable(e)} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Table Number (`tableno`)
                  <input
                    required
                    type="number"
                    min={1}
                    value={newTableNo}
                    onChange={(e) => setNewTableNo(e.target.value)}
                    placeholder="e.g. 25"
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-[#CED9CE] px-3 font-normal"
                  />
                </label>
                <label className="text-sm font-medium">
                  Seats
                  <input
                    required
                    type="number"
                    min={1}
                    value={newSeats}
                    onChange={(e) => setNewSeats(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-[#CED9CE] px-3 font-normal"
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium">
                  Branch
                  <select
                    value={newBranch}
                    onChange={(e) => setNewBranch(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3 font-normal"
                  >
                    {branches.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-medium">
                  Floor
                  <select
                    value={newFloor}
                    onChange={(e) => setNewFloor(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3 font-normal"
                  >
                    <option>Ground Floor</option>
                    <option>First Floor</option>
                    <option>Rooftop</option>
                    <option>Outdoor Patio</option>
                  </select>
                </label>
              </div>
              <label className="block text-sm font-medium">
                Assigned Waiter
                <select
                  value={newWaiter}
                  onChange={(e) => setNewWaiter(e.target.value)}
                  className="mt-1.5 min-h-11 w-full rounded-lg border border-[#CED9CE] bg-white px-3 font-normal"
                >
                  <option>Unassigned</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                disabled={busy}
                className="min-h-12 w-full rounded-lg bg-[#065902] px-4 text-sm font-semibold text-white hover:brightness-95"
              >
                {busy ? 'Saving to backend…' : `Create Table #${newTableNo || '?'} & Generate QR`}
              </button>
            </form>
          </section>

          <section className="flex flex-col items-center justify-center rounded-2xl border border-[#E7ECE7] bg-white p-6 text-center">
            {createdTable ? (
              <>
                <span className="rounded-full bg-[#EAF5E9] px-3 py-1 text-xs font-semibold text-[#065902]">
                  QR Code Ready · {createdTable.branch}
                </span>
                <h3 className="mt-3 text-2xl font-semibold">Table {String(createdTable.table.id).padStart(2, '0')}</h3>
                <p className="mt-1 text-sm text-[#647169]">
                  {createdTable.table.seats} seats · {createdTable.table.floor} · {createdTable.table.waiter}
                </p>
                <div className="my-5">
                  <TableQrCode tableNo={createdTable.table.id} branch={createdTable.branch} size={210} baseUrl={qrBaseUrl} />
                </div>
                <p className="mb-4 max-w-xs break-all text-xs text-[#647169]">
                  {tableGuestUrl(createdTable.table.id, createdTable.branch, qrBaseUrl)}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void downloadTableQr(createdTable.table.id, createdTable.branch, qrBaseUrl)}
                    className="min-h-11 rounded-lg bg-[#065902] px-4 text-sm font-medium text-white"
                  >
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGuestTable(createdTable.table.id)}
                    className="min-h-11 rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238]"
                  >
                    Test Guest View →
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="min-h-11 rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238]"
                  >
                    Print Card
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-2 text-sm text-[#647169]">
                <p className="text-base font-medium text-[#18251B]">Preview QR Code</p>
                <div className="my-4 flex justify-center">
                  <TableQrCode
                    tableNo={Number(newTableNo) > 0 ? Number(newTableNo) : 1}
                    branch={newBranch}
                    size={190}
                    baseUrl={qrBaseUrl}
                  />
                </div>
                <p>Fill out the form and click Create to save this table to the backend.</p>
              </div>
            )}
          </section>
        </div>
      )}

      {!guestMode && mode === 'gallery' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={gallerySearch}
              onChange={(e) => setGallerySearch(e.target.value)}
              placeholder="Search table number, floor, or waiter..."
              className="min-h-11 w-full max-w-sm rounded-lg border border-[#E7ECE7] bg-white px-3 text-sm outline-none focus:border-[#065902]"
            />
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-11 rounded-lg border border-[#E7ECE7] bg-white px-4 text-sm font-medium text-[#344238]"
            >
              Print All QR Cards
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTables.map((t) => (
              <article
                key={t.id}
                className="flex flex-col items-center rounded-2xl border border-[#E7ECE7] bg-white p-5 text-center shadow-xs transition hover:border-[#065902]/40 hover:shadow-md"
              >
                <img
                  src="/dj-cafe-logo.png"
                  alt="DJ Cafe 24/7"
                  className="mb-2 h-10 w-10 rounded-full object-cover ring-1 ring-[#03462B]/20"
                />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#065902]">
                  DJ Cafe 24/7 · {branch}
                </span>
                <h3 className="mt-1 text-xl font-bold tracking-tight">Table {String(t.id).padStart(2, '0')}</h3>
                <p className="mt-0.5 text-xs text-[#647169]">
                  Scan to view menu &amp; place order
                </p>
                <div className="my-3">
                  <TableQrCode tableNo={t.id} branch={branch} size={156} baseUrl={qrBaseUrl} />
                </div>
                <p className="mb-3 text-[11px] text-[#647169]">
                  {t.seats} seats · {t.floor}
                </p>
                <div className="flex w-full gap-2">
                  <button
                    type="button"
                    onClick={() => void downloadTableQr(t.id, branch, qrBaseUrl)}
                    className="min-h-10 flex-1 rounded-lg border border-[#E7ECE7] bg-white text-xs font-medium text-[#344238] hover:bg-[#F7F9F6]"
                  >
                    Download PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenGuestTable(t.id)}
                    className="min-h-10 flex-1 rounded-lg bg-[#03462B] text-xs font-medium text-white hover:brightness-110"
                  >
                    Open Menu →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
