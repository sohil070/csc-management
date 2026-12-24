import { useMemo, useState, type FormEvent } from 'react';
import { History, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import type { Customer, Transaction } from '../types';
import {
  formatDateShort,
  formatDateTime,
  formatINR,
  hashAadhaarDigits,
  maskAadhaarDigits,
  normalizeDigits,
} from '../utils/format';
import { ConfirmDialog, Modal } from './ui/Modal';

interface CustomersViewProps {
  customers: Customer[];
  transactions: Transaction[];
  onAdd: (input: Omit<Customer, 'id' | 'createdAt'>) => Customer;
  onUpdate: (id: string, updates: Partial<Omit<Customer, 'id' | 'createdAt'>>) => void;
  onDelete: (id: string) => void;
  onNewTransactionForCustomer: (customer: Customer) => void;
  onViewReceipt: (txn: Transaction) => void;
  onNotify: (msg: string) => void;
  initialAddOpen?: boolean;
  onClearInitialAdd?: () => void;
}

interface CustomerFormState {
  name: string;
  mobile: string;
  address: string;
  aadhaar: string;
  notes: string;
}

const EMPTY_FORM: CustomerFormState = {
  name: '',
  mobile: '',
  address: '',
  aadhaar: '',
  notes: '',
};

export function CustomersView({
  customers,
  transactions,
  onAdd,
  onUpdate,
  onDelete,
  onNewTransactionForCustomer,
  onViewReceipt,
  onNotify,
  initialAddOpen = false,
  onClearInitialAdd,
}: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(initialAddOpen);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [historyCustomer, setHistoryCustomer] = useState<Customer | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Customer | null>(null);
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const openAdd = () => {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (customer: Customer) => {
    setEditingCustomer(customer);
    setForm({
      name: customer.name,
      mobile: customer.mobile,
      address: customer.address,
      aadhaar: '',
      notes: customer.notes || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingCustomer(null);
    setFormError(null);
    if (onClearInitialAdd) onClearInitialAdd();
  };

  const customerStats = useMemo(() => {
    const map = new Map<string, { count: number; total: number; pending: number }>();
    for (const t of transactions) {
      if (!t.customerId) continue;
      const cur = map.get(t.customerId) || { count: 0, total: 0, pending: 0 };
      cur.count += 1;
      cur.total += t.totalAmount;
      if (t.paymentStatus === 'Pending') cur.pending += t.totalAmount;
      map.set(t.customerId, cur);
    }
    return map;
  }, [transactions]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.mobile.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        (c.aadhaarMasked || '').toLowerCase().includes(q),
    );
  }, [customers, search]);

  const historyTransactions = useMemo(() => {
    if (!historyCustomer) return [];
    return transactions
      .filter(
        (t) =>
          t.customerId === historyCustomer.id ||
          (t.customerMobile && t.customerMobile === historyCustomer.mobile),
      )
      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime());
  }, [historyCustomer, transactions]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const mobileDigits = normalizeDigits(form.mobile);
    const address = form.address.trim();
    const aadhaarDigits = normalizeDigits(form.aadhaar);

    if (!name) {
      setFormError('Customer name is required.');
      return;
    }
    if (mobileDigits.length !== 10) {
      setFormError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (aadhaarDigits && aadhaarDigits.length !== 12) {
      setFormError('Aadhaar number must be exactly 12 digits (or leave blank).');
      return;
    }

    setSubmitting(true);
    try {
      let aadhaarMasked = editingCustomer?.aadhaarMasked;
      let aadhaarHash = editingCustomer?.aadhaarHash;

      if (aadhaarDigits) {
        const computedHash = await hashAadhaarDigits(aadhaarDigits);
        const duplicate = customers.find(
          (c) => c.aadhaarHash && c.aadhaarHash === computedHash && c.id !== editingCustomer?.id,
        );
        if (duplicate) {
          setFormError(`This Aadhaar number is already linked to ${duplicate.name} (${duplicate.id}).`);
          setSubmitting(false);
          return;
        }
        aadhaarMasked = maskAadhaarDigits(aadhaarDigits);
        aadhaarHash = computedHash;
      }

      if (editingCustomer) {
        onUpdate(editingCustomer.id, {
          name,
          mobile: mobileDigits,
          address,
          aadhaarMasked,
          aadhaarHash,
          notes: form.notes.trim() || undefined,
        });
        onNotify(`Updated customer ${name}`);
      } else {
        onAdd({
          name,
          mobile: mobileDigits,
          address,
          aadhaarMasked,
          aadhaarHash,
          notes: form.notes.trim() || undefined,
        });
        onNotify(`Added customer ${name}`);
      }
      closeModal();
    } finally {
      setSubmitting(false);
    }
  };

  const clearExistingAadhaar = () => {
    if (!editingCustomer) return;
    onUpdate(editingCustomer.id, { aadhaarMasked: undefined, aadhaarHash: undefined });
    setEditingCustomer({ ...editingCustomer, aadhaarMasked: undefined, aadhaarHash: undefined });
    onNotify('Removed masked Aadhaar from profile');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Customers</h1>
          <p className="mt-1 text-sm text-[#64748B] tabular-nums">
            {customers.length} total records · Aadhaar numbers are masked and hashed locally before saving
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Customer
        </button>
      </section>

      {/* Search bar */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        <div className="p-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, ID, address, or last 4 Aadhaar..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F4C81] focus:bg-white transition-colors"
            />
          </div>
          <span className="text-xs text-[#64748B] tabular-nums">
            Showing {filteredCustomers.length} of {customers.length}
          </span>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <Users className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#0F172A]">
              {search ? 'No matching customers found' : 'No customers yet'}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {search ? 'Try a different name, mobile number, or customer ID.' : 'Add your first customer to track history and pending dues.'}
            </p>
            {!search && (
              <button
                type="button"
                onClick={openAdd}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add First Customer
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-2.5 px-5 whitespace-nowrap">Customer ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Name & Address</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Mobile</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Aadhaar (Masked)</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Visits</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Total / Pending</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE] text-sm">
                {filteredCustomers.map((c) => {
                  const stats = customerStats.get(c.id) || { count: 0, total: 0, pending: 0 };
                  return (
                    <tr key={c.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-5 whitespace-nowrap">
                        <div className="font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                          {c.id}
                        </div>
                        <div className="text-xs text-[#64748B] tabular-nums">
                          {formatDateShort(c.createdAt)}
                        </div>
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        <div className="font-medium text-[#0F172A] truncate">{c.name}</div>
                        <div className="text-xs text-[#64748B] truncate">{c.address || '—'}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#0F172A] whitespace-nowrap tabular-nums">
                        {c.mobile}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#475569] whitespace-nowrap tabular-nums">
                        {c.aadhaarMasked || 'Not provided'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#475569] tabular-nums">
                        {stats.count}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                          {formatINR(stats.total)}
                        </div>
                        {stats.pending > 0 && (
                          <div className="font-mono text-xs text-[#B45309] tabular-nums">
                            Due {formatINR(stats.pending)}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => setHistoryCustomer(c)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer"
                            title="Transaction history"
                          >
                            <History className="w-3.5 h-3.5" />
                            History
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                            aria-label={`Edit ${c.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add / Edit Customer Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editingCustomer ? `Edit Customer · ${editingCustomer.id}` : 'Add New Customer'}
        subtitle="Aadhaar is optional and stored only in masked format (XXXX-XXXX-1234)."
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Rajesh Verma"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              value={form.mobile}
              onChange={(e) => setForm((f) => ({ ...f, mobile: normalizeDigits(e.target.value).slice(0, 10) }))}
              placeholder="10-digit mobile number"
              className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] tabular-nums"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Ward / Street / Village, Murwas"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="text-xs font-medium text-[#475569]">
                Aadhaar Number (Optional, auto-masked)
              </label>
              {editingCustomer?.aadhaarMasked && (
                <button
                  type="button"
                  onClick={clearExistingAadhaar}
                  className="text-xs text-[#B91C1C] hover:underline cursor-pointer"
                >
                  Remove saved ({editingCustomer.aadhaarMasked})
                </button>
              )}
            </div>
            <input
              type="text"
              inputMode="numeric"
              maxLength={14}
              value={form.aadhaar}
              onChange={(e) =>
                setForm((f) => ({ ...f, aadhaar: normalizeDigits(e.target.value).slice(0, 12) }))
              }
              placeholder={
                editingCustomer?.aadhaarMasked
                  ? `Leave blank to keep ${editingCustomer.aadhaarMasked}`
                  : '12 digits (stored masked as XXXX-XXXX-1234)'
              }
              className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] tabular-nums"
            />
            <p className="mt-1 text-xs text-[#64748B]">
              Full 12-digit numbers are converted to a masked tail plus SHA-256 fingerprint for privacy.
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Optional reference notes"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] resize-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 text-sm font-medium text-[#475569] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] disabled:opacity-60 cursor-pointer"
            >
              {editingCustomer ? 'Save Changes' : 'Add Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Transaction History Modal */}
      <Modal
        open={Boolean(historyCustomer)}
        onClose={() => setHistoryCustomer(null)}
        title={historyCustomer ? historyCustomer.name : 'Customer History'}
        subtitle={
          historyCustomer
            ? `${historyCustomer.id} · ${historyCustomer.mobile}${historyCustomer.aadhaarMasked ? ` · ${historyCustomer.aadhaarMasked}` : ''}`
            : undefined
        }
        maxWidth="2xl"
      >
        {historyCustomer && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#E2E7EE]">
              <div className="flex items-center gap-6 text-sm tabular-nums">
                <div>
                  <span className="text-xs text-[#64748B] block">Transactions</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    {historyTransactions.length}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Total Billed</span>
                  <span className="font-mono font-semibold text-[#0F172A]">
                    {formatINR(historyTransactions.reduce((s, t) => s + t.totalAmount, 0))}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-[#64748B] block">Pending Due</span>
                  <span className="font-mono font-semibold text-[#B45309]">
                    {formatINR(
                      historyTransactions
                        .filter((t) => t.paymentStatus === 'Pending')
                        .reduce((s, t) => s + t.totalAmount, 0),
                    )}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const target = historyCustomer;
                  setHistoryCustomer(null);
                  onNewTransactionForCustomer(target);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                New Transaction
              </button>
            </div>

            {historyTransactions.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#64748B]">
                No transactions logged for this customer yet.
              </p>
            ) : (
              <div className="divide-y divide-[#E2E7EE]">
                {historyTransactions.map((t) => (
                  <div key={t.id} className="py-3 flex items-start justify-between gap-4 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium text-[#0F172A] truncate">{t.serviceName}</div>
                      <div className="text-xs text-[#64748B] tabular-nums mt-0.5">
                        {t.id} · {formatDateTime(t.dateTime)} · {t.paymentMode}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(t.totalAmount)}
                      </div>
                      <div className="flex items-center justify-end gap-2 mt-0.5 text-xs">
                        <span
                          className={
                            t.paymentStatus === 'Paid'
                              ? 'text-[#15803D] font-semibold'
                              : 'text-[#B45309] font-semibold'
                          }
                        >
                          {t.paymentStatus}
                        </span>
                        <button
                          type="button"
                          onClick={() => onViewReceipt(t)}
                          className="text-[#0F4C81] hover:underline cursor-pointer"
                        >
                          Receipt
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          onDelete(deleteTarget.id);
          onNotify(`Deleted customer ${deleteTarget.name}`);
        }}
        title="Delete Customer"
        message={
          deleteTarget
            ? `Remove ${deleteTarget.name} (${deleteTarget.id}) from your customer directory? Existing transaction records will remain intact.`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
