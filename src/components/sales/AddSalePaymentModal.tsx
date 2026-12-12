'use client';

import React, { useState, useEffect } from 'react';
import { DollarSign, CreditCard, Hash, FileText, Wallet } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { saleService, treasuryService } from '@/services/api';
import { SaleInvoice, TreasuryAccount } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { toast } from 'sonner';

export interface GroupPaymentTarget {
  groupId: string;
  total: number;
  paidAmount: number;
  title?: string;
}

interface AddSalePaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale?: SaleInvoice | null;
  groupTarget?: GroupPaymentTarget | null;
  onSuccess: () => void;
}

export default function AddSalePaymentModal({
  isOpen,
  onClose,
  sale,
  groupTarget,
  onSuccess,
}: AddSalePaymentModalProps) {
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState<string>('');
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'cheque' | 'other'>('cash');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [note, setNote] = useState('');
  // الخزينة: الصندوق اللي الدفعة هتتسجل فيه (اختياري)
  const [accounts, setAccounts] = useState<TreasuryAccount[]>([]);
  const [accountId, setAccountId] = useState('');

  // الإجمالي بعد خصم المرتجعات، والمتبقي مقرّب لأقرب قرشين
  const totalVal = groupTarget
    ? groupTarget.total
    : sale
    ? sale.netTotal ?? (sale.total - (sale.returnedAmount || 0))
    : 0;
  const paidVal = groupTarget ? groupTarget.paidAmount : sale ? (sale.paidAmount || 0) : 0;
  const remainingDebt = Math.max(0, Number((totalVal - paidVal).toFixed(2)));

  const titleText = groupTarget
    ? `تسجيل دفعة للمجموعة (${groupTarget.title || groupTarget.groupId})`
    : sale
    ? `تسجيل دفعة - فاتورة بيع #${sale.invoiceNumber || sale.modelNumber}`
    : 'تسجيل دفعة';

  useEffect(() => {
    if (isOpen && (sale || groupTarget)) {
      setAmount(remainingDebt > 0 ? remainingDebt.toString() : '');
      setMethod('cash');
      setReferenceNumber('');
      setNote('');
      setAccountId('');
      treasuryService
        .getAccounts()
        .then((res) => {
          const cashOnly = res.status
            ? (res.data || []).filter((a: TreasuryAccount) => a.type === 'cash')
            : [];
          setAccounts(cashOnly);
          // الصندوق إلزامي: بنختار أول صندوق كاش تلقائيًا
          setAccountId(cashOnly.length > 0 ? cashOnly[0]._id : '');
        })
        .catch(() => setAccounts([]));
    }
  }, [isOpen, sale, groupTarget, remainingDebt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sale && !groupTarget) return;

    if (!accountId) {
      toast.error('لازم تختار الصندوق اللي الدفعة تدخله. لو مفيش صندوق كاش، اعمل صندوق الأول من شاشة الخزينة.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('المبلغ يجب أن يكون أكبر من صفر');
      return;
    }

    if (numAmount > remainingDebt + 0.001) {
      toast.error('المبلغ المدفوع أكبر من المتبقي');
      return;
    }

    setLoading(true);
    try {
      let response;
      if (groupTarget) {
        response = await saleService.addGroupPayment(groupTarget.groupId, {
          amount: numAmount,
          method,
          referenceNumber: referenceNumber.trim() || undefined,
          note: note.trim() || undefined,
          accountId: accountId || undefined,
        });
      } else if (sale) {
        response = await saleService.addPayment(sale._id, {
          amount: numAmount,
          method,
          referenceNumber: referenceNumber.trim() || undefined,
          note: note.trim() || undefined,
          accountId: accountId || undefined,
        });
      }

      if (response?.status) {
        toast.success('تم تسجيل الدفعة بنجاح');
        onSuccess();
        onClose();
      } else {
        toast.error(response?.message || 'فشل تسجيل الدفعة');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'حدث خطأ أثناء تسجيل الدفعة');
    } finally {
      setLoading(false);
    }
  };

  if (!sale && !groupTarget) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={titleText}
      maxWidth="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Invoice / Group Summary Card */}
        <div className="bg-gray-900/60 p-4 rounded-xl border border-gray-700/60 space-y-2 text-sm">
          <div className="flex justify-between items-center text-gray-300">
            <span>الإجمالي:</span>
            <span className="font-semibold text-white">{formatCurrency(totalVal)}</span>
          </div>
          <div className="flex justify-between items-center text-gray-300">
            <span>المبلغ المدفوع سابقًا:</span>
            <span className="font-semibold text-green-400">{formatCurrency(paidVal)}</span>
          </div>
          <div className="flex justify-between items-center pt-2 border-t border-gray-800 text-gray-200">
            <span className="font-bold">المتبقي للدفع:</span>
            <span className="font-bold text-amber-400">{formatCurrency(remainingDebt)}</span>
          </div>
        </div>

        {/* Amount Input */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
            <DollarSign size={16} className="text-blue-400" />
            مبلغ الدفعة <span className="text-red-400">*</span>
          </label>
          <input
            type="number"
            required
            min="0.01"
            max={remainingDebt}
            step="0.01"
            placeholder="أدخل المبلغ المدفوع الآن"
            className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        {/* Payment Method */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
            <CreditCard size={16} className="text-blue-400" />
            طريقة الدفع (اختياري)
          </label>
          <select
            className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
            value={method}
            onChange={(e) => setMethod(e.target.value as any)}
          >
            <option value="cash">نقدي (Cash)</option>
            <option value="bank_transfer">تحويل بنكي (Bank Transfer)</option>
            <option value="cheque">شيك (Cheque)</option>
            <option value="other">أخرى (Other)</option>
          </select>
        </div>

        {/* Reference Number */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
            <Hash size={16} className="text-blue-400" />
            الرقم المرجعي / رقم التحويل (اختياري)
          </label>
          <input
            type="text"
            maxLength={100}
            placeholder="مثال: TRX-123456"
            className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
          />
        </div>

        {/* Note */}
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
            <FileText size={16} className="text-blue-400" />
            ملاحظة (اختياري)
          </label>
          <textarea
            rows={2}
            maxLength={500}
            placeholder="ملاحظات حول هذه الدفعة..."
            className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        {/* الصندوق (إلزامي) */}
        {accounts.length > 0 ? (
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
              <Wallet size={16} className="text-blue-400" />
              الصندوق اللي الدفعة تدخله
              <span className="text-red-400">*</span>
            </label>
            <select
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {accounts.map((account) => (
                <option key={account._id} value={account._id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            مفيش صندوق كاش في الخزينة. لازم تعمل صندوق الأول من شاشة الخزينة قبل ما تسجل أي دفعة.
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-4 flex gap-3">
          <Button type="submit" variant="primary" className="flex-1" loading={loading}>
            حفظ الدفعة
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={onClose}
            disabled={loading}
          >
            إلغاء
          </Button>
        </div>
      </form>
    </Modal>
  );
}
