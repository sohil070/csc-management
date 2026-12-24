import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Download, Pencil, Plus, Printer, ReceiptText, Search, Trash2 } from 'lucide-react';
import type {
  Customer,
  PaymentMode,
  PaymentStatus,
  ServiceItem,
  Transaction,
} from '../types';
import {
  exportCsv,
  formatDateTime,
  formatINR,
  toDateKey,
  toLocalDateTimeInput,
} from '../utils/format';
import { ConfirmDialog, Modal } from './ui/Modal';

interface TransactionsViewProps {
  transactions: Transaction[];
  customers: Customer[];
  services: ServiceItem[];
  operators: string[];
  onAdd: (input: Omit<Transaction, 'id'>) => Transaction;
  onUpdate: (id: string, updates: Partial<Omit<Transaction, 'id'>>) => void;
  onSetStatus: (id: string, status: PaymentStatus) => void;
  onDelete: (id: string) => void;
  onViewReceipt: (txn: Transaction) => void;
  onNotify: (msg: string) => void;
  initialModalCustomer?: Customer | null;
  initialNewOpen?: boolean;
  onClearInitialTriggers?: () => void;
}

interface TxnFormState {
  dateTime: string;
  customerId: string;
  customerName: string;
  customerMobile: string;
  serviceId: string;
  serviceName: string;
  govtFee: string;
  customerCharge: string;
  paymentMode: PaymentMode;
  paymentStatus: PaymentStatus;
  operatorName: string;
  notes: string;
}

