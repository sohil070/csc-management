import { useCallback, useEffect, useState } from 'react';
import { createSeedDatabase } from '../data/seedData';
import type {
  BusinessSettings,
  CscDatabase,
  Customer,
  LedgerEntry,
  PaymentStatus,
  ServiceItem,
  Transaction,
} from '../types';
import {
  generateCustomerId,
  generateLedgerId,
  generateServiceId,
  generateTransactionId,
} from '../utils/format';

const STORAGE_KEY = 'sanskar_csc_management_db_v1';

function loadDatabase(): CscDatabase {
  if (typeof window === 'undefined') return createSeedDatabase();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedDatabase();
    const parsed = JSON.parse(raw) as Partial<CscDatabase>;
    if (
      !parsed ||
      !Array.isArray(parsed.customers) ||
      !Array.isArray(parsed.services) ||
      !Array.isArray(parsed.transactions) ||
      !Array.isArray(parsed.ledgerEntries) ||
      !parsed.settings
    ) {
      return createSeedDatabase();
    }
    return parsed as CscDatabase;
  } catch {
    return createSeedDatabase();
  }
}

export function useCscStore() {
  const [db, setDb] = useState<CscDatabase>(() => loadDatabase());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors silently in constrained browsing modes
    }
  }, [db]);

  // Customer operations
  const addCustomer = useCallback(
    (input: Omit<Customer, 'id' | 'createdAt'>): Customer => {
      let created!: Customer;
      setDb((prev) => {
        created = {
          ...input,
          id: generateCustomerId(prev.customers.map((c) => c.id)),
          createdAt: new Date().toISOString(),
        };
        return { ...prev, customers: [created, ...prev.customers] };
      });
      return created;
    },
    [],
  );

  const updateCustomer = useCallback((id: string, updates: Partial<Omit<Customer, 'id' | 'createdAt'>>) => {
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.map((c) => (c.id === id ? { ...c, ...updates } : c)),
    }));
  }, []);

  const deleteCustomer = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      customers: prev.customers.filter((c) => c.id !== id),
    }));
  }, []);

  // Service operations
  const addService = useCallback((input: Omit<ServiceItem, 'id'>): ServiceItem => {
    let created!: ServiceItem;
    setDb((prev) => {
      created = {
        ...input,
        id: generateServiceId(prev.services.map((s) => s.id)),
      };
      return { ...prev, services: [created, ...prev.services] };
    });
    return created;
  }, []);

  const updateService = useCallback((id: string, updates: Partial<Omit<ServiceItem, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
  }, []);

  const deleteService = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      services: prev.services.filter((s) => s.id !== id),
    }));
  }, []);

  // Transaction operations
  const addTransaction = useCallback((input: Omit<Transaction, 'id'>): Transaction => {
    let created!: Transaction;
    setDb((prev) => {
      created = {
        ...input,
        id: generateTransactionId(
          prev.transactions.map((t) => t.id),
          input.dateTime,
        ),
        totalAmount: Number((input.govtFee + input.customerCharge).toFixed(2)),
      };
      return { ...prev, transactions: [created, ...prev.transactions] };
    });
    return created;
  }, []);

  const updateTransaction = useCallback((id: string, updates: Partial<Omit<Transaction, 'id'>>) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => {
        if (t.id !== id) return t;
        const merged = { ...t, ...updates };
        merged.totalAmount = Number((merged.govtFee + merged.customerCharge).toFixed(2));
        return merged;
      }),
    }));
  }, []);

  const setTransactionStatus = useCallback((id: string, paymentStatus: PaymentStatus) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.map((t) => (t.id === id ? { ...t, paymentStatus } : t)),
    }));
  }, []);

  const deleteTransaction = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }, []);

  // Ledger (Daily Income / Expense) operations
  const addLedgerEntry = useCallback((input: Omit<LedgerEntry, 'id' | 'createdAt'>): LedgerEntry => {
    let created!: LedgerEntry;
    setDb((prev) => {
      created = {
        ...input,
        id: generateLedgerId(
          input.type,
          prev.ledgerEntries.map((l) => l.id),
        ),
        createdAt: new Date().toISOString(),
      };
      return { ...prev, ledgerEntries: [created, ...prev.ledgerEntries] };
    });
    return created;
  }, []);

  const updateLedgerEntry = useCallback(
    (id: string, updates: Partial<Omit<LedgerEntry, 'id' | 'createdAt'>>) => {
      setDb((prev) => ({
        ...prev,
        ledgerEntries: prev.ledgerEntries.map((l) => (l.id === id ? { ...l, ...updates } : l)),
      }));
    },
    [],
  );

  const deleteLedgerEntry = useCallback((id: string) => {
    setDb((prev) => ({
      ...prev,
      ledgerEntries: prev.ledgerEntries.filter((l) => l.id !== id),
    }));
  }, []);

  // Settings & backup operations
  const updateSettings = useCallback((updates: Partial<BusinessSettings>) => {
    setDb((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...updates },
    }));
  }, []);

  const importDatabase = useCallback((data: CscDatabase): boolean => {
    if (
      !data ||
      !Array.isArray(data.customers) ||
      !Array.isArray(data.services) ||
      !Array.isArray(data.transactions) ||
      !Array.isArray(data.ledgerEntries) ||
      !data.settings
    ) {
      return false;
    }
    setDb(data);
    return true;
  }, []);

  const resetToSeed = useCallback(() => {
    setDb(createSeedDatabase());
  }, []);

  const clearAllRecords = useCallback(() => {
    setDb((prev) => ({
      ...prev,
      customers: [],
      transactions: [],
      ledgerEntries: [],
    }));
  }, []);

  return {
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
  };
}
