'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ClipboardCheck, Loader2, ArrowDownCircle, ArrowUpCircle, History, Search, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { fetchItemOptions } from '@/lib/selectFetchers';
import { inventoryAdjustmentService } from '@/services/api';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/Table';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import { InventoryAdjustment, Item } from '@/types';

const inputCls =
  'w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none';

const REASONS = ['تالف', 'فاقد', 'خطأ جرد', 'رصيد افتتاحي', 'أخرى'];

// اسم الصنف وكوده: الكود بيظهر لوحده بس لو مختلف عن الاسم
const itemLabel = (it: Item | null) => {
  const name = (it?.name || '').trim();
  const code = (it?.modelNumber || '').trim();
  return { name: name || code || '-', code: code && code !== name ? code : '' };
};

const todayStr = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default function StockAdjustmentsPage() {
  // نموذج التسوية
  const [item, setItem] = useState<Item | null>(null);
  const [direction, setDirection] = useState<'IN' | 'OUT'>('OUT');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [note, setNote] = useState('');
  const [unitCost, setUnitCost] = useState('');
  const [date, setDate] = useState(todayStr());
  const [saving, setSaving] = useState(false);

  // الجدول
  const [rows, setRows] = useState<InventoryAdjustment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const qtyNum = Number(qty);
  const validQty = qty !== '' && Number.isFinite(qtyNum) && qtyNum > 0;
  const delta = validQty ? (direction === 'IN' ? qtyNum : -qtyNum) : 0;
  const currentQty = item ? Number(item.quantity) : 0;
  const afterQty = currentQty + delta;
  const fetchRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await inventoryAdjustmentService.getAll({ page: 1, limit: 100 });
      if (res.status) setRows(res.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء جلب التسويات'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRows();
  }, [fetchRows]);

  // منع تمرير الصفحة اللي ورا النافذة على الموبايل
  useEffect(() => {
    if (!historyOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [historyOpen]);

  const hasFilter = !!(search.trim() || fromDate || toDate);
  const clearFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
  };

  const visibleRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : -Infinity;
    const to = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : Infinity;
    return rows.filter((r) => {
      const t = new Date(r.date).getTime();
      if (t < from || t > to) return false;
      if (!q) return true;
      const it = typeof r.itemId === 'object' && r.itemId ? (r.itemId as Item) : null;
      const hay = `${it?.name || ''} ${it?.modelNumber || ''} ${r.reason || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, search, fromDate, toDate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!item) {
      toast.error('اختر الصنف أولًا');
      return;
    }
    if (!validQty) {
      toast.error('اكتب كمية أكبر من صفر');
      return;
    }
    setSaving(true);
    try {
      const payload: Partial<InventoryAdjustment> & { itemId: string } = {
        itemId: item._id,
        qtyDelta: delta,
        reason: note.trim() ? `${reason} - ${note.trim()}` : reason,
      };
      if (direction === 'IN' && unitCost !== '' && Number(unitCost) >= 0) payload.unitCost = Number(unitCost);
      if (date && date !== todayStr()) payload.date = new Date(`${date}T12:00:00`).toISOString();
      const res = await inventoryAdjustmentService.create(payload);
      if (res.status) {
        toast.success('تمت تسوية المخزون وتسجيل الحركة');
        setItem({ ...item, quantity: afterQty });
        setQty('');
        setNote('');
        setUnitCost('');
        fetchRows();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء التسوية'));
    } finally {
      setSaving(false);
    }
  };

  const filters = (
    <div className="space-y-3">
      <div className="relative">
        <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        <input
          type="text"
          placeholder="ابحث بالصنف (اسم أو كود) أو السبب"
          className={`${inputCls} pr-10`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <div className="space-y-1">
          <label className="text-sm text-gray-400">من تاريخ</label>
          <input type="date" className={inputCls} value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div className="space-y-1">
          <label className="text-sm text-gray-400">إلى تاريخ</label>
          <input type="date" className={inputCls} value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={clearFilters}
          disabled={!hasFilter}
          className="col-span-2 md:col-span-1"
        >
          مسح الفلتر
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h1 className="text-3xl font-bold text-white flex items-center gap-3">
          <ClipboardCheck className="text-blue-500" />
          تسوية المخزون
        </h1>
        <p className="text-gray-400 mt-1">
          صحّح كمية صنف (تالف، فاقد، خطأ جرد، رصيد افتتاحي). كل تسوية بتتسجل بحركة وسبب.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-gray-800/50 border border-gray-700 rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">الصنف</label>
            <SearchableSelect<Item>
              value={item?._id || ''}
              selectedLabel={item ? `${item.name} (${item.modelNumber})` : undefined}
              fetchPage={fetchItemOptions}
              placeholder="ابحث بالاسم أو الموديل"
              onChange={(_, opt) => setItem(opt ? opt.raw : null)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">نوع التسوية</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDirection('IN')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition ${
                  direction === 'IN'
                    ? 'bg-green-500/20 border-green-500 text-green-400'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                <ArrowDownCircle size={18} /> وارد (زيادة)
              </button>
              <button
                type="button"
                onClick={() => setDirection('OUT')}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border transition ${
                  direction === 'OUT'
                    ? 'bg-red-500/20 border-red-500 text-red-400'
                    : 'bg-gray-900 border-gray-700 text-gray-400 hover:text-white'
                }`}
              >
                <ArrowUpCircle size={18} /> صادر (نقص)
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">الكمية</label>
            <input
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              placeholder="مثال: 3"
              className={inputCls}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">السبب</label>
            <select className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)}>
              {REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">التاريخ</label>
            <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">ملاحظة (اختياري)</label>
            <input
              type="text"
              maxLength={300}
              placeholder="تفاصيل إضافية"
              className={inputCls}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          {direction === 'IN' && (
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">تكلفة الوحدة (اختياري)</label>
              <input
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                placeholder="لو اتحددت بتتحسب متوسط التكلفة"
                className={inputCls}
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
              />
            </div>
          )}
        </div>

        {item && (
          <div className="grid grid-cols-2 gap-3 p-3 sm:p-4 bg-gray-900/60 rounded-xl border border-gray-700 text-sm">
            <div>
              <p className="text-gray-400">الكمية الحالية</p>
              <p className="text-xl font-bold text-white">{currentQty}</p>
            </div>
            <div>
              <p className="text-gray-400">الكمية بعد التسوية</p>
              <p className={`text-xl font-bold ${!validQty ? 'text-gray-500' : afterQty < 0 ? 'text-red-400' : 'text-green-400'}`}>
                {validQty ? afterQty : '-'}
              </p>
              {validQty && afterQty < 0 && <p className="text-xs text-red-400 mt-1">المخزون هيبقى بالسالب.</p>}
            </div>
          </div>
        )}

        <Button type="submit" variant="primary" loading={saving} className="w-full sm:w-auto">
          تنفيذ التسوية
        </Button>
      </form>

      {/* موبايل: زرار يفتح سجل التسويات في نافذة كاملة */}
      <button
        type="button"
        onClick={() => setHistoryOpen(true)}
        className="md:hidden w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-gray-700 bg-gray-800/60 text-white hover:bg-gray-700 transition"
      >
        <History size={20} className="text-blue-400" />
        سجل التسويات
      </button>

      {/* لاب: الجدول تحت الفورم زي ما هو + شريط البحث */}
      <div className="hidden md:block space-y-4">
        <h2 className="text-xl font-bold text-white">آخر التسويات</h2>
        {filters}
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="animate-spin text-blue-500" size={36} />
          </div>
        ) : (
          <Table data={visibleRows}>
            <TableHeader>
              <TableRow>
                <TableHead>التاريخ</TableHead>
                <TableHead>الصنف</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>التكلفة</TableHead>
                <TableHead>السبب</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleRows.length > 0 ? (
                visibleRows.map((r) => {
                  const it = typeof r.itemId === 'object' && r.itemId ? (r.itemId as Item) : null;
                  return (
                    <TableRow key={r._id}>
                      <TableCell>
                        <span className="inline-block whitespace-nowrap">{formatDate(r.date)}</span>
                      </TableCell>
                      <TableCell>
                        {it ? (
                          <div className="flex flex-col">
                            <span className="font-medium text-white">{itemLabel(it).name}</span>
                            {itemLabel(it).code && (
                              <span className="text-xs text-gray-400" dir="ltr">
                                {itemLabel(it).code}
                              </span>
                            )}
                          </div>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell className={`font-bold ${r.qtyDelta > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {r.qtyDelta > 0 ? '+' : ''}
                        {r.qtyDelta}
                      </TableCell>
                      <TableCell>{r.unitCost ? formatCurrency(r.unitCost) : '-'}</TableCell>
                      <TableCell>{r.reason || '-'}</TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-gray-500">
                    {hasFilter ? 'مفيش نتائج للبحث' : 'مفيش تسويات'}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
        <p className="text-xs text-gray-500">بيعرض آخر ١٠٠ تسوية.</p>
      </div>

      {/* موبايل: نافذة كاملة فيها السجل والبحث */}
      {historyOpen &&
        createPortal(
          <div className="md:hidden fixed inset-0 z-[60] bg-gray-900 flex flex-col" dir="rtl">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-700 bg-gray-800">
              <h2 className="text-lg font-bold text-white">سجل التسويات</h2>
              <button
                type="button"
                aria-label="قفل"
                onClick={() => setHistoryOpen(false)}
                className="p-2 rounded-lg text-gray-300 hover:text-white hover:bg-gray-700"
              >
                <X size={22} />
              </button>
            </div>
            <div className="p-4 space-y-3 border-b border-gray-800">{filters}</div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="animate-spin text-blue-500" size={36} />
                </div>
              ) : visibleRows.length === 0 ? (
                <p className="text-center text-gray-500 py-10">{hasFilter ? 'مفيش نتائج للبحث' : 'مفيش تسويات'}</p>
              ) : (
                visibleRows.map((r) => {
                  const it = typeof r.itemId === 'object' && r.itemId ? (r.itemId as Item) : null;
                  return (
                    <div
                      key={r._id}
                      className="bg-gray-800/60 border border-gray-700 rounded-xl p-3 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-white font-medium truncate">{it ? itemLabel(it).name : '-'}</p>
                        {it && itemLabel(it).code && (
                          <p className="text-xs text-gray-400 truncate" dir="ltr">
                            {itemLabel(it).code}
                          </p>
                        )}
                        <p className="text-sm text-gray-300">{r.reason || '-'}</p>
                        <p className="text-xs text-gray-500">
                          <span className="inline-block whitespace-nowrap">{formatDate(r.date)}</span>
                          {r.unitCost ? ` · ${formatCurrency(r.unitCost)}` : ''}
                        </p>
                      </div>
                      <span className={`text-xl font-bold shrink-0 ${r.qtyDelta > 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {r.qtyDelta > 0 ? '+' : ''}
                        {r.qtyDelta}
                      </span>
                    </div>
                  );
                })
              )}
              <p className="text-xs text-gray-500 text-center">بيعرض آخر ١٠٠ تسوية.</p>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
