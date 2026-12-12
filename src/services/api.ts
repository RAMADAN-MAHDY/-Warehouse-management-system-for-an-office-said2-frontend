import axiosInstance from '@/lib/axios';
import { Item, SaleInvoice, Expense, Purchase, Supplier, PurchaseInvoice, InventoryAdjustment, Return, Representative, ApiResponse, RepresentativeListResponse, Client, ClientListResponse, ReportSummaryData, DailyDataPoint } from '@/types';

export const authService = {
  login: async (credentials: Record<string, string>) => {
    const response = await axiosInstance.post('/api/auth/login', credentials);
    return response.data;
  },
  register: async (userData: Record<string, string>) => {
    const response = await axiosInstance.post('/api/auth/register', userData);
    return response.data;
  },
  forgotPassword: async (email: string) => {
    const response = await axiosInstance.post('/api/auth/forgot-password', { email });
    return response.data;
  },
  validateResetToken: async (token: string) => {
    const response = await axiosInstance.get('/api/auth/reset-password/validate', { params: { token } });
    return response.data;
  },
  resetPassword: async (token: string, password: string) => {
    const response = await axiosInstance.post('/api/auth/reset-password', { token, password });
    return response.data;
  },
  getProfile: async () => {
    const response = await axiosInstance.get('/api/auth/me');
    return response.data;
  },
  logout: async () => {
    const response = await axiosInstance.post('/api/auth/logout');
    return response.data;
  }
};

export const itemService = {
  getAll: async (params?: { page?: number; limit?: number; lowStock?: boolean; search?: string; archived?: boolean }) => {
    const response = await axiosInstance.get('/api/items', { params });
    return response.data;
  },
  search: async (query: string, archived?: boolean) => {
    const response = await axiosInstance.get('/api/items/search', { params: { search: query, archived: archived || undefined } });
    return response.data;
  },
  create: async (item: Partial<Item>) => {
    const response = await axiosInstance.post('/api/items', item);
    return response.data;
  },
  update: async (id: string, item: Partial<Item>) => {
    const response = await axiosInstance.put(`/api/items/${id}`, item);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/items/${id}`);
    return response.data;
  },
  // الأرشفة: بتشيل الصنف من القوايم والعمليات الجديدة، وحركاته وتقاريره القديمة بتفضل زي ما هي
  archive: async (id: string) => {
    const response = await axiosInstance.put(`/api/items/${id}/archive`, {});
    return response.data;
  },
  restore: async (id: string) => {
    const response = await axiosInstance.put(`/api/items/${id}/restore`, {});
    return response.data;
  },
  exportExcel: async () => {
    const response = await axiosInstance.get('/api/items/export', {
      responseType: 'blob'
    });
    return response.data;
  },
  getMovements: async (id: string, params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get(`/api/items/${id}/movements`, { params });
    return response.data;
  }
};

export const saleService = {
  getAll: async (params?: { from?: string; to?: string; day?: string; month?: string; year?: string; page?: number; limit?: number; search?: string }) => {
    const response = await axiosInstance.get('/api/sales', { params });
    return response.data;
  },
  getByRepresentative: async (representativeId: string, params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get(`/api/sales/representative/${representativeId}`, { params });
    return response.data;
  },
  create: async (sale: Partial<SaleInvoice>) => {
    const response = await axiosInstance.post('/api/sales', sale);
    return response.data;
  },
  update: async (id: string, sale: Partial<SaleInvoice> & { reason?: string }) => {
    const response = await axiosInstance.put(`/api/sales/${id}`, sale);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/sales/${id}`);
    return response.data;
  },
  bulkDelete: async (ids: string[]) => {
    const response = await axiosInstance.post('/api/sales/bulk-delete', { ids });
    return response.data;
  },
  getAuditLogs: async (id: string) => {
    const response = await axiosInstance.get(`/api/sales/${id}/audit-logs`);
    return response.data;
  },
  exportExcel: async (params?: { from?: string; to?: string }) => {
    const response = await axiosInstance.get('/api/sales/export', { 
      params,
      responseType: 'blob'
    });
    return response.data;
  },
  addPayment: async (id: string, data: { amount: number; method?: string; referenceNumber?: string; note?: string; accountId?: string }) => {
    const response = await axiosInstance.post(`/api/sales/${id}/payment`, data);
    return response.data;
  },
  createGroup: async (data: { items: Array<{ modelNumber: string; name: string; quantity: number; price: number }>; sellerName?: string; clientName?: string; clientId?: string; representativeId?: string; paidAmount?: number; accountId?: string }) => {
    const response = await axiosInstance.post('/api/sales/group', data);
    return response.data;
  },
  addGroupPayment: async (groupId: string, data: { amount: number; method?: string; referenceNumber?: string; note?: string; accountId?: string }) => {
    const response = await axiosInstance.post(`/api/sales/group/${groupId}/payment`, data);
    return response.data;
  },
  getGroup: async (groupId: string) => {
    const response = await axiosInstance.get(`/api/sales/group/${groupId}`);
    return response.data;
  }
};

