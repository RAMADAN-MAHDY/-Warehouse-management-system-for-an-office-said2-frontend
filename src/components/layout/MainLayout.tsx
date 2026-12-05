'use client';

import React from 'react';
import Link from 'next/link';
import Sidebar from './Sidebar';
import { useSelector } from 'react-redux';
import { RootState } from '@/store';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { subscriptionService } from '@/services/api';
import RestrictedAccess from '../ui/RestrictedAccess';
import WelcomeVideoCard from '../learn/WelcomeVideoCard';


export default function MainLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useSelector((state: RootState) => state.auth);
  const router = useRouter();
  const pathname = usePathname();

  const [subscription, setSubscription] = useState<any>(null);
  const [isRestricted, setIsRestricted] = useState(false);
  const [restrictionType, setRestrictionType] = useState<'expired' | 'banned' | 'required'>('required');


  const checkSubscription = async () => {
    try {
      const response = await subscriptionService.getStatus();
      if (response.status) {
        setSubscription(response.data);
        if (response.data.status !== 'active') {
          setIsRestricted(true);
          setRestrictionType(response.data.status === 'expired' ? 'expired' : 'banned');
        } else {
          setIsRestricted(false);
        }
      }
    } catch (error: any) {
      if (error.response?.status === 402) {
        setIsRestricted(true);
        setRestrictionType('expired');
      } else if (error.response?.status === 403) {
        setIsRestricted(true);
        setRestrictionType('banned');
      }
    }
  };

  useEffect(() => {
    if (!loading) {
      const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/' || 
                     pathname === '/privacy-policy' || pathname === '/terms-of-use' || pathname === '/contact-us' ||
                     pathname === '/forgot-password' || pathname === '/reset-password';
      
      const isSubscriptionPage = pathname === '/subscription';

      if (!isAuthenticated && !isAuthPage && pathname !== '/learn') {
        router.push('/login');
      } else if (isAuthenticated && (pathname === '/login' || pathname === '/register')) {
        router.push('/store');
      } else if (isAuthenticated && !isAuthPage && !isSubscriptionPage) {
        // التحقق من حالة الاشتراك للصفحات المحمية (غير صفحة الاشتراك نفسها)
        checkSubscription();
      }
    }
  }, [isAuthenticated, loading, router, pathname]);


  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/' || 
                     pathname === '/privacy-policy' || pathname === '/terms-of-use' || pathname === '/contact-us' ||
                     pathname === '/forgot-password' || pathname === '/reset-password';


  if (isAuthPage) {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100 relative">
          {children}
      </div>
    );
  }

  // صفحة الفيديوهات مفتوحة للزوار: layout بسيط من غير سايدبار
  if (!isAuthenticated && pathname === '/learn') {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100">
        <header className="flex items-center justify-between gap-3 border-b border-gray-800 px-4 py-3">
          <Link href="/" className="text-lg font-bold text-white">المخزنجي</Link>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/login" className="rounded-lg border border-gray-700 px-3 py-1.5 hover:bg-gray-800">تسجيل الدخول</Link>
            <Link href="/register" className="rounded-lg bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-500">ابدأ الآن</Link>
          </div>
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    );
  }

  const isSubscriptionPage = pathname === '/subscription';

  if (isRestricted && !isSubscriptionPage) {
    return (
      <div className="min-h-screen bg-gray-900 text-gray-100">
          <RestrictedAccess type={restrictionType} />
      </div>
    );
  }


  return (
    <div className="flex min-h-screen bg-gray-900 text-gray-100 overflow-x-hidden relative">
      <Sidebar />
      <WelcomeVideoCard />
      <main className="flex-1 w-full lg:mr-64 p-4 lg:p-8 animate-in overflow-x-hidden">
        <div className="max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
