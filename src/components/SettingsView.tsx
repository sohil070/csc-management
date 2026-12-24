import { useRef, useState, type FormEvent } from 'react';
import { Download, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import type { BusinessSettings, CscDatabase } from '../types';
import { toDateKey } from '../utils/format';
import { ConfirmDialog } from './ui/Modal';

interface SettingsViewProps {
  db: CscDatabase;
  onUpdateSettings: (updates: Partial<BusinessSettings>) => void;
  onImportDatabase: (data: CscDatabase) => boolean;
  onResetToSeed: () => void;
  onClearAllRecords: () => void;
  onNotify: (msg: string) => void;
}

export function SettingsView({
  db,
  onUpdateSettings,
  onImportDatabase,
  onResetToSeed,
  onClearAllRecords,
  onNotify,
}: SettingsViewProps) {
  const [form, setForm] = useState<BusinessSettings>(db.settings);
  const [newOperator, setNewOperator] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      businessName: form.businessName.trim() || 'Sanskar Cyber Cafe',
      location: form.location.trim() || 'Murwas, Madhya Pradesh, India',
      contact: form.contact.trim(),
      website: form.website.trim(),
      receiptFooter: form.receiptFooter.trim(),
    });
    onNotify('Saved business profile');
  };

  const handleAddOperator = () => {
    const name = newOperator.trim();
    if (!name) return;
    if (db.settings.operators.some((o) => o.toLowerCase() === name.toLowerCase())) {
      setNewOperator('');
      return;
    }
    const updated = [...db.settings.operators, name];
    onUpdateSettings({ operators: updated });
    setForm((f) => ({ ...f, operators: updated }));
    setNewOperator('');
    onNotify(`Added operator ${name}`);
  };

  const handleRemoveOperator = (name: string) => {
    if (db.settings.operators.length <= 1) return;
    const updated = db.settings.operators.filter((o) => o !== name);
    onUpdateSettings({ operators: updated });
    setForm((f) => ({ ...f, operators: updated }));
    onNotify(`Removed operator ${name}`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sanskar-csc-backup-${toDateKey(new Date().toISOString())}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('Downloaded full JSON backup');
  };

  const handleImportFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as CscDatabase;
        const ok = onImportDatabase(parsed);
        if (ok) {
          setForm(parsed.settings);
          onNotify('Backup restored successfully');
        } else {
          onNotify('Invalid backup file format');
        }
      } catch {
        onNotify('Could not parse backup file');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Settings & Backup</h1>
        <p className="mt-1 text-sm text-[#64748B]">
          All records are saved locally in this browser. Download regular JSON backups for safety.
        </p>
      </div>

      {/* Business Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#E2E7EE] rounded-xl p-6 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#0F172A] pb-3 border-b border-[#E2E7EE]">
          Business Details (Receipt Header)
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Business Name</label>
            <input
              type="text"
              value={form.businessName}
              onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Contact Number</label>
            <input
              type="text"
              value={form.contact}
              onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
              className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Website</label>
            <input
              type="text"
              value={form.website}
              onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#475569] mb-1">Receipt Footer</label>
          <input
            type="text"
            value={form.receiptFooter}
            onChange={(e) => setForm((f) => ({ ...f, receiptFooter: e.target.value }))}
            className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Operators */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A] pb-3 border-b border-[#E2E7EE]">
          Operators
        </h2>
        <div className="divide-y divide-[#E2E7EE]">
          {db.settings.operators.map((op) => (
            <div key={op} className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <span className="text-[#0F172A] font-medium">{op}</span>
              {db.settings.operators.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOperator(op)}
                  className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                  aria-label={`Remove ${op}`}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-2">
          <input
            type="text"
            value={newOperator}
            onChange={(e) => setNewOperator(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddOperator();
              }
            }}
            placeholder="Add operator name"
            className="flex-1 px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
          />
          <button
            type="button"
            onClick={handleAddOperator}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add
          </button>
        </div>
      </section>

      {/* Backup & Data */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl p-6 space-y-4">
        <div className="pb-3 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#0F172A]">Local Data Backup</h2>
          <span className="text-xs text-[#64748B] tabular-nums">
            {db.customers.length} customers · {db.services.length} services ·{' '}
            {db.transactions.length} transactions · {db.ledgerEntries.length} ledger items
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download Backup (JSON)
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Restore Backup (JSON)
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              handleImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>

        <div className="pt-4 mt-2 border-t border-[#E2E7EE] flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#475569] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore Sample Data
          </button>
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#B91C1C] bg-white border border-[#FECACA] rounded-lg hover:bg-[#FEF2F2] cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All Records
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetToSeed();
          onNotify('Restored sample CSC data');
        }}
        title="Restore Sample Data"
        message="This will replace your current records with the default Sanskar Cyber Cafe sample dataset. Download a JSON backup first if you need to keep your edits."
        confirmLabel="Restore Sample Data"
      />

      <ConfirmDialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        onConfirm={() => {
          onClearAllRecords();
          onNotify('Cleared customers, transactions, and ledger entries');
        }}
        title="Clear All Records"
        message="This will remove all customers, transactions, and income/expense entries while keeping your service catalog and shop settings. This cannot be undone."
        confirmLabel="Clear Records"
        destructive
      />
    </div>
  );
}
