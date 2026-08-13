import {
  AlertTriangle,
  ArrowDownLeft,
  BellRing,
  Check,
  CheckCircle2,
  ChevronLeft,
  CircleHelp,
  Clock3,
  LockKeyhole,
  ReceiptText,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Smartphone,
  Trash2,
  WalletCards,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useCashierData } from '@/hooks/use-cashier-data';
import { notificationBridge, type Transaction } from '@/lib/notification-bridge';

const numberFormatter = new Intl.NumberFormat('ar-EG', {
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const integerFormatter = new Intl.NumberFormat('ar-EG');

const formatAmount = (amount: number) => `${numberFormatter.format(amount)} ج.م`;
const formatCount = (count: number) => integerFormatter.format(count);
const formatTime = (timestamp: string) =>
  new Intl.DateTimeFormat('ar-EG', { hour: '2-digit', minute: '2-digit' }).format(new Date(timestamp));
const formatDate = () =>
  new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

function BrandMark() {
  return (
    <div className="relative flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))] shadow-[0_8px_20px_hsl(var(--accent)/.24)]">
      <WalletCards size={22} strokeWidth={2.2} />
      <span className="absolute -bottom-1 -left-1 size-2.5 rounded-full border-2 border-[hsl(var(--background))] bg-[hsl(var(--primary))]" />
    </div>
  );
}

function StatusPill({ listening }: { listening: boolean }) {
  return (
    <div
      data-testid="status-listening"
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
        listening
          ? 'border-emerald-700/15 bg-emerald-500/10 text-emerald-800'
          : 'border-[hsl(var(--border))] bg-[hsl(var(--secondary))] text-[hsl(var(--muted-foreground))]'
      }`}
    >
      <span className={`relative flex size-2 ${listening ? 'animate-pulse-soft' : ''}`}>
        <span className={`absolute inline-flex size-full rounded-full ${listening ? 'bg-emerald-600' : 'bg-slate-400'}`} />
        {listening && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
      </span>
      {listening ? 'يستمع الآن' : 'الاستماع متوقف'}
    </div>
  );
}

function TransactionRow({ transaction }: { transaction: Transaction }) {
  return (
    <article
      data-testid={`row-transaction-${transaction.id}`}
      className="group flex items-center gap-3 border-b border-[hsl(var(--border)/.72)] py-4 last:border-0 sm:gap-4"
    >
      <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 transition-transform duration-200 group-hover:scale-105">
        <ArrowDownLeft size={19} strokeWidth={2.1} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-[hsl(var(--foreground))]">
          استلام عبر محفظة جيب
        </p>
        <div className="mt-1 flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))]">
          <span className="inline-flex items-center gap-1">
            <Clock3 size={12} />
            <span data-testid={`text-time-${transaction.id}`}>{formatTime(transaction.timestamp)}</span>
          </span>
          <span className="size-1 rounded-full bg-[hsl(var(--border))]" />
          <span className="font-ledger" dir="ltr" data-testid={`text-operation-${transaction.id}`}>
            {transaction.operationNumber}
          </span>
        </div>
      </div>
      <div className="text-left">
        <p className="font-ledger text-sm font-bold tracking-tight text-[hsl(var(--primary))]" dir="ltr" data-testid={`text-amount-${transaction.id}`}>
          + {formatAmount(transaction.amount)}
        </p>
        <span className="mt-1 block text-[10px] font-medium text-emerald-700/80">مؤكدة</span>
      </div>
    </article>
  );
}

function SkeletonRows() {
  return (
    <div className="space-y-1" data-testid="loading-transactions" aria-label="جار تحميل العمليات">
      {[0, 1, 2].map((item) => (
        <div key={item} className="flex items-center gap-3 border-b border-[hsl(var(--border)/.5)] py-4">
          <div className="size-10 animate-pulse rounded-xl bg-[hsl(var(--muted))]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-36 animate-pulse rounded-full bg-[hsl(var(--muted))]" />
            <div className="h-2.5 w-24 animate-pulse rounded-full bg-[hsl(var(--muted))]" />
          </div>
          <div className="h-3 w-20 animate-pulse rounded-full bg-[hsl(var(--muted))]" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const {
    transactions,
    status,
    total,
    isLoading,
    isRefreshing,
    error,
    bridgeAvailable,
    refresh,
    clearTransactions,
  } = useCashierData();
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const openSettings = async () => {
    setSettingsError(null);
    if (!bridgeAvailable) {
      setSettingsError('إعدادات الإشعارات تتوفر داخل تطبيق جيب فقط. افتح التطبيق من هاتفك لإكمال الربط.');
      return;
    }
    try {
      const opened = await notificationBridge.openNotificationAccessSettings();
      if (!opened) setSettingsError('لم نتمكن من فتح الإعدادات على هذا الجهاز.');
      else setNotice('تم فتح إعدادات الوصول. فعّل إشعارات جيب ثم عد إلى التطبيق.');
    } catch {
      setSettingsError('لم نتمكن من فتح الإعدادات على هذا الجهاز.');
    }
  };

  const confirmClear = () => {
    clearTransactions();
    setShowClearDialog(false);
    setNotice('تم مسح سجل اليوم من هذا الجهاز.');
  };

  return (
    <main dir="rtl" className="paper-noise min-h-[100dvh] overflow-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-80 overflow-hidden">
        <div className="absolute -right-24 -top-36 size-[28rem] rounded-full bg-[hsl(var(--accent)/.10)] blur-3xl" />
        <div className="absolute -left-28 top-16 size-72 rounded-full bg-[hsl(var(--primary)/.055)] blur-3xl" />
      </div>
      <div className="relative mx-auto w-full max-w-6xl px-4 pb-10 pt-5 sm:px-7 sm:pt-8 lg:px-10">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandMark />
            <div>
              <p className="text-[11px] font-semibold tracking-[.12em] text-[hsl(var(--muted-foreground))]">مساعد الكاشير</p>
              <h1 data-testid="text-app-name" className="mt-0.5 text-lg font-bold tracking-tight">جيب كاشير</h1>
            </div>
          </div>
          <div className="hidden items-center gap-2 text-left sm:flex">
            <div>
              <p className="text-xs font-semibold text-[hsl(var(--foreground))]">سجل اليوم</p>
              <p data-testid="text-current-date" className="mt-0.5 text-[11px] text-[hsl(var(--muted-foreground))]">{formatDate()}</p>
            </div>
            <div className="flex size-9 items-center justify-center rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card)/.66)] text-[hsl(var(--primary))]">
              <ReceiptText size={17} />
            </div>
          </div>
        </header>

        <section className="mt-8 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
          <div className="relative overflow-hidden rounded-[26px] bg-[hsl(var(--primary))] p-6 text-[hsl(var(--primary-foreground))] shadow-[var(--shadow-lg)] sm:p-8">
            <div className="soft-grid pointer-events-none absolute inset-0 opacity-30" />
            <div className="absolute -bottom-28 -left-12 size-64 rounded-full border border-[hsl(var(--accent)/.18)]" />
            <div className="absolute -bottom-20 -left-4 size-40 rounded-full border border-[hsl(var(--accent)/.12)]" />
            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-[hsl(var(--primary-foreground)/.72)]">إجمالي المدفوعات اليوم</p>
                  <p className="mt-4 font-ledger text-4xl font-bold tracking-[-.08em] sm:text-5xl" dir="ltr" data-testid="text-total-today">
                    {formatAmount(total)}
                  </p>
                </div>
                <div className="flex size-11 items-center justify-center rounded-2xl border border-[hsl(var(--accent)/.25)] bg-[hsl(var(--accent)/.13)] text-[hsl(var(--accent))]">
                  <ShieldCheck size={23} />
                </div>
              </div>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[hsl(var(--primary-foreground)/.14)] pt-4">
                <div>
                  <p className="text-[11px] text-[hsl(var(--primary-foreground)/.62)]">عدد العمليات</p>
                  <p className="mt-1 font-ledger text-lg font-bold" data-testid="text-transaction-count">{formatCount(transactions.length)}</p>
                </div>
                <div className="h-8 w-px bg-[hsl(var(--primary-foreground)/.14)]" />
                <div className="flex items-center gap-2 text-xs text-[hsl(var(--primary-foreground)/.72)]">
                  <CheckCircle2 size={15} className="text-[hsl(var(--accent))]" />
                  <span>كل العمليات محفوظة محلياً</span>
                </div>
              </div>
            </div>
          </div>

          <section className="rounded-[26px] border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.85)] p-5 shadow-[var(--shadow-sm)] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className={`flex size-10 items-center justify-center rounded-xl ${status.listening ? 'bg-emerald-500/12 text-emerald-700' : 'bg-[hsl(var(--secondary))] text-[hsl(var(--muted-foreground))]'}`}>
                  <BellRing size={20} />
                </div>
                <div>
                  <h2 className="text-sm font-bold">التقاط إشعارات جيب</h2>
                  <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">{bridgeAvailable ? 'متصل بتطبيق جيب الرسمي' : 'وضع المتصفح — سجل محلي'}</p>
                </div>
              </div>
              <StatusPill listening={status.listening} />
            </div>
            <div className="mt-5 rounded-2xl border border-[hsl(var(--border)/.7)] bg-[hsl(var(--secondary)/.46)] p-3.5">
              <div className="flex gap-2.5">
                {bridgeAvailable ? <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-700" /> : <Smartphone size={17} className="mt-0.5 shrink-0 text-[hsl(var(--muted-foreground))]" />}
                <p className="text-xs leading-6 text-[hsl(var(--muted-foreground))]">
                  {bridgeAvailable
                    ? status.enabled
                      ? 'الوصول مفعّل. سنلتقط إشعارات الدفع الرسمية ونضيفها للسجل تلقائياً.'
                      : 'فعّل الوصول إلى الإشعارات حتى نتمكن من تأكيد كل دفعة.'
                    : 'السجل يعمل الآن من ذاكرة هذا المتصفح. الربط التلقائي يتطلب فتح التطبيق على الهاتف.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="button-open-settings"
              onClick={() => void openSettings()}
              className="mt-4 flex w-full items-center justify-between rounded-xl border border-[hsl(var(--primary)/.2)] bg-[hsl(var(--primary))] px-4 py-3 text-right text-sm font-semibold text-[hsl(var(--primary-foreground))] transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-sm)] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="flex items-center gap-2"><Settings2 size={17} /> فتح إعدادات الوصول</span>
              <ChevronLeft size={17} />
            </button>
            {!bridgeAvailable && <p className="mt-2 text-center text-[10px] text-[hsl(var(--muted-foreground))]">الزر متاح عند تشغيل نسخة الهاتف</p>}
            {settingsError && (
              <div data-testid="status-settings-error" className="mt-3 flex items-start gap-2 rounded-xl bg-[hsl(var(--destructive)/.09)] p-3 text-xs leading-5 text-[hsl(var(--destructive))]">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" /> <span>{settingsError}</span>
              </div>
            )}
          </section>
        </section>

        <section className="mt-7 rounded-[26px] border border-[hsl(var(--card-border))] bg-[hsl(var(--card)/.8)] p-5 shadow-[var(--shadow-sm)] sm:p-7">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-[hsl(var(--accent))]" />
                <p className="text-xs font-semibold tracking-[.09em] text-[hsl(var(--muted-foreground))]">المراجعة اليومية</p>
              </div>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">سجل العمليات</h2>
              <p className="mt-1.5 text-sm text-[hsl(var(--muted-foreground))]">كل دفعة موثقة في مكان واحد، من الأحدث إلى الأقدم.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="button-refresh-transactions"
                onClick={() => void refresh(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--background)/.6)] px-3.5 py-2.5 text-xs font-semibold text-[hsl(var(--foreground))] transition-colors hover:bg-[hsl(var(--secondary))] active:scale-[.98]"
              >
                <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
                تحديث
              </button>
              <button
                type="button"
                data-testid="button-clear-transactions"
                onClick={() => setShowClearDialog(true)}
                disabled={transactions.length === 0}
                className="inline-flex items-center gap-2 rounded-xl border border-[hsl(var(--destructive)/.22)] bg-[hsl(var(--destructive)/.04)] px-3.5 py-2.5 text-xs font-semibold text-[hsl(var(--destructive))] transition-colors hover:bg-[hsl(var(--destructive)/.09)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 size={15} />
                مسح السجل
              </button>
            </div>
          </div>

          <div className="mt-6">
            {isLoading ? <SkeletonRows /> : error ? (
              <div data-testid="status-transactions-error" className="flex flex-col items-center rounded-2xl border border-[hsl(var(--destructive)/.2)] bg-[hsl(var(--destructive)/.05)] px-5 py-10 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-[hsl(var(--destructive)/.1)] text-[hsl(var(--destructive))]"><AlertTriangle size={23} /></div>
                <h3 className="mt-4 text-sm font-bold">تعذّر تحديث السجل</h3>
                <p className="mt-1.5 max-w-sm text-xs leading-5 text-[hsl(var(--muted-foreground))]">{error}</p>
                <button type="button" data-testid="button-retry-transactions" onClick={() => void refresh()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[hsl(var(--primary))] px-4 py-2.5 text-xs font-semibold text-[hsl(var(--primary-foreground))]">
                  <RefreshCw size={14} /> حاول مرة أخرى
                </button>
              </div>
            ) : transactions.length === 0 ? (
              <div data-testid="empty-transactions" className="relative flex flex-col items-center overflow-hidden rounded-2xl border border-dashed border-[hsl(var(--border))] bg-[hsl(var(--secondary)/.28)] px-5 py-12 text-center">
                <div className="absolute inset-x-0 top-0 h-1 bg-[hsl(var(--accent)/.55)]" />
                <div className="flex size-14 items-center justify-center rounded-2xl bg-[hsl(var(--accent)/.16)] text-[hsl(var(--primary))]">
                  <ReceiptText size={26} />
                </div>
                <h3 className="mt-4 text-base font-bold">السجل جاهز لأول عملية</h3>
                <p className="mt-2 max-w-xs text-sm leading-6 text-[hsl(var(--muted-foreground))]">عند وصول دفعة جديدة، ستظهر هنا مع وقتها ورقم العملية لتراجعها بثقة.</p>
                <div className="mt-5 flex items-center gap-2 text-[11px] font-semibold text-[hsl(var(--muted-foreground))]"><LockKeyhole size={13} /> محفوظ على هذا الجهاز</div>
              </div>
            ) : (
              <div data-testid="list-transactions">
                {transactions.map((transaction) => <TransactionRow key={transaction.id} transaction={transaction} />)}
              </div>
            )}
          </div>
          {transactions.length > 0 && !isLoading && (
            <div className="mt-5 flex items-center gap-2 border-t border-[hsl(var(--border)/.65)] pt-4 text-[11px] text-[hsl(var(--muted-foreground))]">
              <CircleHelp size={14} />
              <span>الأرقام مأخوذة من الإشعار الرسمي لمحفظة جيب.</span>
            </div>
          )}
        </section>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-[hsl(var(--muted-foreground))]">
          <span className="flex items-center gap-1.5"><ShieldCheck size={14} className="text-emerald-700" /> وضوح في كل عملية</span>
          <span>المصدر: {status.sourcePackage}</span>
        </footer>
      </div>

      {notice && (
        <div data-testid="status-notice" className="fixed bottom-5 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-start gap-3 rounded-2xl border border-emerald-700/15 bg-[hsl(var(--card))] px-4 py-3.5 text-sm shadow-[var(--shadow-lg)] animate-rise-in">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-700" />
          <p className="flex-1 leading-6">{notice}</p>
          <button type="button" data-testid="button-dismiss-notice" onClick={() => setNotice(null)} className="text-[hsl(var(--muted-foreground))]"><X size={17} /></button>
        </div>
      )}

      {showClearDialog && (
        <div data-testid="dialog-clear-transactions" className="fixed inset-0 z-50 flex items-end justify-center bg-[hsl(var(--foreground)/.35)] p-4 sm:items-center">
          <div role="dialog" aria-modal="true" aria-labelledby="clear-title" className="w-full max-w-sm rounded-[24px] border border-[hsl(var(--card-border))] bg-[hsl(var(--card))] p-5 shadow-[var(--shadow-2xl)] animate-rise-in">
            <div className="flex items-start justify-between gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-[hsl(var(--destructive)/.1)] text-[hsl(var(--destructive))]"><Trash2 size={19} /></div>
              <button type="button" data-testid="button-close-clear-dialog" onClick={() => setShowClearDialog(false)} className="rounded-lg p-1.5 text-[hsl(var(--muted-foreground))] hover:bg-[hsl(var(--secondary))]"><X size={18} /></button>
            </div>
            <h2 id="clear-title" className="mt-4 text-lg font-bold">مسح سجل اليوم؟</h2>
            <p className="mt-2 text-sm leading-6 text-[hsl(var(--muted-foreground))]">سيتم حذف {formatCount(transactions.length)} عمليات من ذاكرة هذا الجهاز. لا يمكن التراجع عن هذا الإجراء.</p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" data-testid="button-cancel-clear" onClick={() => setShowClearDialog(false)} className="rounded-xl border border-[hsl(var(--border))] px-4 py-3 text-sm font-semibold hover:bg-[hsl(var(--secondary))]">إلغاء</button>
              <button type="button" data-testid="button-confirm-clear" onClick={confirmClear} className="rounded-xl bg-[hsl(var(--destructive))] px-4 py-3 text-sm font-semibold text-[hsl(var(--destructive-foreground))] hover:brightness-105"><Check size={16} className="ml-1 inline-block" /> مسح الآن</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}