import { useState, useEffect } from 'react';
import { QrCode, Download, FileText, RefreshCw, Plus, Trash2, Copy, Check } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { downloadQrPng, downloadQrCardPdf } from '../../utils/pdfQrCard';

export function TablesQrPage() {
  const { restaurant } = useAuth();
  const [tables, setTables] = useState([]);
  const [tableNumber, setTableNumber] = useState('');
  const [label, setLabel] = useState('');
  const [capacity, setCapacity] = useState(4);
  const [bulkCount, setBulkCount] = useState(5);
  const [copiedId, setCopiedId] = useState('');
  const [error, setError] = useState('');

  const loadTables = async () => {
    try {
      const res = await api.get(`/tables?origin=${encodeURIComponent(window.location.origin)}`);
      setTables(res.data.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadTables();
  }, []);

  const handleAddTable = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/tables', {
        tableNumber,
        label: label || `Table ${tableNumber}`,
        capacity: Number(capacity) || 4,
        origin: window.location.origin,
      });
      setTableNumber('');
      setLabel('');
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBulkAdd = async () => {
    setError('');
    try {
      await api.post('/tables/bulk', {
        count: Number(bulkCount) || 5,
        startFrom: tables.length + 1,
        origin: window.location.origin,
      });
      loadTables();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRegenerate = async (tableId) => {
    await api.put(`/tables/${tableId}`, { regenerateQr: true, origin: window.location.origin });
    loadTables();
  };

  const handleDelete = async (tableId) => {
    await api.delete(`/tables/${tableId}`);
    loadTables();
  };

  const handleCopy = (id, url) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(''), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tables & Branded QR Cards</h2>
          <p className="text-sm text-slate-500">
            Each table receives a cryptographically signed QR URL locked to your restaurant slug.
          </p>
        </div>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <form onSubmit={handleAddTable} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Create Single Table</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Table # (e.g. 5)"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              placeholder="Label (e.g. Patio 5)"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="Seats"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white hover:bg-orange-700"
          >
            <Plus className="h-4 w-4" /> Create Table & QR
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col justify-between space-y-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Bulk Table Generator</h3>
            <p className="text-xs text-slate-500 mt-1">Quickly generate sequential tables with unique QR tokens.</p>
          </div>
          <div className="flex items-center gap-3">
            <input
              type="number"
              min={1}
              max={50}
              value={bulkCount}
              onChange={(e) => setBulkCount(e.target.value)}
              className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button
              type="button"
              onClick={handleBulkAdd}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              <QrCode className="h-4 w-4" /> Generate {bulkCount} Tables
            </button>
          </div>
        </div>
      </div>

      {/* Table Cards Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((tbl) => (
          <div key={tbl._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col items-center text-center">
            <div className="flex w-full items-center justify-between mb-3">
              <span className="rounded-full bg-orange-50 border border-orange-200 px-3 py-0.5 text-xs font-bold text-orange-800">
                {tbl.label}
              </span>
              <span className="text-xs text-slate-500">{tbl.capacity} Seats · {tbl.scanCount} scans</span>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50 p-3">
              <img src={tbl.qrDataUrl} alt={tbl.label} className="h-44 w-44" />
            </div>

            <div className="mt-3 flex w-full items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
              <span className="truncate flex-1 font-mono">{tbl.menuUrl}</span>
              <button type="button" onClick={() => handleCopy(tbl._id, tbl.menuUrl)} className="text-slate-500 hover:text-slate-900">
                {copiedId === tbl._id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>

            <div className="mt-4 grid w-full grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => downloadQrPng(tbl.qrDataUrl, restaurant?.slug || 'menu', tbl.label)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button
                type="button"
                onClick={() => downloadQrCardPdf({ restaurant, table: tbl, menuUrl: tbl.menuUrl })}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-3 py-2 text-xs font-bold text-white hover:bg-orange-700"
              >
                <FileText className="h-3.5 w-3.5" /> Branded PDF
              </button>
            </div>

            <div className="mt-3 flex w-full items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <button
                type="button"
                onClick={() => handleRegenerate(tbl._id)}
                className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Rotate Token
              </button>
              <button
                type="button"
                onClick={() => handleDelete(tbl._id)}
                className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
