import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Plus,
  Printer,
  UserPlus,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CscDatabase, NavSection, Transaction } from '../types';
import { formatDateTime, formatINR, getTodayDateKey, toDateKey } from '../utils/format';

interface DashboardViewProps {
  db: CscDatabase;
  onNavigate: (section: NavSection) => void;
  onOpenNewTransaction: () => void;
  onOpenNewCustomer: () => void;
  onOpenNewLedger: (type: 'income' | 'expense') => void;
  onViewReceipt: (txn: Transaction) => void;
  onMarkPaid: (id: string) => void;
}

interface MonthlyPoint {
  monthKey: string;
  label: string;
  income: number;
  expenses: number;
  profit: number;
}

export function DashboardView({
  db,
  onNavigate,
  onOpenNewTransaction,
  onOpenNewCustomer,
  onOpenNewLedger,
  onViewReceipt,
  onMarkPaid,
}: DashboardViewProps) {
  const [chartMonths, setChartMonths] = useState<6 | 12>(6);

  const todayKey = getTodayDateKey();

  const metrics = useMemo(() => {
    const todayTxnIncome = db.transactions
      .filter((t) => toDateKey(t.dateTime) === todayKey && t.paymentStatus === 'Paid')
      .reduce((sum, t) => sum + t.totalAmount, 0);

    const todayOtherIncome = db.ledgerEntries
      .filter((l) => l.type === 'income' && l.date === todayKey)
      .reduce((sum, l) => sum + l.amount, 0);

    const todayIncome = todayTxnIncome + todayOtherIncome;

    const todayExpenses = db.ledgerEntries
      .filter((l) => l.type === 'expense' && l.date === todayKey)
      .reduce((sum, l) => sum + l.amount, 0);

    const todayProfit = todayIncome - todayExpenses;

    const pendingTxns = db.transactions.filter((t) => t.paymentStatus === 'Pending');
    const pendingAmount = pendingTxns.reduce((sum, t) => sum + t.totalAmount, 0);

    return {
      todayIncome,
      todayTxnIncome,
      todayOtherIncome,
      todayExpenses,
      todayProfit,
      totalCustomers: db.customers.length,
      totalTransactions: db.transactions.length,
      pendingCount: pendingTxns.length,
      pendingAmount,
    };
  }, [db, todayKey]);

  const monthlyData = useMemo<MonthlyPoint[]>(() => {
    const buckets: MonthlyPoint[] = [];
    const now = new Date();

    for (let i = chartMonths - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      buckets.push({
        monthKey: `${y}-${m}`,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        income: 0,
        expenses: 0,
        profit: 0,
      });
    }

    const index = new Map(buckets.map((b) => [b.monthKey, b]));

    for (const t of db.transactions) {
      if (t.paymentStatus !== 'Paid') continue;
      const key = toDateKey(t.dateTime).slice(0, 7);
      const bucket = index.get(key);
      if (bucket) bucket.income += t.totalAmount;
    }

    for (const entry of db.ledgerEntries) {
      const key = entry.date.slice(0, 7);
      const bucket = index.get(key);
      if (!bucket) continue;
      if (entry.type === 'income') bucket.income += entry.amount;
      else bucket.expenses += entry.amount;
    }

    for (const b of buckets) {
      b.profit = b.income - b.expenses;
    }

    return buckets;
  }, [db.transactions, db.ledgerEntries, chartMonths]);

  const periodTotals = useMemo(() => {
    const income = monthlyData.reduce((s, p) => s + p.income, 0);
    const expenses = monthlyData.reduce((s, p) => s + p.expenses, 0);
    return { income, expenses, net: income - expenses };
  }, [monthlyData]);

  const recentTransactions = useMemo(() => {
    return [...db.transactions]
      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime())
      .slice(0, 7);
  }, [db.transactions]);

  const pendingTransactions = useMemo(() => {
    return [...db.transactions]
      .filter((t) => t.paymentStatus === 'Pending')
      .sort((a, b) => new Date(b.dateTime).getTime() - new Date(a.dateTime).getTime())
      .slice(0, 5);
  }, [db.transactions]);

  return (
    <div className="space-y-6">
      {/* Quick Action Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {db.settings.businessName} · {db.settings.location}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New Transaction
          </button>
          <button
            type="button"
            onClick={onOpenNewCustomer}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#0F172A] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#475569]" />
            Add Customer
          </button>
          <button
            type="button"
            onClick={() => onOpenNewLedger('income')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#15803D] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => onOpenNewLedger('expense')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-[#B91C1C] bg-white border border-[#E2E7EE] rounded-lg hover:bg-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowDownRight className="w-4 h-4" />
            Add Expense
          </button>
        </div>
      </section>

      {/* Primary KPI Grid (6 requested metrics) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-sm font-medium text-[#64748B]">Today's Total Income</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
            {formatINR(metrics.todayIncome)}
          </div>
          <div className="mt-2 text-xs text-[#64748B] tabular-nums">
            Services {formatINR(metrics.todayTxnIncome)} · Counter {formatINR(metrics.todayOtherIncome)}
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-sm font-medium text-[#64748B]">Today's Expenses</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#B91C1C] tabular-nums">
            {formatINR(metrics.todayExpenses)}
          </div>
          <div className="mt-2 text-xs text-[#64748B]">
            Bills, supplies, and daily shop costs
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="text-sm font-medium text-[#64748B]">Today's Profit</div>
          <div
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.todayProfit >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
            }`}
          >
            {formatINR(metrics.todayProfit)}
          </div>
          <div className="mt-2 text-xs text-[#64748B]">
            Net cashflow (Income minus Expenses)
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#64748B]">Total Customers</span>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Directory
            </button>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
            {metrics.totalCustomers}
          </div>
          <div className="mt-2 text-xs text-[#64748B]">
            Registered customer profiles
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#64748B]">Total Transactions</span>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ledger
            </button>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#0F172A] tabular-nums">
            {metrics.totalTransactions}
          </div>
          <div className="mt-2 text-xs text-[#64748B]">
            Across {db.services.length} configured services
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#64748B]">Pending Payments</span>
            <span className="text-xs font-medium text-[#B45309] tabular-nums">
              {metrics.pendingCount} unpaid
            </span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#B45309] tabular-nums">
            {formatINR(metrics.pendingAmount)}
          </div>
          <div className="mt-2 text-xs text-[#64748B]">
            Outstanding dues from customers
          </div>
        </div>
      </section>

      {/* Chart + Pending Queue */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        <div className="lg:col-span-2 bg-white border border-[#E2E7EE] rounded-xl p-5 flex flex-col">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#E2E7EE]">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">Monthly Income & Expense</h2>
              <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                Income {formatINR(periodTotals.income)} · Expenses {formatINR(periodTotals.expenses)} · Net {formatINR(periodTotals.net)}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 bg-[#F5F7FA] rounded-lg">
              <button
                type="button"
                onClick={() => setChartMonths(6)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMonths === 6
                    ? 'bg-white text-[#0F172A] border border-[#E2E7EE]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                6 Months
              </button>
              <button
                type="button"
                onClick={() => setChartMonths(12)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  chartMonths === 12
                    ? 'bg-white text-[#0F172A] border border-[#E2E7EE]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                12 Months
              </button>
            </div>
          </div>

          <div className="mt-4 flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E7EE" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
                  width={54}
                />
                <Tooltip
                  cursor={{ fill: '#F8FAFC' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E7EE',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#0F172A',
                  }}
                  formatter={(value: unknown, name: unknown) => [
                    formatINR(Number(value ?? 0)),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                />
                <Bar dataKey="income" fill="#0F4C81" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="expenses" fill="#DC2626" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex items-center gap-5 text-xs text-[#64748B]">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-2.5 rounded-xs bg-[#0F4C81]" aria-hidden="true" />
              Income (Paid Services + Counter)
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-2.5 rounded-xs bg-[#DC2626]" aria-hidden="true" />
              Expenses (Bills & Supplies)
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E2E7EE] rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E2E7EE]">
            <h2 className="text-base font-semibold text-[#0F172A]">Pending Dues</h2>
            <button
              type="button"
              onClick={() => onNavigate('transactions')}
              className="text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all
            </button>
          </div>
          {pendingTransactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
              <Wallet className="w-8 h-8 text-[#94A3B8] mb-2" />
              <p className="text-sm font-medium text-[#0F172A]">All payments settled</p>
              <p className="mt-1 text-xs text-[#64748B]">No pending customer dues right now.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#E2E7EE] flex-1">
              {pendingTransactions.map((t) => (
                <div key={t.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#0F172A] truncate">
                      {t.customerName}
                    </div>
                    <div className="text-xs text-[#64748B] truncate mt-0.5">{t.serviceName}</div>
                    <div className="text-xs font-mono text-[#94A3B8] mt-0.5 tabular-nums">
                      {t.id}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-semibold text-[#B45309] tabular-nums">
                      {formatINR(t.totalAmount)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onMarkPaid(t.id)}
                      className="mt-1 text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Mark paid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent Transactions Table */}
      <section className="bg-white border border-[#E2E7EE] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E7EE] flex items-center justify-between gap-4">
          <h2 className="text-base font-semibold text-[#0F172A]">Recent Transactions</h2>
          <button
            type="button"
            onClick={() => onNavigate('transactions')}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Full ledger
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="px-5 py-12 text-center">
            <p className="text-sm font-medium text-[#0F172A]">No transactions recorded yet</p>
            <p className="mt-1 text-xs text-[#64748B]">Start logging CSC services to see revenue here.</p>
            <button
              type="button"
              onClick={onOpenNewTransaction}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F4C81] rounded-lg hover:bg-[#0B3A63] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Record First Transaction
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
                  <th className="py-2.5 px-4 whitespace-nowrap">Mode</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                  <th className="py-2.5 px-4 text-right whitespace-nowrap">Total</th>
                  <th className="py-2.5 px-5 text-right whitespace-nowrap">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E7EE] text-sm">
                {recentTransactions.map((t) => (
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
                      {t.operatorName && (
                        <div className="text-xs text-[#64748B]">By {t.operatorName}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-[260px]">
                      <div className="text-[#0F172A] truncate">{t.serviceName}</div>
                      <div className="text-xs text-[#64748B] tabular-nums">
                        Govt {formatINR(t.govtFee)} · Charge {formatINR(t.customerCharge)}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[#475569]">{t.paymentMode}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          t.paymentStatus === 'Paid' ? 'text-[#15803D]' : 'text-[#B45309]'
                        }`}
                      >
                        {t.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-[#0F172A] whitespace-nowrap tabular-nums">
                      {formatINR(t.totalAmount)}
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onViewReceipt(t)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0F4C81] hover:underline cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
