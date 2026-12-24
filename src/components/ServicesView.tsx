import { useMemo, useState, type FormEvent } from 'react';
import { Layers, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { SERVICE_CATEGORIES, type ServiceCategory, type ServiceItem } from '../types';
import { formatINR } from '../utils/format';
import { ConfirmDialog, Modal } from './ui/Modal';

interface ServicesViewProps {
  services: ServiceItem[];
  onAdd: (input: Omit<ServiceItem, 'id'>) => ServiceItem;
  onUpdate: (id: string, updates: Partial<Omit<ServiceItem, 'id'>>) => void;
  onDelete: (id: string) => void;
  onNotify: (msg: string) => void;
}

interface ServiceFormState {
  name: string;
  category: ServiceCategory;
  govtFee: string;
  customerCharge: string;
  description: string;
  active: boolean;
}

const DEFAULT_FORM: ServiceFormState = {
  name: '',
  category: SERVICE_CATEGORIES[0],
  govtFee: '0',
  customerCharge: '50',
  description: '',
  active: true,
};

export function ServicesView({
  services,
  onAdd,
  onUpdate,
  onDelete,
  onNotify,
}: ServicesViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ServiceItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ServiceItem | null>(null);
  const [form, setForm] = useState<ServiceFormState>(DEFAULT_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const openAdd = () => {
    setEditing(null);
    setForm({
      ...DEFAULT_FORM,
      category:
        categoryFilter !== 'All' ? (categoryFilter as ServiceCategory) : SERVICE_CATEGORIES[0],
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (service: ServiceItem) => {
    setEditing(service);
    setForm({
      name: service.name,
      category: service.category,
      govtFee: String(service.govtFee),
      customerCharge: String(service.customerCharge),
      description: service.description || '',
      active: service.active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (categoryFilter !== 'All' && s.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q)
      );
    });
  }, [services, search, categoryFilter]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of services) {
      counts.set(s.category, (counts.get(s.category) || 0) + 1);
    }
    return counts;
  }, [services]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const name = form.name.trim();
    const govtFee = Number(form.govtFee);
    const customerCharge = Number(form.customerCharge);

    if (!name) {
      setFormError('Service name is required.');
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

    if (editing) {
      onUpdate(editing.id, {
        name,
        category: form.category,
        govtFee,
        customerCharge,
        description: form.description.trim() || undefined,
        active: form.active,
      });
      onNotify(`Updated service: ${name}`);
    } else {
      onAdd({
        name,
        category: form.category,
        govtFee,
        customerCharge,
        description: form.description.trim() || undefined,
        active: form.active,
      });
      onNotify(`Added service: ${name}`);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Services & Charges</h1>
          <p className="mt-1 text-sm text-[#64748B] tabular-nums">
            {services.length} services across {SERVICE_CATEGORIES.length} CSC categories
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Service
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Category List Sidebar */}
        <aside className="bg-white border border-[#E2E7EE] rounded-xl p-3 lg:sticky lg:top-20">
          <div className="px-2.5 py-2 text-xs font-semibold text-[#475569] border-b border-[#E2E7EE] mb-1.5">
            Categories
          </div>
          <nav className="max-h-[420px] lg:max-h-[calc(100vh-220px)] overflow-y-auto space-y-0.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('All')}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                categoryFilter === 'All'
                  ? 'bg-[#EFF5FB] text-[#0F4C81] font-semibold'
                  : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
              }`}
            >
              <span className="truncate">All Categories</span>
              <span className="font-mono tabular-nums shrink-0">{services.length}</span>
            </button>
            {SERVICE_CATEGORIES.map((cat) => {
              const count = categoryCounts.get(cat) || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs text-left transition-colors cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#EFF5FB] text-[#0F4C81] font-semibold'
                      : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  <span className="font-mono tabular-nums shrink-0 text-[#64748B]">{count}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Service Table */}
        <section className="lg:col-span-3 bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E2E7EE] flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search service name or code..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0F4C81] focus:bg-white transition-colors"
              />
            </div>
            <div className="text-xs text-[#64748B]">
              {categoryFilter === 'All' ? 'All categories' : categoryFilter} ·{' '}
              <span className="tabular-nums">{filteredServices.length} items</span>
            </div>
          </div>

          {filteredServices.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Layers className="w-8 h-8 text-[#94A3B8] mx-auto mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">No services in this view</p>
              <p className="mt-1 text-xs text-[#64748B]">
                Add a new service under {categoryFilter === 'All' ? 'any category' : categoryFilter}.
              </p>
              <button
                type="button"
                onClick={openAdd}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Service
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E7EE] bg-[#F8FAFC] text-xs font-medium text-[#64748B]">
                    <th className="py-2.5 px-5 whitespace-nowrap">Service</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Govt Fee</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Service Charge</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Total</th>
                    <th className="py-2.5 px-5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7EE] text-sm">
                  {filteredServices.map((s) => (
                    <tr
                      key={s.id}
                      className={`hover:bg-[#F8FAFC] transition-colors ${!s.active ? 'opacity-60' : ''}`}
                    >
                      <td className="py-3 px-5 max-w-[260px]">
                        <div className="font-medium text-[#0F172A] truncate">{s.name}</div>
                        <div className="text-xs text-[#64748B] truncate">
                          <span className="font-mono">{s.id}</span>
                          {s.description ? ` · ${s.description}` : ''}
                          {!s.active ? ' · Inactive' : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#475569] max-w-[180px] truncate">
                        {s.category}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#475569] tabular-nums">
                        {formatINR(s.govtFee)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-[#0F4C81] font-medium tabular-nums">
                        {formatINR(s.customerCharge)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-[#0F172A] tabular-nums">
                        {formatINR(s.govtFee + s.customerCharge)}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => openEdit(s)}
                            className="text-[#475569] hover:text-[#0F172A] cursor-pointer"
                            aria-label={`Edit ${s.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(s)}
                            className="text-[#64748B] hover:text-[#B91C1C] cursor-pointer"
                            aria-label={`Delete ${s.name}`}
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
      </div>

      {/* Add / Edit Service Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Service · ${editing.id}` : 'Add New Service'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="px-3.5 py-2.5 text-sm text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg">
              {formError}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Service Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Samagra ID e-KYC Update"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Category *</label>
            <select
              value={form.category}
              onChange={(e) =>
                setForm((f) => ({ ...f, category: e.target.value as ServiceCategory }))
              }
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg bg-white text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            >
              {SERVICE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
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
          </div>

          <div className="flex items-center justify-between px-3.5 py-2.5 bg-[#F8FAFC] border border-[#E2E7EE] rounded-lg text-sm">
            <span className="text-[#475569]">Default Total Payable</span>
            <span className="font-mono font-semibold text-[#0F172A] tabular-nums">
              {formatINR((Number(form.govtFee) || 0) + (Number(form.customerCharge) || 0))}
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] mb-1">Description</label>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Short note about deliverables or processing"
              className="w-full px-3 py-2 text-sm border border-[#E2E7EE] rounded-lg text-[#0F172A] focus:outline-none focus:border-[#0F4C81]"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-[#475569] cursor-pointer">
            <input
              type="checkbox"
              checked={form.active}
              onChange={(e) => setForm((f) => ({ ...f, active: e.target.checked }))}
              className="rounded border-[#CBD5E1] text-[#0F4C81]"
            />
            Active in transaction selector
          </label>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-[#475569] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
            >
              {editing ? 'Save Service' : 'Add Service'}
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
          onNotify(`Deleted service ${deleteTarget.name}`);
        }}
        title="Delete Service"
        message={
          deleteTarget
            ? `Delete "${deleteTarget.name}" from the service catalog? Past transactions using this service will not be affected.`
            : ''
        }
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}
