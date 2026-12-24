import { useState } from 'react';
import {
  LayoutDashboard,
  Layers,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { CustomersView } from './components/CustomersView';
import { DashboardView } from './components/DashboardView';
import { LedgerView } from './components/LedgerView';
import { ReceiptModal } from './components/ReceiptModal';
import { ServicesView } from './components/ServicesView';
import { SettingsView } from './components/SettingsView';
import { TransactionsView } from './components/TransactionsView';
import { Toast } from './components/ui/Toast';
import { useCscStore } from './hooks/useCscStore';
import type { Customer, LedgerEntryType, NavSection, Transaction } from './types';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ReceiptText },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'services', label: 'Services', icon: Layers },
  { id: 'ledger', label: 'Income & Expenses', icon: Wallet },
  { id: 'settings', label: 'Settings & Backup', icon: Settings },
];

const SECTION_TITLES: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  transactions: 'Transactions',
  customers: 'Customers',
  services: 'Services',
  ledger: 'Income & Expenses',
  settings: 'Settings & Backup',
};

export default function App() {
  const {
    db,
    addCustomer,
    updateCustomer,
    deleteCustomer,
    addService,
    updateService,
    deleteService,
    addTransaction,
    updateTransaction,
    setTransactionStatus,
    deleteTransaction,
    addLedgerEntry,
    updateLedgerEntry,
    deleteLedgerEntry,
    updateSettings,
    importDatabase,
    resetToSeed,
    clearAllRecords,
  } = useCscStore();

  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [receiptTxnId, setReceiptTxnId] = useState<string | null>(null);

  // Cross-view modal triggers for Dashboard quick actions & Customer history
  const [openNewTxnTrigger, setOpenNewTxnTrigger] = useState(false);
  const [txnCustomerPreset, setTxnCustomerPreset] = useState<Customer | null>(null);
  const [openNewCustomerTrigger, setOpenNewCustomerTrigger] = useState(false);
  const [openNewLedgerType, setOpenNewLedgerType] = useState<LedgerEntryType | null>(null);

  const activeReceiptTxn: Transaction | null =
    receiptTxnId ? db.transactions.find((t) => t.id === receiptTxnId) || null : null;

  const navigateTo = (section: NavSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const triggerNewTransaction = (customer?: Customer) => {
    setTxnCustomerPreset(customer || null);
    setOpenNewTxnTrigger(true);
    setActiveSection('transactions');
    setMobileMenuOpen(false);
  };

  const triggerNewCustomer = () => {
    setOpenNewCustomerTrigger(true);
    setActiveSection('customers');
    setMobileMenuOpen(false);
  };

  const triggerNewLedger = (type: LedgerEntryType) => {
    setOpenNewLedgerType(type);
    setActiveSection('ledger');
    setMobileMenuOpen(false);
  };

  const handleToggleReceiptStatus = (id: string) => {
    const target = db.transactions.find((t) => t.id === id);
    if (!target) return;
    const nextStatus = target.paymentStatus === 'Paid' ? 'Pending' : 'Paid';
    setTransactionStatus(id, nextStatus);
    setToastMessage(`Marked ${id} as ${nextStatus}`);
  };

  const pendingCount = db.transactions.filter((t) => t.paymentStatus === 'Pending').length;

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#0F172A] flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#0F172A]/40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[252px] bg-white border-r border-[#E2E7EE] flex flex-col transition-transform duration-200 lg:translate-x-0 lg:static lg:z-auto shrink-0 no-print ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-[60px] px-5 border-b border-[#E2E7EE] flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="text-left min-w-0 cursor-pointer"
          >
            <div className="font-display text-base font-bold tracking-tight text-[#0F4C81] truncate">
              {db.settings.businessName}
            </div>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-[#64748B] hover:text-[#0F172A] rounded-lg cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#EFF5FB] text-[#0F4C81]'
                    : 'text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'transactions' && pendingCount > 0 && (
                  <span className="font-mono text-xs text-[#B45309] tabular-nums shrink-0">
                    {pendingCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-[#E2E7EE] text-xs text-[#64748B] space-y-1 shrink-0">
          <div className="font-medium text-[#0F172A] truncate">{db.settings.location}</div>
          <div className="font-mono tabular-nums">{db.settings.contact}</div>
          <a
            href={`https://${db.settings.website.replace(/^https?:\/\//, '')}`}
            target="_blank"
            rel="noreferrer"
            className="text-[#0F4C81] hover:underline block truncate"
          >
            {db.settings.website}
          </a>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-[60px] bg-white border-b border-[#E2E7EE] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-[#475569] hover:text-[#0F172A] hover:bg-[#F5F7FA] rounded-lg cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[#64748B] hidden sm:inline truncate">
                {db.settings.businessName}
              </span>
              <span className="text-[#CBD5E1] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0F172A] truncate">
                {SECTION_TITLES[activeSection]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => triggerNewTransaction()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Transaction
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1400px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardView
              db={db}
              onNavigate={navigateTo}
              onOpenNewTransaction={() => triggerNewTransaction()}
              onOpenNewCustomer={triggerNewCustomer}
              onOpenNewLedger={triggerNewLedger}
              onViewReceipt={(txn) => setReceiptTxnId(txn.id)}
              onMarkPaid={(id) => {
                setTransactionStatus(id, 'Paid');
                setToastMessage(`Marked ${id} as Paid`);
              }}
            />
          )}

          {activeSection === 'transactions' && (
            <TransactionsView
              transactions={db.transactions}
              customers={db.customers}
              services={db.services}
              operators={db.settings.operators}
              onAdd={addTransaction}
              onUpdate={updateTransaction}
              onSetStatus={setTransactionStatus}
              onDelete={deleteTransaction}
              onViewReceipt={(txn) => setReceiptTxnId(txn.id)}
              onNotify={setToastMessage}
              initialNewOpen={openNewTxnTrigger}
              initialModalCustomer={txnCustomerPreset}
              onClearInitialTriggers={() => {
                setOpenNewTxnTrigger(false);
                setTxnCustomerPreset(null);
              }}
            />
          )}

          {activeSection === 'customers' && (
            <CustomersView
              customers={db.customers}
              transactions={db.transactions}
              onAdd={addCustomer}
              onUpdate={updateCustomer}
              onDelete={deleteCustomer}
              onNewTransactionForCustomer={(c) => triggerNewTransaction(c)}
              onViewReceipt={(txn) => setReceiptTxnId(txn.id)}
              onNotify={setToastMessage}
              initialAddOpen={openNewCustomerTrigger}
              onClearInitialAdd={() => setOpenNewCustomerTrigger(false)}
            />
          )}

          {activeSection === 'services' && (
            <ServicesView
              services={db.services}
              onAdd={addService}
              onUpdate={updateService}
              onDelete={deleteService}
              onNotify={setToastMessage}
            />
          )}

          {activeSection === 'ledger' && (
            <LedgerView
              entries={db.ledgerEntries}
              transactions={db.transactions}
              onAdd={addLedgerEntry}
              onUpdate={updateLedgerEntry}
              onDelete={deleteLedgerEntry}
              onNotify={setToastMessage}
              initialModalType={openNewLedgerType}
              onClearInitialModal={() => setOpenNewLedgerType(null)}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              db={db}
              onUpdateSettings={updateSettings}
              onImportDatabase={importDatabase}
              onResetToSeed={resetToSeed}
              onClearAllRecords={clearAllRecords}
              onNotify={setToastMessage}
            />
          )}
        </main>
      </div>

      <ReceiptModal
        transaction={activeReceiptTxn}
        settings={db.settings}
        onClose={() => setReceiptTxnId(null)}
        onToggleStatus={handleToggleReceiptStatus}
      />

      <Toast message={toastMessage} onDismiss={() => setToastMessage(null)} />
    </div>
  );
}
