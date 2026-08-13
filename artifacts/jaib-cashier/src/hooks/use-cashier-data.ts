import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type AppStatus,
  notificationBridge,
  type Transaction,
} from '@/lib/notification-bridge';

const STORAGE_KEY = 'jaib-cashier:transactions';
const getStorageKey = () => `${STORAGE_KEY}:${new Date().toISOString().slice(0, 10)}`;

const makeSampleTransactions = (): Transaction[] => {
  const now = Date.now();
  return [
    {
      id: 'local-1',
      amount: 1280,
      operationNumber: 'JB-48291',
      timestamp: new Date(now - 18 * 60 * 1000).toISOString(),
      rawText: 'تم استلام مبلغ ١٢٨٠ جنيه عبر محفظة جيب',
    },
    {
      id: 'local-2',
      amount: 760,
      operationNumber: 'JB-48274',
      timestamp: new Date(now - 72 * 60 * 1000).toISOString(),
      rawText: 'تم استلام مبلغ ٧٦٠ جنيه عبر محفظة جيب',
    },
    {
      id: 'local-3',
      amount: 2190,
      operationNumber: 'JB-48210',
      timestamp: new Date(now - 4.2 * 60 * 60 * 1000).toISOString(),
      rawText: 'تم استلام مبلغ ٢١٩٠ جنيه عبر محفظة جيب',
    },
  ];
};

const readLocalTransactions = (): Transaction[] => {
  try {
    const stored = window.localStorage.getItem(getStorageKey());
    if (stored) {
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed as Transaction[] : [];
    }
    const initial = makeSampleTransactions();
    window.localStorage.setItem(getStorageKey(), JSON.stringify(initial));
    return initial;
  } catch {
    return [];
  }
};

const writeLocalTransactions = (transactions: Transaction[]) => {
  try {
    window.localStorage.setItem(getStorageKey(), JSON.stringify(transactions));
  } catch {
    // localStorage may be blocked in private browsing; the in-memory state still works.
  }
};

const isToday = (timestamp: string) => {
  const date = new Date(timestamp);
  const today = new Date();
  return date.getFullYear() === today.getFullYear()
    && date.getMonth() === today.getMonth()
    && date.getDate() === today.getDate();
};

const todayOnly = (items: Transaction[]) => items.filter((item) => isToday(item.timestamp));

export function useCashierData() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [status, setStatus] = useState<AppStatus>({
    enabled: false,
    listening: false,
    sourcePackage: 'المتصفح',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bridgeAvailable, setBridgeAvailable] = useState(false);

  const refresh = useCallback(async (background = false) => {
    if (background) setIsRefreshing(true);
    else setIsLoading(true);
    setError(null);

    const available = notificationBridge.isAvailable();
    setBridgeAvailable(available);

    if (!available) {
      const local = readLocalTransactions();
      setTransactions(local.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
      setStatus({ enabled: false, listening: false, sourcePackage: 'المتصفح' });
      setIsLoading(false);
      setIsRefreshing(false);
      return;
    }

    try {
      const [nextStatus, nativeTransactions] = await Promise.all([
        notificationBridge.getStatus(),
        notificationBridge.getTransactions(),
      ]);
      setStatus(nextStatus);
      setTransactions(todayOnly(nativeTransactions).sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
    } catch {
      setError('تعذّر الوصول إلى خدمة الإشعارات. حاول تحديث الحالة مرة أخرى.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh(true);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === getStorageKey()) {
        setTransactions(readLocalTransactions().sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp)));
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    window.addEventListener('storage', onStorage);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
      window.removeEventListener('storage', onStorage);
    };
  }, [refresh]);

  const clearTransactions = useCallback(async () => {
    setTransactions([]);
    if (bridgeAvailable) {
      await notificationBridge.clearTransactions?.();
    } else {
      writeLocalTransactions([]);
    }
  }, [bridgeAvailable]);

  const total = useMemo(
    () => transactions.reduce((sum, transaction) => sum + Number(transaction.amount || 0), 0),
    [transactions],
  );

  return {
    transactions,
    status,
    total,
    isLoading,
    isRefreshing,
    error,
    bridgeAvailable,
    refresh,
    clearTransactions,
  };
}