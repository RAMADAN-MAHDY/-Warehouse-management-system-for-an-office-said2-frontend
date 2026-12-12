'use client';

import React, { useState } from 'react';
import { authService } from '@/services/api';
import Link from 'next/link';
import { toast } from 'sonner';
import { Mail, Send, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      return toast.error('اكتب بريدك الإلكتروني');
    }

    setLoading(true);
    try {
      const response = await authService.forgotPassword(email.trim());
      if (response.status) {
        setSent(true);
      } else {
        toast.error(response.message || 'حدث خطأ، حاول مرة أخرى');
      }
    } catch (error: any) {
      if (error.response?.status === 429) {
        toast.error('حاولت كتير. جرّب تاني بعد ساعة.');
      } else {
        toast.error(error.response?.data?.message || 'حدث خطأ، حاول مرة أخرى');
      }
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-900 px-4">
        <div className="glass-card p-10 rounded-3xl text-center max-w-md animate-in">
          <div className="flex justify-center mb-6">
            <CheckCircle2 size={64} className="text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-4">تم الإرسال</h2>
          <p className="text-gray-300 mb-3 leading-relaxed">
            لو الإيميل ده مسجل عندنا، هيوصلك لينك لإعادة تعيين كلمة المرور خلال دقائق.
          </p>
          <p className="text-gray-400 text-sm mb-8 leading-relaxed">
            لو ما لقيتوش في الوارد، شوف فولدر الرسائل غير المرغوب فيها (Spam).
          </p>
          <Link href="/login">
            <Button variant="primary" className="w-full">
              العودة لتسجيل الدخول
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
            <h1 className="text-3xl font-bold text-white mb-2">نسيت كلمة المرور؟</h1>
            <p className="text-gray-400">اكتب بريدك الإلكتروني وهنبعتلك لينك لإعادة تعيين كلمة المرور</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">البريد الإلكتروني</label>
              <div className="relative">
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-gray-500">
                  <Mail size={18} />
                </div>
                <input
                  type="email"
                  required
                  dir="ltr"
                  className="block w-full pr-10 pl-3 py-3 bg-gray-800/50 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none transition text-right"
                  placeholder="example@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <Button
              type="submit"
              loading={loading}
              className="w-full py-4 text-lg mt-4"
              icon={!loading && <Send size={20} />}
            >
              إرسال لينك الاسترجاع
            </Button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-gray-400">
              افتكرت كلمة المرور؟{' '}
              <Link href="/login" className="text-blue-400 hover:text-blue-300 font-semibold transition">
                سجل دخولك من هنا
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