export function TransactionsView({
  transactions,
  customers,
  services,
  operators,
  onAdd,
  onUpdate,
  onSetStatus,
  onDelete,
  onViewReceipt,
  onNotify,
  initialModalCustomer = null,
  initialNewOpen = false,
  onClearInitialTriggers,
}: TransactionsViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [modeFilter, setModeFilter] = useState<'All' | PaymentMode>('All');
  const [dateFilter, setDateFilter] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const defaultOperator = operators[0] || 'Sohil Kushwah';

  const makeEmptyForm = (customer?: Customer | null): TxnFormState => ({
    dateTime: toLocalDateTimeInput(),
    customerId: customer?.id || '',
    customerName: customer?.name || '',
    customerMobile: customer?.mobile || '',
    serviceId: '',
    serviceName: '',
    govtFee: '0',
    customerCharge: '0',
    paymentMode: 'Cash',
    paymentStatus: 'Paid',
    operatorName: defaultOperator,
    notes: '',
  });

  const [form, setForm] = useState<TxnFormState>(() => makeEmptyForm());

  useEffect(() => {
    if (initialNewOpen || initialModalCustomer) {
      setEditing(null);
      setForm(makeEmptyForm(initialModalCustomer));
      setFormError(null);
      setModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialNewOpen, initialModalCustomer]);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
    setFormError(null);
    if (onClearInitialTriggers) onClearInitialTriggers();
  };

  const openAdd = () => {
    setEditing(null);
    setForm(makeEmptyForm());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (t: Transaction) => {
    setEditing(t);
    setForm({
      dateTime: toLocalDateTimeInput(t.dateTime),
      customerId: t.customerId || '',
      customerName: t.customerName,
      customerMobile: t.customerMobile || '',
      serviceId: t.serviceId || '',
      serviceName: t.serviceName,
      govtFee: String(t.govtFee),
      customerCharge: String(t.customerCharge),
      paymentMode: t.paymentMode,
      paymentStatus: t.paymentStatus,
      operatorName: t.operatorName,
      notes: t.notes || '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...transactions]
      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime())
      .filter((t) => {
        if (statusFilter !== 'All' && t.paymentStatus !== statusFilter) return false;
        if (modeFilter !== 'All' && t.paymentMode !== modeFilter) return false;
        if (dateFilter && toDateKey(t.dateTime) !== dateFilter) return false;
        if (!q) return true;
        return (
          t.id.toLowerCase().includes(q) ||
          t.customerName.toLowerCase().includes(q) ||
          t.serviceName.toLowerCase().includes(q) ||
          t.operatorName.toLowerCase().includes(q) ||
          (t.customerMobile || '').toLowerCase().includes(q) ||
          (t.notes || '').toLowerCase().includes(q)
        );
      });
  }, [transactions, search, statusFilter, modeFilter, dateFilter]);

  const totals = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let pending = 0;
    let serviceFees = 0;
    for (const t of filtered) {
      billed += t.totalAmount;
      serviceFees += t.customerCharge;
      if (t.paymentStatus === 'Paid') paid += t.totalAmount;
      else pending += t.totalAmount;
    }
    return { billed, paid, pending, serviceFees };
  }, [filtered]);

  const handleCustomerSelect = (customerId: string) => {
    const found = customers.find((c) => c.id === customerId);
    if (!found) {
      setForm((f) => ({ ...f, customerId: '' }));
      return;
    }
    setForm((f) => ({
      ...f,
      customerId: found.id,
      customerName: found.name,
      customerMobile: found.mobile,
    }));
  };

  const handleServiceSelect = (serviceId: string) => {
    const found = services.find((s) => s.id === serviceId);
    if (!found) {
      setForm((f) => ({ ...f, serviceId: '' }));
      return;
    }
    setForm((f) => ({
      ...f,
      serviceId: found.id,
      serviceName: found.name,
      govtFee: String(found.govtFee),
      customerCharge: String(found.customerCharge),
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const customerName = form.customerName.trim();
    const serviceName = form.serviceName.trim();
    const govtFee = Number(form.govtFee);
    const customerCharge = Number(form.customerCharge);

    if (!customerName) {
      setFormError('Select an existing customer or enter a customer name.');
      return;
    }
    if (!serviceName) {
      setFormError('Select a service or enter a service name.');
      return;
    }
    if (!Number.isFinite(govtFee) || govtFee < 0) {
      setFormError('Government fee must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(customerCharge) || customerCharge < 0) {
      setFormError('Customer charge must be 0 or greater.');
      return;
    }

    const parsedDate = form.dateTime ? new Date(form.dateTime) : new Date();
    const dateTime = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    const matchedService = services.find((s) => s.id === form.serviceId);

    const payload: Omit<Transaction, 'id'> = {
      dateTime,
      customerId: form.customerId || undefined,
      customerName,
      customerMobile: form.customerMobile.trim() || undefined,
      serviceId: form.serviceId || undefined,
      serviceName,
      serviceCategory: matchedService?.category,
      govtFee,
      customerCharge,
      totalAmount: Number((govtFee + customerCharge).toFixed(2)),
      paymentMode: form.paymentMode,
      paymentStatus: form.paymentStatus,
      operatorName: form.operatorName.trim() || defaultOperator,
      notes: form.notes.trim() || undefined,
    };

    if (editing) {
      onUpdate(editing.id, payload);
      onNotify(`Updated transaction ${editing.id}`);
    } else {
      const created = onAdd(payload);
      onNotify(`Recorded transaction ${created.id}`);
    }
    closeModal();
  };

  const handleExportCsv = () => {
    exportCsv(
      `sanskar-csc-transactions-${toDateKey(new Date().toISOString())}.csv`,
      [
        'Transaction ID',
        'Date & Time',
        'Customer Name',
        'Mobile',
        'Service',
        'Category',
        'Govt Fee',
        'Customer Charge',
        'Total Amount',
        'Payment Mode',
        'Status',
        'Operator',
        'Notes',
      ],
      filtered.map((t) => [
        t.id,
        formatDateTime(t.dateTime),
        t.customerName,
        t.customerMobile || '',
        t.serviceName,
        t.serviceCategory || '',
        t.govtFee,
        t.customerCharge,
        t.totalAmount,
        t.paymentMode,
        t.paymentStatus,
        t.operatorName,
        t.notes || '',
      ]),
    );
    onNotify('Exported transactions to CSV');
  };

  const totalPreview = (Number(form.govtFee) || 0) + (Number(form.customerCharge) || 0);

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Transactions</h1>
          <p className="mt-1 text-sm text-[#64748B] tabular-nums">
            Filtered: {formatINR(totals.billed)} total · Paid {formatINR(totals.paid)} · Pending{' '}
            {formatINR(totals.pending)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#475569]" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Transaction
          </button>
        </div>
      </section>

      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        {/* Filters toolbar */}
        <div className="p-4 border-b border-[#E2E7EE] flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, customer, service, operator..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F4C81] focus:bg-white"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#F5F7FA] rounded-lg">
            {(['All', 'Paid', 'Pending'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-[#0F172A] border border-[#E2E7EE]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as 'All' | PaymentMode)}
            aria-label="Filter by payment mode"
            className="px-3 py-2 text-xs font-medium bg-white border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
          >
            <option value="All">All Modes</option>
            <option value="Cash">Cash</option>
            <option value="UPI">UPI</option>
            <option value="Bank">Bank</option>
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="px-3 py-1.5 text-xs bg-white border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
          />

          {(statusFilter !== 'All' || modeFilter !== 'All' || dateFilter || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('All');
                setModeFilter('All');
                setDateFilter('');
              }}
              className="text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <ReceiptText className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
            <p className="text-sm font-medium text-[#0F172A]">No matching transactions</p>
            <p className="mt-1 text-xs text-[#64748B]">
              Adjust filters or record a new service transaction.
            </p>
            <button
              type="button"
              onClick={openAdd}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              New Transaction
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                  <th className="py-2.5 px-5 whitespace-nowrap">Transaction ID</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Customer</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Service</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Govt Fee</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Charge</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Total</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Mode / Status</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE] text-sm">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F8FAFC] transition-colors">
                    <td className="py-3 px-5 whitespace-nowrap">
                      <div className="font-mono text-xs font-medium text-[#0F172A] tabular-nums">
                        {t.id}
                      </div>
                      <div className="text-xs text-[#64748B] tabular-nums">
                        {formatDateTime(t.dateTime)}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-medium text-[#0F172A]">{t.customerName}</div>
                      <div className="text-xs text-[#64748B] tabular-nums">
                        {t.customerMobile ? `${t.customerMobile} · ` : ''}
                        {t.operatorName}
                      </div>
                    </td>
                    <td className="py-3 px-4 max-w-[230px]">
                      <div className="text-[#0F172A] truncate">{t.serviceName}</div>
                      {t.notes && (
                        <div className="text-xs text-[#64748B] truncate">{t.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#475569] tabular-nums">
                      {formatINR(t.govtFee)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs text-[#0F4C81] tabular-nums">
                      {formatINR(t.customerCharge)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatINR(t.totalAmount)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-xs text-[#475569]">
                        {t.paymentMode} ·{' '}
                        <span
                          className={`font-semibold ${
                            t.paymentStatus === 'Paid' ? 'text-[#15803D]' : 'text-[#B45309]'
                          }`}
                        >
                          {t.paymentStatus}
                        </span>
                      </div>
                      {t.paymentStatus === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => {
                            onSetStatus(t.id, 'Paid');
                            onNotify(`Marked ${t.id} as Paid`);
                          }}
                          className="text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer"
                        >
                          Mark paid
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onViewReceipt(t)}
                          className="text-[#0F4C81] hover:text-[#0B3A63] cursor-pointer"
                          title="Print receipt"
                          aria-label={`Receipt for ${t.id}`}
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(t)}
                          className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                          aria-label={`Edit ${t.id}`}
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                          aria-label={`Delete ${t.id}`}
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

      {/* New / Edit Transaction Modal */}
      <Modal
        open={modalOpen}
        onClose={closeModal}
        title={editing ? `Edit Transaction · ${editing.id}` : 'New Transaction'}
        subtitle={editing ? 'Update billing details or status.' : 'Transaction ID is auto-generated on save.'}
        maxWidth="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={form.dateTime}
                onChange={(e) => setForm((f) => ({ ...f, dateTime: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Operator Name *
              </label>
              <input
                type="text"
                list="csc-operators"
                required
                value={form.operatorName}
                onChange={(e) => setForm((f) => ({ ...f, operatorName: e.target.value }))}
                placeholder="Operator name"
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              />
              <datalist id="csc-operators">
                {operators.map((op) => (
                  <option key={op} value={op} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Select Saved Customer (Optional)
              </label>
              <select
                value={form.customerId}
                onChange={(e) => handleCustomerSelect(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg bg-white text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="">Walk-in / Custom Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.mobile})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Customer Name *
              </label>
              <input
                type="text"
                required
                value={form.customerName}
                onChange={(e) => setForm((f) => ({ ...f, customerName: e.target.value }))}
                placeholder="Full name"
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Choose Service Preset
              </label>
              <select
                value={form.serviceId}
                onChange={(e) => handleServiceSelect(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg bg-white text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              >
                <option value="">Custom Service Entry</option>
                {services
                  .filter((s) => s.active || s.id === form.serviceId)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — ₹{s.govtFee + s.customerCharge}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Service Name *
              </label>
              <input
                type="text"
                required
                value={form.serviceName}
                onChange={(e) => setForm((f) => ({ ...f, serviceName: e.target.value }))}
                placeholder="e.g. Ayushman Card Print"
                className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Government Fee (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.govtFee}
                onChange={(e) => setForm((f) => ({ ...f, govtFee: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Customer Charge (₹)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.customerCharge}
                onChange={(e) => setForm((f) => ({ ...f, customerCharge: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81] tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Total Amount</label>
              <div className="w-full px-3 py-2 text-sm font-mono font-bold bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] tabular-nums">
                {formatINR(totalPreview)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">Payment Mode</label>
              <div className="grid grid-cols-3 gap-2">
                {(['Cash', 'UPI', 'Bank'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, paymentMode: mode }))}
                    className={`py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      form.paymentMode === mode
                        ? 'bg-[#EFF5FB] border-[#0F4C81] text-[#0F4C81]'
                        : 'bg-white border-[#E2E7EE] text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#475569] mb-1">
                Payment Status
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['Paid', 'Pending'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, paymentStatus: st }))}
                    className={`py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      form.paymentStatus === st
                        ? st === 'Paid'
                          ? 'bg-[#F0FDF4] border-[#15803D] text-[#15803D]'
                          : 'bg-[#FFFBEB] border-[#B45309] text-[#B45309]'
                        : 'bg-white border-[#E2E7EE] text-[#475569] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Application number, receipt reference, or follow-up details"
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
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
            >
              {editing ? 'Save Changes' : 'Save Transaction'}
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
          onNotify(`Deleted transaction ${deleteTarget.id}`);
        }}
        title="Delete Transaction"
        message={
          deleteTarget
            ? `Permanently delete transaction ${deleteTarget.id} (${formatINR(deleteTarget.totalAmount)}) for ${deleteTarget.customerName}?`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
