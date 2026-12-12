'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Package, 
  Loader2,
  Download,
  AlertTriangle,
  History,
  ArrowDownCircle,
  ArrowUpCircle,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Archive,
  ArchiveRestore
} from 'lucide-react';
import { itemService, reportService, subscriptionService } from '@/services/api';
import { Item } from '@/types';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { 
  Table, 
  TableHeader, 
  TableBody, 
  TableRow, 
  TableHead, 
  TableCell 
} from '@/components/ui/Table';
import { formatCurrency, formatDate, getErrorMessage } from '@/lib/utils';
import Link from 'next/link';
import Modal from '@/components/ui/Modal';


import Pagination from '@/components/ui/Pagination';

export default function DashboardPage() {
  const [items, setItems] = useState<Item[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [archivedView, setArchivedView] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ totalPages: 1, total: 0 });
  const [totalInventoryValue, setTotalInventoryValue] = useState(0);
  // لما السيرفر يرد 429: مانعرضش «لا توجد أصناف» ولا «الإجمالي ٠» كأن المخزن فاضي
  const [rateLimited, setRateLimited] = useState(false);
  const [lowStockItems, setLowStockItems] = useState<Item[]>([]);
  const [lowStockLoading, setLowStockLoading] = useState(true);
  const [lowStockPage, setLowStockPage] = useState(1);
  const [lowStockPagination, setLowStockPagination] = useState({ totalPages: 1, total: 0 });

  // Item movements modal state
  const [movementsModalOpen, setMovementsModalOpen] = useState(false);
  const [selectedItemForMovements, setSelectedItemForMovements] = useState<Item | null>(null);
  const [movements, setMovements] = useState<any[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);
  const [movementsPage, setMovementsPage] = useState(1);
  const [movementsPagination, setMovementsPagination] = useState({ totalPages: 1, total: 0 });

  // Form states
  const [formData, setFormData] = useState({
    modelNumber: '',
    customer: '',
    category: '',
    name: '',
    quantity: 0,
    minQuantity: 5,
    price: 0,
    costPrice: 0
  });

  const fetchItems = async () => {
    setLoading(true);
    try {
      const response = await itemService.getAll({ page, limit: 10, archived: archivedView || undefined });
      if (response.status) {
        setItems(response.data);
        setPagination(response.pagination);
        setTotalInventoryValue(response.totalInventoryValue || 0);
        setRateLimited(false);
      }
    } catch (error: any) {
      if (error?.response?.status === 429) {
        // بنسيب آخر بيانات معروضة زي ما هي وبنوضح إن فيه ضغط على السيستم
        setRateLimited(true);
      } else {
        toast.error('حدث خطأ أثناء جلب البيانات');
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchLowStockItems = async () => {
    setLowStockLoading(true);
    try {
      const response = await itemService.getAll({ page: lowStockPage, limit: 10, lowStock: true });
      if (response.status) {
        setLowStockItems(response.data);
        setLowStockPagination(response.pagination);
      }
    } catch (error) {
      console.error('Failed to fetch low stock items', error);
    } finally {
      setLowStockLoading(false);
    }
  };

  const fetchSummary = async () => {
    setSummaryLoading(true);
    try {
      const response = await reportService.getSummary();
      if (response.status) {
        setSummary(response.data);
      }
    } catch (error: any) {
      if (error.response?.status !== 402 && error.response?.status !== 403) {
        console.error('Failed to fetch summary', error);
        toast.error('فشل تحميل ملخص البيانات');
      }
    } finally {
      setSummaryLoading(false);
    }
  };

  const fetchSubscription = async () => {
    try {
      const response = await subscriptionService.getStatus();
      if (response.status) {
        setSubscription(response.data);
      }
    } catch (error: any) {
      const status = error.response?.status;
      // Suppress console error and local toast for statuses handled by axios interceptor (401, 402, 403)
      if (status !== 401 && status !== 402 && status !== 403) {
        console.error('Failed to fetch subscription', error);
        const errorMessage = error.response?.data?.message || 'فشل التحقق من حالة الاشتراك';
        toast.error(errorMessage);
      }
    }
  };

  useEffect(() => {
    fetchItems();
  }, [page, archivedView]);

  useEffect(() => {
    fetchLowStockItems();
  }, [lowStockPage]);

  useEffect(() => {
    fetchSummary();
    fetchSubscription();
  }, []);

  const handleSearch = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.length > 2) {
      try {
        const response = await itemService.search(query, archivedView);
        if (response.status) {
          setItems(response.data);
        }
      } catch (error) {
        console.error(error);
      }
    } else if (query.length === 0) {
      fetchItems();
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العنصر؟')) return;
    try {
      const response = await itemService.delete(id);
      if (response.status) {
        setItems(items.filter(item => item._id !== id));
        toast.success('تم الحذف بنجاح');
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'فشل الحذف');
    }
  };

  const handleArchive = async (item: Item) => {
    const ok = confirm(
      `أرشفة الصنف «${item.name}»؟\nهيختفي من قايمة المخزون ومن قوايم اختيار الأصناف في الفواتير والمبيعات والتسويات، ومش هينفع تختاره في أي عملية جديدة. حركاته وتقاريره القديمة هتفضل زي ما هي.`
    );
    if (!ok) return;
    try {
      const response = await itemService.archive(item._id);
      if (response.status) {
        toast.success('تم أرشفة الصنف');
        fetchItems();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'فشل الأرشفة'));
    }
  };

  const handleRestore = async (item: Item) => {
    try {
      const response = await itemService.restore(item._id);
      if (response.status) {
        toast.success('تم إرجاع الصنف');
        fetchItems();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'فشل الإرجاع'));
    }
  };

  const handleEdit = (item: Item) => {
    setEditingItem(item);
    setFormData({
      modelNumber: item.modelNumber,
      customer: item.customer,
      category: item.category || '',
      name: item.name,
      quantity: item.quantity,
      minQuantity: item.minQuantity ?? 5,
      price: item.price,
      costPrice: item.costPrice || 0
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      let response;
      if (editingItem) {
        // الكمية للقراءة فقط في التعديل: بتتغير من فاتورة شراء أو تسوية مخزون
        const editData: Partial<typeof formData> = { ...formData };
        delete editData.quantity;
        response = await itemService.update(editingItem._id, editData);
      } else {
        response = await itemService.create(formData);
      }

      if (response.status) {
        toast.success(editingItem ? 'تم التعديل بنجاح' : 'تمت الإضافة بنجاح');
        setIsModalOpen(false);
        setEditingItem(null);
        setFormData({ modelNumber: '', customer: '', category: '', name: '', quantity: 0, minQuantity: 5, price: 0, costPrice: 0 });
        fetchItems();
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'حدث خطأ أثناء الحفظ'));
    } finally {
      setFormLoading(false);
    }
  };

  const handleViewMovements = async (item: Item, page = 1) => {
    setSelectedItemForMovements(item);
    setMovementsModalOpen(true);
    setMovementsLoading(true);
    setMovementsPage(page);
    try {
      const response = await itemService.getMovements(item._id, { page, limit: 15 });
      if (response.status) {
        // Backend returns: { data: { item, movements, pagination } }
        const payload = response.data;
        const movementsArray = payload.movements ?? payload;
        const paginationData = payload.pagination ?? { totalPages: 1, total: movementsArray.length };
        setMovements(Array.isArray(movementsArray) ? movementsArray : []);
        setMovementsPagination(paginationData);
      }
    } catch (error) {
      toast.error('فشل تحميل حركات الصنف');
    } finally {
      setMovementsLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const blob = await itemService.exportExcel();
      
      // Check if blob is actually a JSON error message (this happens if responseType is blob but server returns error)
      if (blob instanceof Blob && blob.type === 'application/json') {
        const text = await blob.text();
        const error = JSON.parse(text);
        toast.error(error.message || 'حدث خطأ أثناء تصدير الملف');
        return;
      }

      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `inventory-${new Date().toISOString().slice(0, 10)}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('تم تصدير المخزون بنجاح');
    } catch (error: any) {
      console.error('Export error:', error);
      toast.error('حدث خطأ أثناء تصدير الملف');
    }
  };

  return (
    <div className="space-y-8 animate-in">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 mb-8">
        <div>
          <h1 className="text-4xl mr-10 font-black text-white tracking-tight flex items-center gap-3">
            المخزون 
            {subscription && (
              <Link 
                href="/subscription" 
                className={`text-xs px-3 py-1 rounded-full border flex items-center gap-1 transition-all hover:scale-105 ${
                  subscription.daysLeft < 5 
                    ? 'border-red-500/50 bg-red-500/10 text-red-400' 
                    : 'border-blue-500/50 bg-blue-500/10 text-blue-400'
                }`}
              >
                <CreditCard size={12} />
                {subscription.plan === 'free' ? 'تجريبي' : subscription.plan === 'basic' ? 'أساسي' : 'احترافي'}
                {' - '}
                {subscription.daysLeft} يوم متبقي
              </Link>
            )}
          </h1>
          <p className="text-gray-400 mt-1">عرض وإدارة كافة المنتجات في مخزنك</p>
        </div>
        
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            icon={<Download size={20} />}
            onClick={handleExport}
          >
            تصدير Excel
          </Button>
          <Button 
            variant="success" 
            icon={<Plus size={20} />}
            onClick={() => {
              setEditingItem(null);
              setFormData({ modelNumber: '', customer: '', category: '', name: '', quantity: 0, minQuantity: 5, price: 0, costPrice: 0 });
              setIsModalOpen(true);
            }}
          >
            إضافة قطعة جديدة
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* <DashboardCard 
          title="حالة الاشتراك" 
          value={subscription?.status === 'active' ? 'نشط' : 'منتهي'} 
          icon={<ShieldCheck className={subscription?.status === 'active' ? "text-green-500" : "text-red-500"} />}
          loading={!subscription}
          subtitle={`${subscription?.daysLeft || 0} يوم متبقي`}
          href="/subscription"
        /> */}
        {/* <DashboardCard 
          title="إجمالي المبيعات" 
          value={summary?.financials?.totalSales || 0} 
          icon={<TrendingUp className="text-green-500" />}
          loading={summaryLoading}
        /> */}
        {/* <DashboardCard 
          title="إجمالي المصروفات" 
          value={summary?.financials?.totalExpenses || 0} 
          icon={<TrendingDown className="text-orange-500" />}
          loading={summaryLoading}
        /> */}
        {/* <DashboardCard 
          title="صافي الربح" 
          value={summary?.financials?.netProfit || 0} 
          icon={<DollarSign className="text-emerald-500" />}
          loading={summaryLoading}
          isProfit
        /> */}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Package size={20} className="text-blue-500" />
              المخزون الحالي
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center bg-gray-800 border border-gray-700 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => { setArchivedView(false); setPage(1); setSearchQuery(''); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    !archivedView ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  الحالي
                </button>
                <button
                  type="button"
                  onClick={() => { setArchivedView(true); setPage(1); setSearchQuery(''); }}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                    archivedView ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  المؤرشف
                </button>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                  <Search size={16} />
                </div>
                <input
                  type="text"
                  placeholder="بحث سريع..."
                  className="bg-gray-800 border border-gray-700 rounded-lg py-1.5 pr-10 pl-3 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none w-48 lg:w-64"
                  value={searchQuery}
                  onChange={handleSearch}
                />
              </div>
              <span className="text-sm font-medium text-gray-400 mr-2 bg-gray-800/50 px-2 py-0.5 rounded-full border border-gray-700/50">
                {rateLimited && items.length === 0
                  ? '(إجمالي القيمة: غير متاح دلوقتي)'
                  : `(إجمالي القيمة: ${formatCurrency(totalInventoryValue)})`}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-blue-500" size={32} />
            </div>
          ) : (
            <Table data={items}>
              <TableHeader>
                <TableRow>
                  <TableHead>الموديل</TableHead>
                  <TableHead>القطعة</TableHead>
                  <TableHead>الكمية</TableHead>
                  <TableHead>الحد الأدنى</TableHead>
                  <TableHead>السعر</TableHead>
                  <TableHead>الإجمالي</TableHead>
                  <TableHead className="text-center">إجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const minQty = item.minQuantity ?? 5;
                  return (
                    <TableRow key={item._id}>
                      <TableCell className="font-medium text-blue-400">{item.modelNumber}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{item.name}</span>
                          {item.archived && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full border border-amber-500/50 bg-amber-500/10 text-amber-400">
                              مؤرشف
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={item.quantity < minQty ? "text-red-400 font-bold" : ""}>
                          {item.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="text-gray-300">{minQty}</TableCell>
                      <TableCell>{formatCurrency(item.price)}</TableCell>
                      <TableCell>{formatCurrency(item.quantity * item.price)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleViewMovements(item)} className="h-8 w-8 text-purple-400" title="حركة الصنف">
                            <History size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(item)} className="h-8 w-8 text-blue-400" title="تعديل">
                            <Edit2 size={14} />
                          </Button>
                          {item.archived ? (
                            <Button variant="ghost" size="icon" onClick={() => handleRestore(item)} className="h-8 w-8 text-green-400" title="إرجاع">
                              <ArchiveRestore size={14} />
                            </Button>
                          ) : (
                            <Button variant="ghost" size="icon" onClick={() => handleArchive(item)} className="h-8 w-8 text-amber-400" title="أرشفة">
                              <Archive size={14} />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(item._id)} className="h-8 w-8 text-red-400" title="حذف">
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-gray-500 text-sm italic py-8">
                      {rateLimited
                        ? 'فيه طلبات كتير على السيستم في الوقت الحالي. استنى شوية وجرّب تحديث الصفحة.'
                        : (archivedView ? 'لا توجد أصناف مؤرشفة' : 'لا توجد أصناف')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}

          {/* Pagination Controls */}
                    <Pagination page={page} totalPages={pagination.totalPages} onChange={setPage} />
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <AlertTriangle size={20} className="text-orange-500" />
            نواقص المخزن
          </h2>
          <div className="glass rounded-2xl overflow-hidden border border-gray-700">
            {lowStockLoading ? (
              <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>
            ) : lowStockItems.length > 0 ? (
              <>
                <div className="divide-y divide-gray-700">
                  {lowStockItems.map((item: any) => (
                    <div key={item._id} className="p-4 flex items-center justify-between hover:bg-gray-800/50 transition">
                      <div>
                        <p className="text-sm font-bold text-white">{item.name}</p>
                        <p className="text-xs text-gray-500">موديل: {item.modelNumber}</p>
                        <p className="text-xs text-gray-500">
                          الحد الأدنى: {item.minQuantity ?? 5} | الناقص: {Math.max(0, Number(item.minQuantity ?? 5) - Number(item.quantity || 0))}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-red-400">{item.quantity} قطعة</p>
                        <p className="text-xs text-gray-500">متبقي</p>
                      </div>
                    </div>
                  ))}
                </div>
                
                {/* Low Stock Pagination Controls */}
                {lowStockPagination.totalPages > 1 && (
                  <div className="p-4 border-t border-gray-700 flex items-center justify-between bg-gray-900/50">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLowStockPage(prev => Math.max(1, prev - 1))}
                      disabled={lowStockPage === 1}
                      className="text-gray-400 hover:text-white h-8 text-xs px-2"
                    >
                      <ChevronRight size={14} className="ml-1" />
                      السابق
                    </Button>
                    
                    <span className="text-xs text-gray-400 font-medium">
                      صفحة {lowStockPage} من {lowStockPagination.totalPages}
                    </span>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setLowStockPage(prev => Math.min(lowStockPagination.totalPages, prev + 1))}
                      disabled={lowStockPage === lowStockPagination.totalPages}
                      className="text-gray-400 hover:text-white h-8 text-xs px-2"
                    >
                      التالي
                      <ChevronLeft size={14} className="mr-1" />
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="p-8 text-center text-gray-500 text-sm italic">لا توجد نواقص حالياً</div>
            )}
          </div>

          {/* <h2 className="text-xl font-bold text-white flex items-center gap-2 mt-8">
            <History size={20} className="text-purple-500" />
            آخر المبيعات
          </h2> */}
          {/* <div className="glass rounded-2xl overflow-hidden border border-gray-700">
            {summaryLoading ? (
              <div className="p-10 flex justify-center"><Loader2 className="animate-spin" /></div>
            ) : summary?.recentSales?.length > 0 ? (
              <div className="divide-y divide-gray-700">
                {summary.recentSales.map((sale: any) => (
                  <div key={sale._id} className="p-4 flex items-center justify-between hover:bg-gray-800/50 transition">
                    <div>
                      <p className="text-sm font-bold text-white">{sale.name}</p>
                      <p className="text-xs text-gray-500">{formatDate(sale.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-green-400">{formatCurrency(sale.total)}</p>
                      <p className="text-xs text-gray-500">{sale.quantity} قطعة</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center text-gray-500 text-sm italic">لا توجد مبيعات مؤخراً</div>
            )}
            <Link href="/sales" className="block p-3 text-center text-xs text-blue-400 hover:bg-blue-900/10 transition border-t border-gray-700 font-bold">
              عرض كل المبيعات
            </Link>
          </div> */}
        </div>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingItem ? 'تعديل منتج' : 'إضافة منتج جديد'}
        maxWidth="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">رقم الموديل</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.modelNumber}
                onChange={(e) => setFormData({ ...formData, modelNumber: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">اسم المورد</label>
              <input
                type="text"
                required
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.customer}
                onChange={(e) => setFormData({ ...formData, customer: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">الفئة (اختياري)</label>
              <input
                type="text"
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">الحد الأدنى للنقص</label>
              <input
                type="number"
                required
                min="0"
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.minQuantity}
                onChange={(e) => setFormData({ ...formData, minQuantity: parseInt(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-300">اسم القطعة</label>
            <input
              type="text"
              required
              className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">
                {editingItem ? 'الكمية' : 'الكمية (اختياري)'}
              </label>
              <input
                type="number"
                min="0"
                readOnly={!!editingItem}
                placeholder={editingItem ? undefined : '0'}
                className={`w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none${editingItem ? ' opacity-60 cursor-not-allowed' : ''}`}
                value={formData.quantity || ''}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
              />
              {editingItem ? (
                <p className="text-xs text-gray-500">الكمية بتتغير من فاتورة شراء أو تسوية المخزون.</p>
              ) : (
                <p className="text-xs text-gray-500">لو كتبت كمية بتتسجل تلقائي كرصيد افتتاحي في حركة الصنف.</p>
              )}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">سعر الوحدة</label>
              <input
                type="number"
                required
                min="0"
                step="0.01"
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">سعر التكلفة</label>
              <input
                type="number"
                min="0"
                step="0.01"
                className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none"
                value={formData.costPrice || ''}
                onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) || 0 })}
              />
            </div>
            {/*  */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">الإجمالي</label>
              <p className="w-full px-4 py-2.5 bg-gray-800 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none">
                {formatCurrency(formData.quantity * formData.price)}
              </p>
            </div>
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

      {/* Item Movements Modal */}
      <Modal
        isOpen={movementsModalOpen}
        onClose={() => { setMovementsModalOpen(false); setMovements([]); setSelectedItemForMovements(null); }}
        title={selectedItemForMovements ? `حركة الصنف: ${selectedItemForMovements.name}` : 'حركة الصنف'}
        maxWidth="2xl"
      >
        <div className="space-y-4">
          {selectedItemForMovements && (
            <div className="flex gap-4 p-3 bg-gray-800/60 rounded-xl border border-gray-700 text-sm">
              <span className="text-gray-400">موديل: <span className="text-blue-400 font-bold">{selectedItemForMovements.modelNumber}</span></span>
              <span className="text-gray-400">الكمية الحالية: <span className="text-white font-bold">{selectedItemForMovements.quantity}</span></span>
              <span className="text-gray-400">سعر البيع: <span className="text-green-400 font-bold">{formatCurrency(selectedItemForMovements.price)}</span></span>
            </div>
          )}

          {movementsLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-purple-400" size={36} />
            </div>
          ) : movements.length === 0 ? (
            <div className="py-12 text-center text-gray-500">
              <History size={40} className="mx-auto mb-3 opacity-30" />
              <p>لا توجد حركات مسجلة لهذا الصنف</p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-gray-800 max-h-[55vh] overflow-y-auto rounded-xl border border-gray-700">
                {movements.map((mv: any, i: number) => (
                  <div key={mv._id || i} className="flex items-center gap-4 p-4 hover:bg-gray-800/40 transition">
                    <div className={`flex-shrink-0 p-2 rounded-full ${
                      mv.direction === 'IN'
                        ? 'bg-green-500/15 text-green-400'
                        : 'bg-red-500/15 text-red-400'
                    }`}>
                      {mv.direction === 'IN'
                        ? <ArrowDownCircle size={20} />
                        : <ArrowUpCircle size={20} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          mv.direction === 'IN'
                            ? 'bg-green-500/20 text-green-400'
                            : 'bg-red-500/20 text-red-400'
                        }`}>
                          {mv.direction === 'IN' ? '▼ وارد' : '▲ صادر'}
                        </span>
                        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded-full">
                          {mv.reason === 'SALE' ? 'بيع'
                            : mv.reason === 'PURCHASE' ? 'شراء'
                            : mv.reason === 'ADJUSTMENT' ? 'تسوية'
                            : mv.reason === 'RETURN' ? 'مرتجع'
                            : mv.reason || '-'}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{formatDate(mv.date || mv.createdAt)}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={`text-lg font-bold ${
                        mv.direction === 'IN' ? 'text-green-400' : 'text-red-400'
                      }`}>
                        {mv.direction === 'IN' ? '+' : '-'}{mv.qty}
                      </p>
                      {mv.unitCost > 0 && (
                        <p className="text-xs text-gray-500">بسعر {formatCurrency(mv.unitCost)} / وحدة</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Movements Pagination */}
              {movementsPagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <Button variant="outline" size="sm"
                    onClick={() => handleViewMovements(selectedItemForMovements!, movementsPage - 1)}
                    disabled={movementsPage === 1}>
                    <ChevronRight size={16} className="ml-1" /> السابق
                  </Button>
                  <span className="text-sm text-gray-400">
                    صفحة {movementsPage} من {movementsPagination.totalPages} ({movementsPagination.total} حركة)
                  </span>
                  <Button variant="outline" size="sm"
                    onClick={() => handleViewMovements(selectedItemForMovements!, movementsPage + 1)}
                    disabled={movementsPage === movementsPagination.totalPages}>
                    التالي <ChevronLeft size={16} className="mr-1" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

    </div>
  );
}

function DashboardCard({ 
  title, 
  value, 
  icon, 
  loading, 
  isProfit, 
  subtitle, 
  href 
}: { 
  title: string; 
  value: any; 
  icon: React.ReactNode; 
  loading?: boolean; 
  isProfit?: boolean;
  subtitle?: string;
  href?: string;
}) {
  const content = (
    <div className={`glass-card p-6 rounded-2xl border border-gray-700/50 hover:border-gray-600 transition-all ${href ? 'cursor-pointer hover:bg-gray-800/50' : ''}`}>
      <div className="flex justify-between items-start mb-4">
        <p className="text-gray-400 text-sm font-medium">{title}</p>
        <div className="p-2 bg-gray-800 rounded-lg border border-gray-700">
          {icon}
        </div>
      </div>
      {loading ? (
        <div className="h-8 w-24 bg-gray-800 animate-pulse rounded"></div>
      ) : (
        <>
          <p className={`text-2xl font-bold ${isProfit ? (value >= 0 ? 'text-emerald-400' : 'text-red-400') : 'text-white'}`}>
            {typeof value === 'number' ? formatCurrency(value) : value}
          </p>
          {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
        </>
      )}
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