export const returnService = {
  getAll: async (params?: any) => {
    const response = await axiosInstance.get('/api/returns', { params });
    return response.data;
  },
  create: async (data: { saleInvoiceId: string; quantity: number; reason?: string }) => {
    const response = await axiosInstance.post('/api/returns', data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/returns/${id}`);
    return response.data;
  }
};

export const purchaseService = {
  getAll: async (params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get('/api/purchases', { params });
    return response.data;
  },
  create: async (purchase: Partial<Purchase>) => {
    const response = await axiosInstance.post('/api/purchases', purchase);
    return response.data;
  },
  update: async (id: string, purchase: Partial<Purchase>) => {
    const response = await axiosInstance.put(`/api/purchases/${id}`, purchase);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/purchases/${id}`);
    return response.data;
  },
  adjust: async (adjustment: { amount: number; reason: string }) => {
    const response = await axiosInstance.post('/api/purchases/adjust', adjustment);
    return response.data;
  }
};

// Service for expense-related operations
export const expenseService = {
  getAll: async (params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get('/api/expenses', { params });
    return response.data;
  },
  create: async (expense: Partial<Expense>) => {
    const response = await axiosInstance.post('/api/expenses', expense);
    return response.data;
  },
  update: async (id: string, expense: Partial<Expense>) => {
    const response = await axiosInstance.put(`/api/expenses/${id}`, expense);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/expenses/${id}`);
    return response.data;
  }
};

// Service for supplier-related operations
export const supplierService = {
  getAll: async (params?: { page?: number; limit?: number; search?: string }) => {
    const response = await axiosInstance.get('/api/suppliers', { params });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await axiosInstance.get(`/api/suppliers/${id}`);
    return response.data;
  },
  create: async (supplier: Partial<Supplier>) => {
    const response = await axiosInstance.post('/api/suppliers', supplier);
    return response.data;
  },
  update: async (id: string, supplier: Partial<Supplier>) => {
    const response = await axiosInstance.put(`/api/suppliers/${id}`, supplier);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/suppliers/${id}`);
    return response.data;
  },
  getPayments: async (id: string) => {
    const response = await axiosInstance.get(`/api/suppliers/${id}/payments`);
    return response.data;
  }
};

