'use client';

import React, { useEffect, useState } from 'react';
import {
  ShoppingBag,
  Plus,
  Trash2,
  Loader2,
  Calendar,
  Tag,
  User,
  Hash,
  ChevronLeft,
  ChevronRight,
  Printer
} from 'lucide-react';
import { purchaseService } from '@/services/api';
import { Purchase } from '@/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';

// إظهار سبب الخطأ الحقيقي القادم من السيرفر بدل رسالة عامة
const errorMessage = (error: unknown, fallback: string) => {
  const err = error as any;
  const serverMessage = err?.response?.data?.message || err?.message;
  return serverMessage ? `${fallback}: ${serverMessage}` : fallback;
};
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell
} from '@/components/ui/Table';
import { formatCurrency, formatDate } from '@/lib/utils';
import Modal from '@/components/ui/Modal';


export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formLoading, setFormLoading] = useState(false);
  const [totalPurchasesValue, setTotalPurchasesValue] = useState(0);

  const [formData, setFormData] = useState({
    reason: '',
    amount: 0
  });

  const fetchPurchases = async () => {
    setLoading(true);
    try {
      const response = await purchaseService.getAll({ page, limit: 10 });
      if (response.status) {
        setPurchases(response.data);
        setPagination(response.pagination);
        setTotalPurchasesValue(response.totalPurchasesValue || 0);
      }
    } catch (error) {
      toast.error(errorMessage(error, 'حدث خطأ أثناء جلب تسويات المشتريات'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPurchases();
  }, [page]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      // التسوية اليدوية بتروح على /api/purchases/adjust مش على إنشاء شراء
      const response = await purchaseService.adjust({
        reason: formData.reason,
        amount: formData.amount
      });

      if (response.status) {
        toast.success('تمت إضافة تسوية المشتريات بنجاح');
        setIsModalOpen(false);
        setFormData({ reason: '', amount: 0 });
        fetchPurchases();
      }
    } catch (error) {
      toast.error(errorMessage(error, 'حدث خطأ أثناء الحفظ'));
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا القيد؟ سيتم الاحتفاظ بنسخة احتياطية.')) return;
    try {
      const response = await purchaseService.delete(id);
      if (response.status) {
        setPurchases(purchases.filter(p => p._id !== id));
        toast.success('تم الحذف بنجاح');
      }
    } catch (error) {
      toast.error(errorMessage(error, 'فشل الحذف'));
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <ShoppingBag className="text-blue-500" />
            إدارة تسويات المشتريات
            <span className="text-sm font-medium text-gray-400 mr-2 bg-gray-800/50 px-2 py-0.5 rounded-full border border-gray-700/50">
              (إجمالي التسويات: {formatCurrency(totalPurchasesValue)})
            </span>
          </h1>
          <p className="text-gray-400 mt-1">تتبع كافة تسويات المشتريات والتعديلات المالية للمخزون</p>
        </div>

        <div className="flex gap-2">
          <Button 
            variant="outline" 
            icon={<Printer size={20} />}
            onClick={() => window.print()}
          >
            طباعة الصفحة
          </Button>
          <Button
            variant="primary"
            icon={<Plus size={20} />}
            onClick={() => setIsModalOpen(true)}
          >
            إضافة تسوية جديدة
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <Loader2 className="animate-spin text-blue-500" size={40} />
          <p className="text-gray-400">جاري تحميل تسويات المشتريات...</p>
        </div>
      ) : (
        <div className="w-full">
          <Table data={purchases}>
            <TableHeader>
              <TableRow>
                <TableHead>التاريخ</TableHead>
                <TableHead>الوصف</TableHead>
                <TableHead>المورد</TableHead>
                <TableHead>الكمية</TableHead>
                <TableHead>السعر</TableHead>
                <TableHead>الإجمالي</TableHead>
                <TableHead className="text-center">إجراءات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchases.length > 0 ? (
                purchases.map((p) => {
                  // سجلات التسوية اليدوية ملهاش كمية ولا سعر ولا مورد
                  const isAdjustment = p.type === 'adjustment' || !p.itemId;
                  const quantity = !isAdjustment && p.itemId?.price
                    ? (Number(p.amount) / p.itemId.price).toFixed(0)
                    : '-';
                  const price = !isAdjustment && p.itemId?.price ? formatCurrency(p.itemId.price) : '-';
                  const supplier = isAdjustment ? '-' : (p.itemId?.customer || p.supplier || '-');

                  return (
                    <TableRow key={p._id}>
                      <TableCell>{formatDate(p.date || p.createdAt)}</TableCell>
                      <TableCell className="font-medium text-white">{p.description || p.reason || '-'}</TableCell>
                      <TableCell>{supplier}</TableCell>
                      <TableCell>{quantity}</TableCell>
                      <TableCell>{price}</TableCell>
                      <TableCell className="font-bold text-green-400">
                        {formatCurrency(p.amount)}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDelete(p._id)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-gray-500">
                    لا توجد تسويات مسجلة
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Pagination Controls */}
      {!loading && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 mt-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(prev => Math.max(1, prev - 1))}
            disabled={page === 1}
            className="text-gray-400 hover:text-white"
          >
            <ChevronRight size={18} className="ml-1" />
            السابق
          </Button>

          <div className="flex items-center gap-2">
            {[...Array(pagination.totalPages)].map((_, i) => (
              <button
                key={i + 1}
                onClick={() => setPage(i + 1)}
                className={`w-8 h-8 rounded-lg text-sm font-medium transition-colors ${page === i + 1
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                  }`}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage(prev => Math.min(pagination.totalPages, prev + 1))}
            disabled={page === pagination.totalPages}
            className="text-gray-400 hover:text-white"
          >
            التالي
            <ChevronLeft size={18} className="mr-1" />
          </Button>
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="إضافة تسوية مشتريات"
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">المبلغ</label>
            <input
              type="number"
              required
              step="0.01"
              placeholder="أدخل المبلغ (+/-)"
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.amount || ''}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">تسويات المشتريات / السبب</label>
            <input
              type="text"
              required
              placeholder="مثال: شراء بضاعة إضافية، تعديل يدوي..."
              className="w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            />
          </div>

          <div className="pt-4 flex gap-3">
            <Button type="submit" variant="primary" className="flex-1" loading={formLoading}>
              حفظ
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setIsModalOpen(false)}
            >
              إلغاء
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
