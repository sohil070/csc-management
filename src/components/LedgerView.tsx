import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Pencil,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  type LedgerEntry,
  type LedgerEntryType,
  type PaymentMode,
  type Transaction,
} from '../types';
import { formatDateShort, formatINR, getTodayDateKey, toDateKey } from '../utils/format';
import { ConfirmDialog, Modal } from './ui/Modal';

interface LedgerViewProps {
  entries: LedgerEntry[];
  transactions: Transaction[];
  onAdd: (input: Omit<LedgerEntry, 'id' | 'createdAt'>) => LedgerEntry;
  onUpdate: (id: string, updates: Partial<Omit<LedgerEntry, 'id' | 'createdAt'>>) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
  initialModalType?: LedgerEntryType | null;
  onClearInitialModal?: () => void;
}

interface LedgerFormState {
  type: LedgerEntryType;
  date: string;
  category: string;
  title: string;
  amount: string;
  paymentMode: PaymentMode;
  notes: string;
}

export function LedgerView({
  entries,
  transactions,
  onAdd,
  onUpdate,
  onDelete,
  onNotify,
  initialModalType = null,
  onClearInitialModal,
}: LedgerViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | LedgerEntryType>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [monthFilter, setMonthFilter] = useState<string>(() => getTodayDateKey().slice(0, 7));
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LedgerEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LedgerEntry | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const makeEmptyForm = (type: LedgerEntryType): LedgerFormState => ({
    type,
    date: getTodayDateKey(),
    category: type === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
    title: '',
    amount: '',
    paymentMode: 'Cash',
    notes: '',
  });

  const [form, setForm] = useState<LedgerFormState>(() => makeEmptyForm('expense'));

  useEffect(() => {
    if (initialModalType) {
      setEditing(null);
      setForm(makeEmptyForm(initialModalType));
      setFormError(null);
      setModalOpen(true);
    }
  }, [initialModalType]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFormError(null);
    if (onClearInitialModal) onClearInitialModal();
  };

  const openAdd = (type: LedgerEntryType) => {
    setEditing(null);
    setForm(makeEmptyForm(type));
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (entry: LedgerEntry) => {
    setEditing(entry);
    setForm({
      type: entry.type,
      date: entry.date,
      category: entry.category,
      title: entry.title,
      amount: String(entry.amount),
      paymentMode: entry.paymentMode,
      notes: entry.notes || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const monthSummary = useMemo(() => {
    const paidTxnRevenue = transactions
      .filter((t) => {
        if (t.paymentStatus !== 'Paid') return false;
        return !monthFilter || toDateKey(t.dateTime).startsWith(monthFilter);
      })
      .reduce((sum, t) => sum + t.totalAmount, 0);

    const monthEntries = entries.filter((e) => !monthFilter || e.date.startsWith(monthFilter));
    const otherIncome = monthEntries
      .filter((e) => e.type === 'income')
      .reduce((sum, e) => sum + e.amount, 0);

    const expenses = monthEntries
      .filter((e) => e.type === 'expense')
      .reduce((sum, e) => sum + e.amount, 0);

    const byExpenseCat = new Map<string, number>();
    for (const e of monthEntries) {
      if (e.type !== 'expense') continue;
      byExpenseCat.set(e.category, (byExpenseCat.get(e.category) || 0) + e.amount);
    }

    const breakdown = Array.from(byExpenseCat.entries())
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      paidTxnRevenue,
      otherIncome,
      totalIncome: paidTxnRevenue + otherIncome,
      expenses,
      netProfit: paidTxnRevenue + otherIncome - expenses,
      breakdown,
    };
  }, [entries, transactions, monthFilter]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...entries]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))
      .filter((e) => {
        if (monthFilter && !e.date.startsWith(monthFilter)) return false;
        if (typeFilter !== 'all' && e.type !== typeFilter) return false;
        if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q) ||
          e.id.toLowerCase().includes(q) ||
          (e.notes || '').toLowerCase().includes(q)
        );
      });
  }, [entries, monthFilter, typeFilter, categoryFilter, search]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const title = form.title.trim();
    const amount = Number(form.amount);
    if (!title) {
      setFormError('Description / title is required.');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      setFormError('Amount must be greater than 0.');
      return;
    }

    if (editing) {
      onUpdate(editing.id, {
        type: form.type,
        date: form.date,
        category: form.category,
        title,
        amount,
        paymentMode: form.paymentMode,
        notes: form.notes.trim() || undefined,
      });
      onNotify(`Updated ${form.type} entry ${editing.id}`);
    } else {
      const created = onAdd({
        type: form.type,
        date: form.date,
        category: form.category,
        title,
        amount,
        paymentMode: form.paymentMode,
        notes: form.notes.trim() || undefined,
      });
      onNotify(`Added ${form.type} entry ${created.id}`);
    }
    closeModal();
  };

  const availableCategories =
    typeFilter === 'expense'
      ? [...EXPENSE_CATEGORIES]
      : typeFilter === 'income'
        ? [...INCOME_CATEGORIES]
        : Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES]));

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Income & Expenses</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Track daily counter income, electricity bills, internet bills, and shop expenses
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAdd('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#15803D] rounded-lg hover:bg-[#166534] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            Add Daily Income
          </button>
          <button
            type="button"
            onClick={() => openAdd('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownRight className="w-4 h-4" />
            Add Daily Expense
          </button>
        </div>
      </section>

      {/* Summary Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-xs font-medium text-[#64748B]">Paid Service Revenue</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#0F172A] tabular-nums">
            {formatINR(monthSummary.paidTxnRevenue)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Auto-summed from Transactions</div>
        </div>
        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-xs font-medium text-[#64748B]">Other Daily Income</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#15803D] tabular-nums">
            {formatINR(monthSummary.otherIncome)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Manual counter & commissions</div>
        </div>
        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-xs font-medium text-[#64748B]">Total Expenses</div>
          <div className="mt-1.5 font-mono text-xl font-semibold text-[#B91C1C] tabular-nums">
            {formatINR(monthSummary.expenses)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">Electricity, internet & supplies</div>
        </div>
        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-xs font-medium text-[#64748B]">Net Profit</div>
          <div
            className={`mt-1.5 font-mono text-xl font-semibold tabular-nums ${
              monthSummary.netProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {formatINR(monthSummary.netProfit)}
          </div>
          <div className="mt-1 text-xs text-[#64748B]">
            {monthFilter || 'All time'} combined balance
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Main Ledger Table */}
        <section className="lg:col-span-2 bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E7EE] flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search title, category, notes..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F4C81] focus:bg-white"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-[#F5F7FA] rounded-lg">
              {(['all', 'income', 'expense'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTypeFilter(t);
                    setCategoryFilter('All');
                  }}
                  className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                    typeFilter === t
                      ? 'bg-white text-[#0F172A] border border-[#E2E7EE]'
                      : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              aria-label="Filter by month"
              className="px-3 py-1.5 text-xs bg-white border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="px-3 py-2 text-xs bg-white border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] max-w-[170px]"
            >
              <option value="All">All Categories</option>
              {availableCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {filteredEntries.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Wallet className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">No ledger entries for this filter</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add daily income, Electricity Bill, Internet Bill, or clear the month filter.
              </p>
              {monthFilter && (
                <button
                  type="button"
                  onClick={() => setMonthFilter('')}
                  className="mt-3 text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer"
                >
                  Show all months
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                    <th className="py-2.5 px-5 whitespace-nowrap">Date</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Entry</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Type / Mode</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Amount</th>
                    <th className="py-2.5 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EE] text-sm">
                  {filteredEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F8FAFC] transition-colors">
                      <td className="py-3 px-5 whitespace-nowrap">
                        <div className="font-mono text-xs text-[#0F172A] tabular-nums">
                          {formatDateShort(entry.date)}
                        </div>
                        <div className="font-mono text-xs text-[#94A3B8]">{entry.id}</div>
                      </td>
                      <td className="py-3 px-4 max-w-[260px]">
                        <div className="font-medium text-[#0F172A] truncate">{entry.title}</div>
                        <div className="text-xs text-[#64748B] truncate">
                          {entry.category}
                          {entry.notes ? ` · ${entry.notes}` : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs">
                        <span
                          className={`font-semibold ${
                            entry.type === 'income' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                          }`}
                        >
                          {entry.type === 'income' ? 'Income' : 'Expense'}
                        </span>
                        <span className="text-[#64748B]"> · {entry.paymentMode}</span>
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono text-xs font-semibold whitespace-nowrap tabular-nums ${
                          entry.type === 'income' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                        }`}
                      >
                        {entry.type === 'income' ? '+' : '−'}
                        {formatINR(entry.amount)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(entry)}
                            className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                            aria-label={`Edit ${entry.title}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(entry)}
                            className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                            aria-label={`Delete ${entry.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Expense Breakdown Card */}
        <aside className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E7EE]">
            <h2 className="text-base font-semibold text-[#0F172A]">Expense Categories</h2>
            <span className="text-xs text-[#64748B]">{monthFilter || 'All time'}</span>
          </div>
          {monthSummary.breakdown.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#64748B]">
              No expenses recorded in this period.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {monthSummary.breakdown.map((item) => {
                const pct =
                  monthSummary.expenses > 0
                    ? Math.round((item.amount / monthSummary.expenses) * 100)
                    : 0;
                return (
                  <div key={item.category}>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#0F172A] font-medium truncate">{item.category}</span>
                      <span className="font-mono text-[#475569] tabular-nums shrink-0">
                        {formatINR(item.amount)} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full bg-[#F1F5F9] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#B91C1C] rounded-full"
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 pt-4 border-t border-[#E2E7EE] space-y-2">
            <div className="text-xs font-medium text-[#64748B]">Quick bill shortcuts</div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm({
                    type: 'expense',
                    date: getTodayDateKey(),
                    category: 'Electricity Bill',
                    title: 'Shop Electricity Bill (MPMKVVCL)',
                    amount: '',
                    paymentMode: 'UPI',
                    notes: '',
                  });
                  setModalOpen(true);
                }}
                className="text-left text-xs font-medium text-[#0F4C81] hover:underline py-1 cursor-pointer"
              >
                + Log Electricity Bill
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm({
                    type: 'expense',
                    date: getTodayDateKey(),
                    category: 'Internet Bill',
                    title: 'Broadband Fiber Monthly Plan',
                    amount: '',
                    paymentMode: 'UPI',
                    notes: '',
                  });
                  setModalOpen(true);
                }}
                className="text-left text-xs font-medium text-[#0F4C81] hover:underline py-1 cursor-pointer"
              >
                + Log Internet Bill
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Add / Edit Ledger Entry Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={
          editing
            ? `Edit ${form.type === 'income' ? 'Income' : 'Expense'} · ${editing.id}`
            : form.type === 'income'
              ? 'Add Daily Income'
              : 'Add Daily Expense'
        }
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            {(['income', 'expense'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    type: t,
                    category: t === 'expense' ? EXPENSE_CATEGORIES[0] : INCOME_CATEGORIES[0],
                  }))
                }
                className={`py-2 text-xs font-semibold rounded-lg border capitalize cursor-pointer ${
                  form.type === t
                    ? t === 'income'
                      ? 'bg-[#F0FDF4] border-[#15803D] text-[#15803D]'
                      : 'bg-[#FEF2F2] border-[#B91C1C] text-[#B91C1C]'
                    : 'bg-white border-[#E2E7EE] text-[#475569]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Date *</label>
              <input
                type="date"
                required
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Amount (₹) *</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                placeholder="0.00"
                className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg bg-white text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            >
              {(form.type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">
              Title / Description *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder={
                form.type === 'expense'
                  ? 'e.g. Shop Electricity Bill (MPMKVVCL)'
                  : 'e.g. Counter photocopy & lamination cash'
              }
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Payment Mode</label>
            <div className="grid grid-cols-3 gap-2">
              {(['Cash', 'UPI', 'Bank'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, paymentMode: mode }))}
                  className={`py-2 text-xs font-medium rounded-lg border cursor-pointer ${
                    form.paymentMode === mode
                      ? 'bg-[#EFF5FB] border-[#0F4C81] text-[#0F4C81]'
                      : 'bg-white border-[#E2E7EE] text-[#475569]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Bill consumer number, invoice ref, or remarks"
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
              className={`px-4 py-2 text-sm font-medium text-white rounded-lg cursor-pointer ${
                form.type === 'income'
                  ? 'bg-[#15803D] hover:bg-[#166534]'
                  : 'bg-[#B91C1C] hover:bg-[#991B1B]'
              }`}
            >
              {editing ? 'Save Changes' : `Save ${form.type === 'income' ? 'Income' : 'Expense'}`}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          onDelete(deleteTarget.id);
          onNotify(`Deleted ledger entry ${deleteTarget.id}`);
        }}
        title="Delete Ledger Entry"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.title}" (${formatINR(deleteTarget.amount)}) permanently?`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