// Service for purchase invoice-related operations
export const purchaseInvoiceService = {
  getAll: async (params?: { page?: number; limit?: number; search?: string }) => {
    const response = await axiosInstance.get('/api/purchase-invoices', { params });
    return response.data;
  },
  getBySupplier: async (supplierId: string, params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get(`/api/purchase-invoices/supplier/${supplierId}`, { params });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await axiosInstance.get(`/api/purchase-invoices/${id}`);
    return response.data;
  },
  create: async (invoice: Partial<PurchaseInvoice> & { accountId?: string }) => {
    const response = await axiosInstance.post('/api/purchase-invoices', invoice);
    return response.data;
  },
  update: async (id: string, invoice: Partial<PurchaseInvoice>) => {
    const response = await axiosInstance.put(`/api/purchase-invoices/${id}`, invoice);
    return response.data;
  },
  cancel: async (id: string) => {
    const response = await axiosInstance.post(`/api/purchase-invoices/${id}/cancel`);
    return response.data;
  },
  exportExcel: async (params?: { from?: string; to?: string }) => {
    const response = await axiosInstance.get('/api/purchase-invoices/export', {
      params,
      responseType: 'blob'
    });
    return response.data;
  },
  getPayments: async (invoiceId: string) => {
    const response = await axiosInstance.get(`/api/purchase-invoices/${invoiceId}/payments`);
    return response.data;
  },
  addPayment: async (invoiceId: string, data: { amount: number; method?: string; referenceNumber?: string; note?: string; date?: string; accountId?: string }) => {
    const response = await axiosInstance.post(`/api/purchase-invoices/${invoiceId}/payments`, data);
    return response.data;
  },
  voidPayment: async (invoiceId: string, paymentId: string) => {
    const response = await axiosInstance.post(`/api/purchase-invoices/${invoiceId}/payments/${paymentId}/void`);
    return response.data;
  }
};

// Service for inventory adjustment-related operations
export const inventoryAdjustmentService = {
  getAll: async (params?: { page?: number; limit?: number; itemId?: string }) => {
    const response = await axiosInstance.get('/api/inventory-adjustments', { params });
    return response.data;
  },
  create: async (adjustment: Partial<InventoryAdjustment>) => {
    const response = await axiosInstance.post('/api/inventory-adjustments', adjustment);
    return response.data;
  }
};

// إدارة أعضاء الفريق — الباك إند بيرفض أي حد مش admin بـ403
export const teamService = {
  list: async () => {
    const response = await axiosInstance.get('/api/team');
    return response.data;
  },
  add: async (member: { username: string; email: string; password: string; role: string }) => {
    const response = await axiosInstance.post('/api/team', member);
    return response.data;
  },
  updateRole: async (id: string, role: string) => {
    const response = await axiosInstance.put(`/api/team/${id}/role`, { role });
    return response.data;
  },
  remove: async (id: string) => {
    const response = await axiosInstance.delete(`/api/team/${id}`);
    return response.data;
  },
};

export const subscriptionService = {
  getStatus: async () => {
    const response = await axiosInstance.get('/api/subscription/status');
    return response.data;
  },
  getPlans: async () => {
    const response = await axiosInstance.get('/api/subscription/plans');
    return response.data;
  },
  submitPayment: async (paymentData: { amount: number; referenceNumber: string; planRequested: string }) => {
    const response = await axiosInstance.post('/api/subscription/pay', paymentData);
    return response.data;
  }
};

export const superAdminService = {
  getStats: async () => {
    const response = await axiosInstance.get('/api/superadmin/stats');
    return response.data;
  },
  getUsers: async () => {
    const response = await axiosInstance.get('/api/superadmin/users');
    return response.data;
  },
  getUserUsage: async (userId: string) => {
    const response = await axiosInstance.get(`/api/superadmin/users/${userId}/usage`);
    return response.data;
  },
  updateUser: async (userId: string, data: { isBanned?: boolean; role?: string; reason?: string }) => {
    const response = await axiosInstance.put(`/api/superadmin/users/${userId}`, data);
    return response.data;
  },
  updateUserSubscription: async (userId: string, data: { planType?: string; status?: string; endDate?: string; reason: string }) => {
    const response = await axiosInstance.put(`/api/superadmin/users/${userId}/subscription`, data);
    return response.data;
  },
  deleteUser: async (userId: string, data: { reason: string }) => {
    const response = await axiosInstance.delete(`/api/superadmin/users/${userId}`, { data });
    return response.data;
  },
  getPlans: async () => {
    const response = await axiosInstance.get('/api/superadmin/plans');
    return response.data;
  },
  createPlan: async (data: Record<string, unknown>) => {
    const response = await axiosInstance.post('/api/superadmin/plans', data);
    return response.data;
  },
  updatePlan: async (id: string, data: Record<string, unknown>) => {
    const response = await axiosInstance.put(`/api/superadmin/plans/${id}`, data);
    return response.data;
  },
  deletePlan: async (id: string) => {
    const response = await axiosInstance.delete(`/api/superadmin/plans/${id}`);
    return response.data;
  },
  getTransactions: async () => {
    const response = await axiosInstance.get('/api/superadmin/transactions');
    return response.data;
  },
  approveTransaction: async (id: string, data?: { notes?: string }) => {
    const response = await axiosInstance.post(`/api/superadmin/transactions/${id}/approve`, data);
    return response.data;
  },
  rejectTransaction: async (id: string, data: { reason: string }) => {
    const response = await axiosInstance.post(`/api/superadmin/transactions/${id}/reject`, data);
    return response.data;
  },
  getAuditLogs: async () => {
    const response = await axiosInstance.get('/api/superadmin/audit-logs');
    return response.data;
  },
  deleteAuditLogs: async (logIds: string[]) => {
    const response = await axiosInstance.post('/api/superadmin/audit-logs/bulk-delete', { logIds });
    return response.data;
  },
  exportUsers: async () => {
    const response = await axiosInstance.get('/api/superadmin/users/export', {
      responseType: 'blob'
    });
    return response.data;
  },
  exportTransactions: async () => {
    const response = await axiosInstance.get('/api/superadmin/transactions/export', {
      responseType: 'blob'
    });
    return response.data;
  }
};

