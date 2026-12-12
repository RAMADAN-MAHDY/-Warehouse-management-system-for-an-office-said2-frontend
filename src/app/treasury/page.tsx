'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Landmark,
  Plus,
  ArrowLeftRight,
  Loader2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Pencil,
  XCircle,
  Download,
  Search,
  Lock,
  Unlock,
  Trash2,
} from 'lucide-react';
import { treasuryService } from '@/services/api';
import { TreasuryAccount, TreasuryEntry, TreasurySummary } from '@/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/Table';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import Modal from '@/components/ui/Modal';

const METHOD_LABELS: Record<string, string> = {
  cash: 'نقدي',
  bank_transfer: 'تحويل بنكي',
  cheque: 'شيك',
  other: 'أخرى',
  transfer: 'تحويل داخلي',
};

const EMPTY_ENTRY_FORM = {
  accountId: '',
  direction: 'in' as 'in' | 'out',
  amount: '',
  method: 'cash',
  date: new Date().toISOString().split('T')[0],
  description: '',
};

export default function TreasuryPage() {
  const [accounts, setAccounts] = useState<TreasuryAccount[]>([]);
  const [summary, setSummary] = useState<TreasurySummary | null>(null);
  const [entries, setEntries] = useState<TreasuryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [entriesLoading, setEntriesLoading] = useState(false);

  // الفلاتر
  const [filterAccount, setFilterAccount] = useState('');
  const [filterDirection, setFilterDirection] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1, limit: 20 });
  const [totals, setTotals] = useState({ totalIn: 0, totalOut: 0, net: 0 });

  // النوافذ
  const [entryModal, setEntryModal] = useState(false);
  const [entryForm, setEntryForm] = useState({ ...EMPTY_ENTRY_FORM });
  const [saving, setSaving] = useState(false);

  const [transferModal, setTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    fromAccountId: '',
    toAccountId: '',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
  });

  const [accountModal, setAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TreasuryAccount | null>(null);
  const [accountForm, setAccountForm] = useState({
    name: '',
    type: 'cash' as 'cash' | 'bank',
    openingBalance: '',
    note: '',
  });

  const [voidTarget, setVoidTarget] = useState<TreasuryEntry | null>(null);
  const [voidReason, setVoidReason] = useState('');

  const activeAccounts = useMemo(() => accounts.filter((a) => a.isActive), [accounts]);

  const fetchAccountsAndSummary = async () => {
    try {
      const [accountsRes, summaryRes] = await Promise.all([
        treasuryService.getAccounts({ includeClosed: true }),
        treasuryService.getSummary(),
      ]);
      if (accountsRes.status) setAccounts(accountsRes.data || []);
      if (summaryRes.status) setSummary(summaryRes.data);
    } catch (error) {
      toast.error('حدث خطأ أثناء جلب بيانات الخزينة');
    } finally {
      setLoading(false);
    }
  };

  const fetchEntries = async () => {
    setEntriesLoading(true);
    try {
      const res = await treasuryService.getEntries({
        accountId: filterAccount || undefined,
        direction: (filterDirection || undefined) as 'in' | 'out' | undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
        search: search.trim() || undefined,
        page,
        limit: 20,
      });
      if (res.status) {
        setEntries(res.data || []);
        setTotals(res.totals || { totalIn: 0, totalOut: 0, net: 0 });
        if (res.pagination) setPagination(res.pagination);
      }
    } catch (error) {
      toast.error('حدث خطأ أثناء جلب الحركات');
    } finally {
      setEntriesLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountsAndSummary();
  }, []);

  useEffect(() => {
    fetchEntries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, filterAccount, filterDirection, filterFrom, filterTo]);

  const refreshAll = async () => {
    await Promise.all([fetchAccountsAndSummary(), fetchEntries()]);
  };

  const openNewEntry = (direction: 'in' | 'out') => {
    setEntryForm({
      ...EMPTY_ENTRY_FORM,
      direction,
      accountId: activeAccounts[0]?._id || '',
    });
    setEntryModal(true);
  };

  const handleSaveEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(entryForm.amount);
    if (!entryForm.accountId) return toast.error('اختر الصندوق الأول');
    if (isNaN(amount) || amount <= 0) return toast.error('أدخل مبلغ صحيح أكبر من صفر');
    if (!entryForm.description.trim()) return toast.error('اكتب بيان الحركة');

    setSaving(true);
    try {
      const res = await treasuryService.createEntry({
        accountId: entryForm.accountId,
        direction: entryForm.direction,
        amount,
        method: entryForm.method,
        date: entryForm.date || undefined,
        description: entryForm.description.trim(),
      });
      if (res.status) {
        toast.success('تم تسجيل الحركة');
        setEntryModal(false);
        const created = res.data;
        if (created && created._id) {
          const account = accounts.find((a) => a._id === created.accountId);
          setEntries((prev) => [
            { ...created, accountId: account ? { _id: account._id, name: account.name, type: account.type } : created.accountId },
            ...prev,
          ]);
        }
        refreshAll();
      } else {
        toast.error(res.message || 'فشل تسجيل الحركة');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء تسجيل الحركة'));
    } finally {
      setSaving(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(transferForm.amount);
    if (!transferForm.fromAccountId || !transferForm.toAccountId) return toast.error('اختر الصندوقين');
    if (transferForm.fromAccountId === transferForm.toAccountId) return toast.error('لازم صندوقين مختلفين');
    if (isNaN(amount) || amount <= 0) return toast.error('أدخل مبلغ صحيح أكبر من صفر');

    setSaving(true);
    try {
      const res = await treasuryService.createTransfer({
        fromAccountId: transferForm.fromAccountId,
        toAccountId: transferForm.toAccountId,
        amount,
        date: transferForm.date || undefined,
        description: transferForm.description.trim() || undefined,
      });
      if (res.status) {
        toast.success('تم تسجيل التحويل');
        setTransferModal(false);
        setTransferForm({
          fromAccountId: '',
          toAccountId: '',
          amount: '',
          date: new Date().toISOString().split('T')[0],
          description: '',
        });
        refreshAll();
      } else {
        toast.error(res.message || 'فشل تسجيل التحويل');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء التحويل'));
    } finally {
      setSaving(false);
    }
  };

  const openNewAccount = () => {
    setEditingAccount(null);
    setAccountForm({ name: '', type: 'cash', openingBalance: '', note: '' });
    setAccountModal(true);
  };

  const openEditAccount = (account: TreasuryAccount) => {
    setEditingAccount(account);
    setAccountForm({
      name: account.name,
      type: account.type,
      openingBalance: String(account.openingBalance ?? ''),
      note: account.note || '',
    });
    setAccountModal(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountForm.name.trim()) return toast.error('اكتب اسم الصندوق');

    setSaving(true);
    try {
      const payload = {
        name: accountForm.name.trim(),
        type: accountForm.type,
        openingBalance: parseFloat(accountForm.openingBalance) || 0,
        note: accountForm.note.trim() || undefined,
      };
      const res = editingAccount
        ? await treasuryService.updateAccount(editingAccount._id, payload)
        : await treasuryService.createAccount(payload);

      if (res.status) {
        toast.success(editingAccount ? 'تم تعديل الصندوق' : 'تم إنشاء الصندوق');
        setAccountModal(false);
        // بنحدّث القايمة فورًا من رد السيرفر عشان الصندوق يظهر من غير إعادة تحميل
        const saved = res.data;
        if (saved && saved._id) {
          setAccounts((prev) => {
            const exists = prev.some((a) => a._id === saved._id);
            const normalized = {
              ...saved,
              balance: saved.balance ?? Number(saved.openingBalance || 0),
              totalIn: saved.totalIn ?? 0,
              totalOut: saved.totalOut ?? 0,
            };
            return exists ? prev.map((a) => (a._id === saved._id ? normalized : a)) : [...prev, normalized];
          });
        }
        refreshAll();
      } else {
        toast.error(res.message || 'فشل حفظ الصندوق');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء حفظ الصندوق'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAccount = async (account: TreasuryAccount) => {
    try {
      const res = account.isActive
        ? await treasuryService.closeAccount(account._id)
        : await treasuryService.openAccount(account._id);
      if (res.status) {
        toast.success(account.isActive ? 'تم قفل الصندوق' : 'تم فتح الصندوق');
        refreshAll();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'تعذر تغيير حالة الصندوق'));
    }
  };

  const handleDeleteAccount = async (account: TreasuryAccount) => {
    if (!confirm(`حذف الصندوق «${account.name}»؟ الحذف مسموح بس لو مفيش عليه حركات سارية.`)) return;
    try {
      const res = await treasuryService.deleteAccount(account._id);
      if (res.status) {
        toast.success('تم حذف الصندوق');
        setAccounts((prev) => prev.filter((a) => a._id !== account._id));
        refreshAll();
      } else {
        toast.error(res.message || 'تعذر حذف الصندوق');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'تعذر حذف الصندوق'));
    }
  };

  const handleVoid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voidTarget) return;
    if (voidReason.trim().length < 2) return toast.error('اكتب سبب الإلغاء');

    setSaving(true);
    try {
      const res = voidTarget.transferGroupId
        ? await treasuryService.voidTransfer(voidTarget.transferGroupId, voidReason.trim())
        : await treasuryService.voidEntry(voidTarget._id, voidReason.trim());
      if (res.status) {
        toast.success('تم إلغاء الحركة');
        setVoidTarget(null);
        setVoidReason('');
        refreshAll();
      } else {
        toast.error(res.message || 'فشل إلغاء الحركة');
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء الإلغاء'));
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await treasuryService.exportExcel({
        accountId: filterAccount || undefined,
        from: filterFrom || undefined,
        to: filterTo || undefined,
      });
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'treasury.xlsx';
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      toast.error('تعذر تصدير الملف');
    }
  };

  const accountName = (entry: TreasuryEntry) =>
    typeof entry.accountId === 'string' ? '-' : entry.accountId?.name || '-';

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <Landmark className="text-emerald-500" />
            الخزينة
          </h1>
          <p className="text-gray-400 mt-1">مقبوضات ومدفوعات الشركة في كل صندوق وحساب بنكي</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" icon={<Plus size={18} />} onClick={() => openNewEntry('in')}>
            حركة جديدة
          </Button>
          <Button
            variant="outline"
            icon={<ArrowLeftRight size={18} />}
            onClick={() => {
              setTransferForm({
                fromAccountId: activeAccounts[0]?._id || '',
                toAccountId: activeAccounts[1]?._id || '',
                amount: '',
                date: new Date().toISOString().split('T')[0],
                description: '',
              });
              setTransferModal(true);
            }}
          >
            تحويل بين الصناديق
          </Button>
          <Button variant="ghost" icon={<Plus size={18} />} onClick={openNewAccount}>
            صندوق جديد
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-blue-500" size={40} />
          <p className="text-gray-400">جاري تحميل البيانات...</p>
        </div>
      ) : (
        <>
          {/* كروت الملخص */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="glass p-5 rounded-2xl border border-white/10">
              <p className="text-sm text-gray-400">إجمالي الخزينة</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{formatCurrency(summary?.total || 0)}</p>
            </div>
            <div className="glass p-5 rounded-2xl border border-white/10">
              <p className="text-sm text-gray-400">كاش</p>
              <p className="text-2xl font-bold text-white mt-1">{formatCurrency(summary?.cash || 0)}</p>
            </div>
            <div className="glass p-5 rounded-2xl border border-white/10">
              <p className="text-sm text-gray-400">بنكي</p>
              <p className="text-2xl font-bold text-white mt-1">{formatCurrency(summary?.bank || 0)}</p>
            </div>
            <div className="glass p-5 rounded-2xl border border-white/10">
              <p className="text-sm text-gray-400">حركة الشهر (قبض / صرف)</p>
              <p className="text-lg font-bold mt-1 flex items-center gap-2">
                <span className="text-green-400">{formatCurrency(summary?.monthIn || 0)}</span>
                <span className="text-gray-500">/</span>
                <span className="text-red-400">{formatCurrency(summary?.monthOut || 0)}</span>
              </p>
            </div>
          </div>

          {/* الصناديق */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {accounts.length === 0 ? (
              <div className="glass p-6 rounded-2xl border border-white/10 md:col-span-3 text-center text-gray-400">
                مفيش صناديق لسه. ابدأ بإنشاء «الخزينة الرئيسية» أو حسابك البنكي.
              </div>
            ) : (
              accounts.map((account) => (
                <div
                  key={account._id}
                  className={`glass p-5 rounded-2xl border ${account.isActive ? 'border-white/10' : 'border-gray-700/50 opacity-60'}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-white font-bold flex items-center gap-2">
                        {account.type === 'bank' ? <Landmark size={16} className="text-blue-400" /> : <Wallet size={16} className="text-emerald-400" />}
                        {account.name}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {account.type === 'bank' ? 'حساب بنكي' : 'صندوق كاش'}
                        {!account.isActive && ' — مقفول'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => openEditAccount(account)} className="text-blue-400">
                        <Pencil size={15} />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleAccount(account)}
                        className={account.isActive ? 'text-amber-400' : 'text-green-400'}
                      >
                        {account.isActive ? <Lock size={15} /> : <Unlock size={15} />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteAccount(account)}
                        className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                      >
                        <Trash2 size={15} />
                      </Button>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-white mt-3">{formatCurrency(account.balance || 0)}</p>
                  <div className="flex items-center gap-4 text-xs text-gray-400 mt-2">
                    <span className="flex items-center gap-1 text-green-400">
                      <TrendingUp size={13} /> {formatCurrency(account.totalIn || 0)}
                    </span>
                    <span className="flex items-center gap-1 text-red-400">
                      <TrendingDown size={13} /> {formatCurrency(account.totalOut || 0)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* الفلاتر */}
          <div className="glass p-4 rounded-xl border border-white/10 flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[180px]">
              <label className="text-xs text-gray-400 block mb-1">الصندوق</label>
              <select
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm"
                value={filterAccount}
                onChange={(e) => {
                  setPage(1);
                  setFilterAccount(e.target.value);
                }}
              >
                <option value="">كل الصناديق</option>
                {accounts.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="min-w-[130px]">
              <label className="text-xs text-gray-400 block mb-1">النوع</label>
              <select
                className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm"
                value={filterDirection}
                onChange={(e) => {
                  setPage(1);
                  setFilterDirection(e.target.value);
                }}
              >
                <option value="">الكل</option>
                <option value="in">قبض</option>
                <option value="out">صرف</option>
              </select>
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">من تاريخ</label>
              <input
                type="date"
                className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm"
                value={filterFrom}
                onChange={(e) => {
                  setPage(1);
                  setFilterFrom(e.target.value);
                }}
              />
            </div>

            <div>
              <label className="text-xs text-gray-400 block mb-1">إلى تاريخ</label>
              <input
                type="date"
                className="px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm"
                value={filterTo}
                onChange={(e) => {
                  setPage(1);
                  setFilterTo(e.target.value);
                }}
              />
            </div>

            <div className="flex-1 min-w-[180px]">
              <label className="text-xs text-gray-400 block mb-1">بحث في البيان</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="مثال: تحصيل من عميل"
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-700 rounded-lg text-white text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setPage(1);
                      fetchEntries();
                    }
                  }}
                />
                <Button variant="outline" size="icon" onClick={() => { setPage(1); fetchEntries(); }}>
                  <Search size={16} />
                </Button>
              </div>
            </div>

            <Button variant="ghost" icon={<Download size={16} />} onClick={handleExport}>
              تصدير Excel
            </Button>
          </div>

          {/* جدول الحركات */}
          <div className="flex items-center justify-between text-sm text-gray-400 px-1">
            <span>
              إجمالي المعروض: قبض <span className="text-green-400">{formatCurrency(totals.totalIn)}</span> — صرف{' '}
              <span className="text-red-400">{formatCurrency(totals.totalOut)}</span>
            </span>
            {entriesLoading && <Loader2 className="animate-spin text-blue-500" size={16} />}
          </div>

          <Table data={entries}>
            <TableHeader>
              <TableRow>
                <TableHead>التاريخ</TableHead>
                <TableHead>الصندوق</TableHead>
                <TableHead>النوع</TableHead>
                <TableHead>المبلغ</TableHead>
                <TableHead>الطريقة</TableHead>
                <TableHead>البيان</TableHead>
                <TableHead>المستند</TableHead>
                <TableHead className="text-center">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {entries.length > 0 ? (
                entries.map((entry) => (
                  <TableRow key={entry._id} className={entry.status === 'voided' ? 'opacity-50' : ''}>
                    <TableCell>{formatDate(entry.date)}</TableCell>
                    <TableCell>{accountName(entry)}</TableCell>
                    <TableCell>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                          entry.direction === 'in'
                            ? 'bg-green-100 text-green-800 border-green-300'
                            : 'bg-red-100 text-red-800 border-red-300'
                        }`}
                      >
                        {entry.direction === 'in' ? 'قبض' : 'صرف'}
                      </span>
                    </TableCell>
                    <TableCell className={`font-bold ${entry.direction === 'in' ? 'text-green-400' : 'text-red-400'}`}>
                      {formatCurrency(entry.amount)}
                    </TableCell>
                    <TableCell className="text-gray-300 text-sm">{METHOD_LABELS[entry.method] || entry.method}</TableCell>
                    <TableCell className="text-white">{entry.description}</TableCell>
                    <TableCell className="text-gray-400 text-sm">{entry.referenceLabel || '-'}</TableCell>
                    <TableCell>
                      <div className="flex items-center justify-center gap-1">
                        {entry.status === 'active' && ['manual', 'transfer'].includes(entry.referenceType) ? (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                            onClick={() => {
                              setVoidTarget(entry);
                              setVoidReason('');
                            }}
                          >
                            <XCircle size={16} />
                          </Button>
                        ) : (
                          <span className="text-xs text-gray-500">{entry.status === 'voided' ? 'ملغية' : 'مرتبطة بمستند'}</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-10 text-gray-500">
                    مفيش حركات مسجلة على الفلتر الحالي
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <Button
                  key={p}
                  variant={page === p ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setPage(p)}
                  className="h-9 w-9 p-0"
                >
                  {p}
                </Button>
              ))}
            </div>
          )}
        </>
      )}

      {/* نافذة حركة جديدة */}
      <Modal isOpen={entryModal} onClose={() => setEntryModal(false)} title="تسجيل حركة خزينة" maxWidth="md">
        <form onSubmit={handleSaveEntry} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setEntryForm({ ...entryForm, direction: 'in' })}
              className={`py-2.5 rounded-xl border text-sm font-bold ${
                entryForm.direction === 'in'
                  ? 'bg-green-600/20 border-green-500 text-green-300'
                  : 'bg-gray-900 border-gray-700 text-gray-400'
              }`}
            >
              قبض (فلوس داخلة)
            </button>
            <button
              type="button"
              onClick={() => setEntryForm({ ...entryForm, direction: 'out' })}
              className={`py-2.5 rounded-xl border text-sm font-bold ${
                entryForm.direction === 'out'
                  ? 'bg-red-600/20 border-red-500 text-red-300'
                  : 'bg-gray-900 border-gray-700 text-gray-400'
              }`}
            >
              صرف (فلوس خارجة)
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">الصندوق</label>
            <select
              required
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={entryForm.accountId}
              onChange={(e) => setEntryForm({ ...entryForm, accountId: e.target.value })}
            >
              <option value="">اختر الصندوق</option>
              {activeAccounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">المبلغ</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={entryForm.amount}
                onChange={(e) => setEntryForm({ ...entryForm, amount: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">طريقة الدفع</label>
              <select
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={entryForm.method}
                onChange={(e) => setEntryForm({ ...entryForm, method: e.target.value })}
              >
                <option value="cash">نقدي</option>
                <option value="bank_transfer">تحويل بنكي</option>
                <option value="cheque">شيك</option>
                <option value="other">أخرى</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">التاريخ</label>
            <input
              type="date"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={entryForm.date}
              onChange={(e) => setEntryForm({ ...entryForm, date: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">البيان</label>
            <input
              type="text"
              required
              maxLength={300}
              placeholder="مثال: تحصيل من عميل / إيجار المحل"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={entryForm.description}
              onChange={(e) => setEntryForm({ ...entryForm, description: e.target.value })}
            />
          </div>

          <div className="pt-3 flex gap-3">
            <Button type="submit" variant="primary" className="flex-1" loading={saving}>
              حفظ الحركة
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => setEntryModal(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة التحويل */}
      <Modal isOpen={transferModal} onClose={() => setTransferModal(false)} title="تحويل بين الصناديق" maxWidth="md">
        <form onSubmit={handleTransfer} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">من صندوق</label>
            <select
              required
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={transferForm.fromAccountId}
              onChange={(e) => setTransferForm({ ...transferForm, fromAccountId: e.target.value })}
            >
              <option value="">اختر الصندوق</option>
              {activeAccounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">إلى صندوق</label>
            <select
              required
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={transferForm.toAccountId}
              onChange={(e) => setTransferForm({ ...transferForm, toAccountId: e.target.value })}
            >
              <option value="">اختر الصندوق</option>
              {activeAccounts.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">المبلغ</label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={transferForm.amount}
                onChange={(e) => setTransferForm({ ...transferForm, amount: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">التاريخ</label>
              <input
                type="date"
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={transferForm.date}
                onChange={(e) => setTransferForm({ ...transferForm, date: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">ملاحظة (اختياري)</label>
            <input
              type="text"
              maxLength={300}
              placeholder="مثال: إيداع نقدية في البنك"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={transferForm.description}
              onChange={(e) => setTransferForm({ ...transferForm, description: e.target.value })}
            />
          </div>

          <div className="pt-3 flex gap-3">
            <Button type="submit" variant="primary" className="flex-1" loading={saving}>
              تنفيذ التحويل
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => setTransferModal(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة الصندوق */}
      <Modal
        isOpen={accountModal}
        onClose={() => setAccountModal(false)}
        title={editingAccount ? 'تعديل الصندوق' : 'صندوق جديد'}
        maxWidth="md"
      >
        <form onSubmit={handleSaveAccount} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">اسم الصندوق</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="مثال: الخزينة الرئيسية / بنك مصر"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={accountForm.name}
              onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">النوع</label>
              <select
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={accountForm.type}
                onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value as 'cash' | 'bank' })}
              >
                <option value="cash">صندوق كاش</option>
                <option value="bank">حساب بنكي</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-300">رصيد أول المدة</label>
              <input
                type="number"
                step="0.01"
                className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
                value={accountForm.openingBalance}
                onChange={(e) => setAccountForm({ ...accountForm, openingBalance: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">ملاحظة (اختياري)</label>
            <input
              type="text"
              maxLength={300}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={accountForm.note}
              onChange={(e) => setAccountForm({ ...accountForm, note: e.target.value })}
            />
          </div>

          <div className="pt-3 flex gap-3">
            <Button type="submit" variant="primary" className="flex-1" loading={saving}>
              حفظ
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => setAccountModal(false)}>
              إلغاء
            </Button>
          </div>
        </form>
      </Modal>

      {/* نافذة الإلغاء */}
      <Modal isOpen={!!voidTarget} onClose={() => setVoidTarget(null)} title="إلغاء حركة خزينة" maxWidth="md">
        <form onSubmit={handleVoid} className="space-y-4">
          <p className="text-sm text-gray-300">
            الحركة: {voidTarget?.description} — {voidTarget ? formatCurrency(voidTarget.amount) : ''}
          </p>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300">سبب الإلغاء</label>
            <input
              type="text"
              required
              maxLength={300}
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white"
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
            />
          </div>
          <div className="pt-3 flex gap-3">
            <Button type="submit" variant="danger" className="flex-1" loading={saving}>
              تأكيد الإلغاء
            </Button>
            <Button type="button" variant="outline" className="flex-1" onClick={() => setVoidTarget(null)}>
              رجوع
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
