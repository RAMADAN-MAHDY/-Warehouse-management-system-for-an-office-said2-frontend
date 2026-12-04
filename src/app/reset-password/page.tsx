'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { authService } from '@/services/api';
import Link from 'next/link';
import { toast } from 'sonner';
import { Lock, KeyRound, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/Button';

type TokenState = 'checking' | 'valid' | 'invalid';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') || '';

  const [tokenState, setTokenState] = useState<TokenState>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!token) {
      setTokenState('invalid');
      return;
    }
    authService
      .validateResetToken(token)
      .then((res) => {
        if (!cancelled) setTokenState(res?.data?.valid ? 'valid' : 'invalid');
      })
      .catch(() => {
        if (!cancelled) setTokenState('invalid');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      return toast.error('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
    }
    if (password !== confirmPassword) {
      return toast.error('كلمتا المرور غير متطابقتين');
    }

    setLoading(true);
    try {
      const response = await authService.resetPassword(token, password);
      if (response.status) {
        setDone(true);
        toast.success('تم تغيير كلمة المرور');
      } else {
        toast.error(response.message || 'تعذر تغيير كلمة المرور');
      }
    } catch (error: any) {
      const message = error.response?.data?.message || 'تعذر تغيير كلمة المرور';
      toast.error(message);
      if (error.response?.status === 400) {
        setTokenState('invalid');
      }
    } finally {
      setLoading(false);
    }
  };

  if (tokenState === 'checking') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (done) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 px-4">
        <div className="glass-card p-10 rounded-3xl text-center max-w-md animate-in">
          <div className="flex justify-center mb-6">
            <CheckCircle2 size={64} className="text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">تم تغيير كلمة المرور</h2>
          <p className="text-gray-300 mb-8 leading-relaxed">تقدر دلوقتي تسجل دخولك بكلمة المرور الجديدة.</p>
          <Button variant="primary" className="w-full" onClick={() => router.push('/login')}>
            انتقل لتسجيل الدخول
          </Button>
        </div>
      </div>
    );
  }

  if (tokenState === 'invalid') {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 px-4">
        <div className="glass-card p-10 rounded-3xl text-center max-w-md animate-in">
          <div className="flex justify-center mb-6">
            <XCircle size={64} className="text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">اللينك غير صالح</h2>
          <p className="text-gray-300 mb-8 leading-relaxed">
            اللينك غير صالح أو انتهت صلاحيته. اطلب لينك جديد.
          </p>
          <Link href="/forgot-password">
            <Button variant="primary" className="w-full">
              اطلب لينك جديد
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-900 px-4">
      <div className="w-full max-w-md">
        <div className="glass-card p-8 rounded-2xl shadow-2xl border border-gray-700">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">كلمة مرور جديدة</h1>
            <p className="text-gray-400">اختر كلمة مرور جديدة لحسابك</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">كلمة المرور الجديدة</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  required
                  className="block w-full pr-10 pl-3 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="أدخل كلمة مرور قوية"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">تأكيد كلمة المرور</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                  <Lock size={18} />
                </div>
                <input
                  type="password"
                  required
                  className="block w-full pr-10 pl-3 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none transition"
                  placeholder="أعد كتابة كلمة المرور"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="submit"
              loading={loading}
              className="w-full py-4 text-lg mt-4"
              icon={!loading && <KeyRound size={20} />}
            >
              تغيير كلمة المرور
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-screen bg-gray-900">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}