// export const reportService = {for Excel file-related operations
export const excelService  = {
  getAll: async () => {
    const response = await axiosInstance.get('/api/excel-files');
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete(`/api/excel-files/${id}`);
    return response.data;
  },
  download: async (id: string) => {
    const response = await axiosInstance.get(`/api/excel-files/${id}/download`, {
      responseType: 'blob'
    });
    return response.data;
  }
};

// Service for profit-related operations
export const profitService = {
  getSummary: async () => {
    const response = await axiosInstance.get('/api/profit');
    return response.data;
  }
};

// Service for report-related operations
export const reportService = {
  getSummary: async () => {
    const response = await axiosInstance.get<ApiResponse<ReportSummaryData>>('/api/reports/summary');
    return response.data;
  },
  getProfit: async (params?: { from?: string; to?: string }) => {
    const response = await axiosInstance.get('/api/reports/profit', { params });
    return response.data;
  },
  getDaily: async (days: number = 7) => {
    const response = await axiosInstance.get<ApiResponse<DailyDataPoint[]>>('/api/reports/daily', { params: { days } });
    return response.data;
  }
};

export const representativeService = {
  getAll: async (params?: { page?: number; limit?: number; search?: string; includeInactive?: boolean }) => {
    const response = await axiosInstance.get<RepresentativeListResponse>('/api/representatives', {
      params: { ...params, includeInactive: params?.includeInactive ? 'true' : 'false' }
    });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await axiosInstance.get<ApiResponse<Representative>>(`/api/representatives/${id}`);
    return response.data;
  },
  create: async (data: { name: string; phone?: string; address?: string; commissionRate?: number; hiredAt?: string }) => {
    const response = await axiosInstance.post<ApiResponse<Representative>>('/api/representatives', data);
    return response.data;
  },
  update: async (id: string, data: Partial<Representative>) => {
    const response = await axiosInstance.put<ApiResponse<Representative>>(`/api/representatives/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete<ApiResponse<Representative>>(`/api/representatives/${id}`);
    return response.data;
  },
  getCommissionReport: async (id: string, params?: { from?: string; to?: string }) => {
    const response = await axiosInstance.get(`/api/representatives/${id}/commission-report`, { params });
    return response.data;
  }
};

// Service for notification-related operations
export const notificationService = {
  getNotifications: async () => {
    const response = await axiosInstance.get('/api/notifications');
    return response.data;
  },
  markAsRead: async (id: string) => {
    const response = await axiosInstance.put(`/api/notifications/${id}/read`);
    return response.data;
  },
  markAllAsRead: async () => {
    const response = await axiosInstance.put('/api/notifications/read-all');
    return response.data;
  },
  deleteNotification: async (id: string) => {
    const response = await axiosInstance.delete(`/api/notifications/${id}`);
    return response.data;
  }
};

export const clientService = {
  getAll: async (params?: { page?: number; limit?: number; search?: string; includeInactive?: boolean }) => {
    const response = await axiosInstance.get<ClientListResponse>('/api/clients', {
      params: { ...params, includeInactive: params?.includeInactive ? 'true' : 'false' }
    });
    return response.data;
  },
  getById: async (id: string) => {
    const response = await axiosInstance.get<ApiResponse<Client>>(`/api/clients/${id}`);
    return response.data;
  },
  getBalance: async (id: string, params?: { page?: number; limit?: number }) => {
    const response = await axiosInstance.get(`/api/clients/${id}/balance`, { params });
    return response.data;
  },
  create: async (data: { name: string; phone?: string; email?: string; address?: string }) => {
    const response = await axiosInstance.post<ApiResponse<Client>>('/api/clients', data);
    return response.data;
  },
  update: async (id: string, data: Partial<Client>) => {
    const response = await axiosInstance.put<ApiResponse<Client>>(`/api/clients/${id}`, data);
    return response.data;
  },
  delete: async (id: string) => {
    const response = await axiosInstance.delete<ApiResponse<Client>>(`/api/clients/${id}`);
    return response.data;
  },
  getPayments: async (id: string) => {
    const response = await axiosInstance.get(`/api/clients/${id}/payments`);
    return response.data;
  }
};

// ===== الخزينة: صناديق وحركات وتحويلات =====
export const treasuryService = {
  getAccounts: async (params?: { includeClosed?: boolean }) => {
    const response = await axiosInstance.get('/api/treasury/accounts', { params });
    return response.data;
  },
  createAccount: async (data: { name: string; type?: 'cash' | 'bank'; openingBalance?: number; note?: string }) => {
    const response = await axiosInstance.post('/api/treasury/accounts', data);
    return response.data;
  },
  updateAccount: async (id: string, data: { name?: string; type?: 'cash' | 'bank'; openingBalance?: number; note?: string }) => {
    const response = await axiosInstance.put(`/api/treasury/accounts/${id}`, data);
    return response.data;
  },
  closeAccount: async (id: string) => {
    const response = await axiosInstance.post(`/api/treasury/accounts/${id}/close`);
    return response.data;
  },
  openAccount: async (id: string) => {
    const response = await axiosInstance.post(`/api/treasury/accounts/${id}/open`);
    return response.data;
  },
  deleteAccount: async (id: string) => {
    const response = await axiosInstance.delete(`/api/treasury/accounts/${id}`);
    return response.data;
  },
  getSummary: async () => {
    const response = await axiosInstance.get('/api/treasury/summary');
    return response.data;
  },
  getEntries: async (params?: {
    accountId?: string;
    direction?: 'in' | 'out';
    method?: string;
    from?: string;
    to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) => {
    const response = await axiosInstance.get('/api/treasury/entries', { params });
    return response.data;
  },
  createEntry: async (data: {
    accountId: string;
    direction: 'in' | 'out';
    amount: number;
    method?: string;
    date?: string;
    description: string;
  }) => {
    const response = await axiosInstance.post('/api/treasury/entries', data);
    return response.data;
  },
  voidEntry: async (id: string, reason: string) => {
    const response = await axiosInstance.post(`/api/treasury/entries/${id}/void`, { reason });
    return response.data;
  },
  createTransfer: async (data: {
    fromAccountId: string;
    toAccountId: string;
    amount: number;
    date?: string;
    description?: string;
  }) => {
    const response = await axiosInstance.post('/api/treasury/transfers', data);
    return response.data;
  },
  voidTransfer: async (groupId: string, reason: string) => {
    const response = await axiosInstance.post(`/api/treasury/transfers/${groupId}/void`, { reason });
    return response.data;
  },
  exportExcel: async (params?: { accountId?: string; from?: string; to?: string }) => {
    const response = await axiosInstance.get('/api/treasury/export', { params, responseType: 'blob' });
    return response.data;
  }
};
