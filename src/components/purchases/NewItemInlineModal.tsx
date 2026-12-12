'use client';

import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { itemService } from '@/services/api';
import { getErrorMessage } from '@/lib/utils';
import { Item } from '@/types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  defaultSupplierName?: string;
  onCreated: (item: Item) => void;
}

const inputCls =
  'w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none';

const empty = { modelNumber: '', name: '', customer: '', category: '', minQuantity: 5, price: 0, costPrice: 0 };

// إنشاء صنف جديد من جوه فاتورة الشراء. الكمية الابتدائية 0 والمخزون بيتزود من الفاتورة نفسها.
export default function NewItemInlineModal({ isOpen, onClose, defaultSupplierName, onCreated }: Props) {
  const [form, setForm] = useState(empty);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) setForm({ ...empty, customer: defaultSupplierName || '' });
  }, [isOpen, defaultSupplierName]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setLoading(true);
    try {
      const res = await itemService.create({
        modelNumber: form.modelNumber,
        name: form.name,
        customer: form.customer,
        category: form.category,
        minQuantity: form.minQuantity,
        price: form.price,
        costPrice: form.costPrice,
        quantity: 0,
      });
      if (res.status) {
        toast.success('تمت إضافة الصنف وإضافته للفاتورة');
        onCreated(res.data as Item);
        onClose();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء إضافة الصنف'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="صنف جديد">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">رقم الموديل</label>
            <input type="text" required className={inputCls} value={form.modelNumber}
              onChange={(e) => setForm({ ...form, modelNumber: e.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">اسم المورد</label>
            <input type="text" required className={inputCls} value={form.customer}
              onChange={(e) => setForm({ ...form, customer: e.target.value })} />
          </div>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium text-gray-300">اسم القطعة</label>
          <input type="text" required className={inputCls} value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">سعر البيع</label>
            <input type="number" required min="0" step="0.01" className={inputCls} value={form.price || ''}
              onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">سعر التكلفة</label>
            <input type="number" min="0" step="0.01" className={inputCls} value={form.costPrice || ''}
              onChange={(e) => setForm({ ...form, costPrice: parseFloat(e.target.value) || 0 })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">الفئة (اختياري)</label>
            <input type="text" className={inputCls} value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">الحد الأدنى للنقص</label>
            <input type="number" required min="0" className={inputCls} value={form.minQuantity}
              onChange={(e) => setForm({ ...form, minQuantity: parseInt(e.target.value) || 0 })} />
          </div>
        </div>
        <p className="text-xs text-gray-500">الكمية بتتزود من الفاتورة نفسها بعد الحفظ.</p>
        <div className="pt-2 flex gap-3">
          <Button type="submit" variant="primary" className="flex-1" disabled={loading}>
            {loading ? 'جاري الحفظ...' : 'إضافة الصنف للفاتورة'}
          </Button>
          <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
            إلغاء
          </Button>
        </div>
      </form>
    </Modal>
  );
}
