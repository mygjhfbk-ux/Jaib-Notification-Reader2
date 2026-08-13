import { Capacitor, registerPlugin } from '@capacitor/core';

export type Transaction = {
  id: string;
  amount: number;
  operationNumber: string;
  timestamp: string;
  rawText?: string;
};

export type AppStatus = {
  enabled: boolean;
  listening: boolean;
  sourcePackage: string;
};

export type NotificationBridge = {
  isAvailable: () => boolean;
  openNotificationAccessSettings: () => Promise<boolean>;
  getStatus: () => Promise<AppStatus>;
  getTransactions: () => Promise<Transaction[]>;
  clearTransactions?: () => Promise<boolean>;
};

type CapacitorWindow = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: Record<string, {
      openNotificationAccessSettings?: () => Promise<unknown>;
      getStatus?: () => Promise<AppStatus>;
      getTransactions?: () => Promise<{ transactions?: Transaction[] } | Transaction[]>;
      clearTransactions?: () => Promise<unknown>;
    }>;
  };
};

type NativeJaibCashierPlugin = {
  openNotificationAccessSettings: () => Promise<void>;
  getStatus: () => Promise<AppStatus>;
  getTransactions: () => Promise<{ transactions?: Transaction[] } | Transaction[]>;
  clearTransactions: () => Promise<void>;
};

const nativeJaibCashier = registerPlugin<NativeJaibCashierPlugin>('JaibCashier');

const getPlugin = () => {
  const capacitor = (window as CapacitorWindow).Capacitor;
  if (Capacitor.isNativePlatform()) return nativeJaibCashier;
  if (!capacitor?.isNativePlatform?.() || !capacitor.Plugins) return undefined;
  return Object.values(capacitor.Plugins).find((plugin) =>
    plugin.openNotificationAccessSettings || plugin.getStatus || plugin.getTransactions,
  );
};

export const notificationBridge: NotificationBridge = {
  isAvailable: () => Boolean(getPlugin()),
  openNotificationAccessSettings: async () => {
    const plugin = getPlugin();
    if (!plugin?.openNotificationAccessSettings) return false;
    await plugin.openNotificationAccessSettings();
    return true;
  },
  getStatus: async () => {
    const plugin = getPlugin();
    if (!plugin?.getStatus) {
      throw new Error('جسر الإشعارات غير متاح في هذا الجهاز');
    }
    return plugin.getStatus();
  },
  getTransactions: async () => {
    const plugin = getPlugin();
    if (!plugin?.getTransactions) return [];
    const result = await plugin.getTransactions();
    return Array.isArray(result) ? result : result.transactions ?? [];
  },
  clearTransactions: async () => {
    const plugin = getPlugin();
    if (!plugin?.clearTransactions) return false;
    await plugin.clearTransactions();
    return true;
  },
};