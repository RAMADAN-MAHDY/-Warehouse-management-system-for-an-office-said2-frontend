'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Users, UserPlus, Trash2, Loader2, X, ShieldCheck, Eye, Pencil } from 'lucide-react';
import { useSelector } from 'react-redux';
import { toast } from 'sonner';
import { Button } from '@/components/ui/Button';
import { teamService } from '@/services/api';
import { getErrorMessage } from '@/lib/utils';
import { RootState } from '@/store';
import { TeamMember } from '@/types';

const inputCls =
  'w-full px-4 py-2.5 bg-gray-900 border border-gray-700 rounded-xl text-white focus:ring-2 focus:ring-blue-500 outline-none';

// الأدوار المتاحة جوه الشركة (السوبر أدمن مش من ضمنهم — ده بتاع المنصة)
const ROLES: { value: TeamMember['role']; label: string; hint: string; icon: React.ReactNode }[] = [
  { value: 'admin', label: 'أدمن', hint: 'كل حاجة: إضافة، تعديل، حذف، وإدارة الفريق', icon: <ShieldCheck size={16} /> },
  { value: 'editor', label: 'محرر', hint: 'يضيف ويعدّل بس مش بيحذف', icon: <Pencil size={16} /> },
  { value: 'viewer', label: 'قراءة فقط', hint: 'يشوف البيانات من غير أي تعديل', icon: <Eye size={16} /> },
];

const roleInfo = (role: string) => ROLES.find((r) => r.value === role) || ROLES[2];

export default function TeamUsersPage() {
  const user = useSelector((state: RootState) => state.auth.user);
  const isAdmin = user?.role === 'admin';

  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'viewer' as TeamMember['role'] });

  // تحميل الأعضاء — الباك إند بيرجّع 403 لو اللي داخل مش أدمن
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await teamService.list();
      setMembers(res.data || []);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) load();
    else setLoading(false);
  }, [isAdmin, load]);

  const submitMember = async () => {
    setSaving(true);
    try {
      const res = await teamService.add(form);
      toast.success(res.message || 'تمت إضافة العضو');
      setAddOpen(false);
      setForm({ username: '', email: '', password: '', role: 'viewer' });
      load();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const changeRole = async (member: TeamMember, role: TeamMember['role']) => {
    if (role === member.role) return;
    setBusyId(member._id);
    try {
      await teamService.updateRole(member._id, role);
      toast.success('تم تحديث الدور');
      setMembers((prev) => prev.map((m) => (m._id === member._id ? { ...m, role } : m)));
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const removeMember = async () => {
    if (!removeTarget) return;
    setBusyId(removeTarget._id);
    try {
      await teamService.remove(removeTarget._id);
      toast.success('تم شيل الوصول');
      setMembers((prev) => prev.filter((m) => m._id !== removeTarget._id));
      setRemoveTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-6" dir="rtl">
        <div className="rounded-2xl border border-gray-700 bg-gray-800/60 p-8 text-center text-gray-300">
          <ShieldCheck className="mx-auto mb-3 text-gray-500" size={36} />
          <p className="font-semibold">إدارة المستخدمين متاحة لصاحب الشركة (أدمن) بس.</p>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="p-4 lg:p-8 text-white">
      {/* رأس الصفحة */}
      <div className="mb-6 flex flex-col gap-4 pt-12 sm:flex-row sm:items-center sm:justify-between lg:pt-0">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-500/15 text-blue-400">
            <Users size={22} />
          </span>
          <div>
            <h1 className="text-xl font-bold sm:text-2xl">المستخدمون</h1>
            <p className="text-sm text-gray-400">أعضاء فريق شركتك وصلاحياتهم</p>
          </div>
        </div>
        <Button onClick={() => setAddOpen(true)} icon={<UserPlus size={18} />} className="w-full sm:w-auto">
          إضافة عضو
        </Button>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-gray-400">
          <Loader2 className="animate-spin" />
        </div>
      ) : (
        <>
          {/* جدول للديسكتوب */}
          <div className="hidden overflow-hidden rounded-2xl border border-gray-700 bg-gray-800/50 md:block">
            <table className="w-full text-right">
              <thead className="bg-gray-800/80 text-sm text-gray-400">
                <tr>
                  <th className="px-4 py-3 font-semibold">الاسم</th>
                  <th className="px-4 py-3 font-semibold">الإيميل</th>
                  <th className="px-4 py-3 font-semibold">الدور</th>
                  <th className="px-4 py-3 font-semibold">الحالة</th>
                  <th className="px-4 py-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700/60">
                {members.map((m) => (
                  <tr key={m._id} className="hover:bg-gray-800/40">
                    <td className="px-4 py-3 font-semibold">
                      {m.username}
                      {m.isSelf && <span className="mr-2 rounded-full bg-blue-500/20 px-2 py-0.5 text-[11px] text-blue-300">أنت</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-300" dir="ltr">{m.email || '-'}</td>
                    <td className="px-4 py-3">
                      <select
                        value={m.role}
                        disabled={m.isSelf || busyId === m._id}
                        onChange={(e) => changeRole(m, e.target.value as TeamMember['role'])}
                        className="rounded-xl border border-gray-700 bg-gray-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
                      >
                        {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {m.isBanned ? <span className="text-red-400">موقوف</span> : <span className="text-green-400">نشط</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={m.isSelf || busyId === m._id}
                        onClick={() => setRemoveTarget(m)}
                        icon={<Trash2 size={16} />}
                        className="text-red-400 hover:text-red-300"
                      >
                        شيل الوصول
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* كروت للموبايل */}
          <div className="space-y-3 md:hidden">
            {members.map((m) => (
              <div key={m._id} className="rounded-2xl border border-gray-700 bg-gray-800/60 p-4">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-bold">
                    {m.username}
                    {m.isSelf && <span className="mr-2 rounded-full bg-blue-500/20 px-2 py-0.5 text-[11px] text-blue-300">أنت</span>}
                  </span>
                  <span className={`text-xs ${m.isBanned ? 'text-red-400' : 'text-green-400'}`}>{m.isBanned ? 'موقوف' : 'نشط'}</span>
                </div>
                <p className="mb-3 truncate text-sm text-gray-400" dir="ltr">{m.email || '-'}</p>
                <div className="flex items-center gap-2">
                  <select
                    value={m.role}
                    disabled={m.isSelf || busyId === m._id}
                    onChange={(e) => changeRole(m, e.target.value as TeamMember['role'])}
                    className="flex-1 rounded-xl border border-gray-700 bg-gray-900 px-3 py-2 text-sm text-white disabled:opacity-50"
                  >
                    {ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={m.isSelf || busyId === m._id}
                    onClick={() => setRemoveTarget(m)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={16} />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {!members.length && (
            <p className="rounded-2xl border border-gray-700 bg-gray-800/40 p-8 text-center text-gray-400">
              لسه مفيش أعضاء غيرك. اضغط «إضافة عضو» وابعت لأي حد في فريقك.
            </p>
          )}
        </>
      )}

      {/* نافذة إضافة عضو */}
      {addOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-700 bg-gray-800 p-5" dir="rtl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">إضافة عضو</h2>
              <button onClick={() => setAddOpen(false)} aria-label="إغلاق" className="text-gray-400 hover:text-white">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-sm text-gray-300">اسم المستخدم</label>
                <input className={inputCls} value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="مثال: ahmed" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">الإيميل</label>
                <input className={inputCls} dir="ltr" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">كلمة المرور</label>
                <input className={inputCls} dir="ltr" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="6 حروف على الأقل" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-gray-300">الدور</label>
                <div className="space-y-2">
                  {ROLES.map((r) => (
                    <label
                      key={r.value}
                      className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm ${form.role === r.value ? 'border-blue-500 bg-blue-500/10' : 'border-gray-700'}`}
                    >
                      <input type="radio" name="role" className="mt-1" checked={form.role === r.value} onChange={() => setForm({ ...form, role: r.value })} />
                      <span>
                        <span className="flex items-center gap-1 font-semibold">{r.icon}{r.label}</span>
                        <span className="text-xs text-gray-400">{r.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex gap-2">
              <Button onClick={submitMember} loading={saving} className="flex-1">إضافة</Button>
              <Button variant="outline" onClick={() => setAddOpen(false)} className="flex-1">إلغاء</Button>
            </div>
          </div>
        </div>
      )}

      {/* تأكيد شيل الوصول */}
      {removeTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-gray-700 bg-gray-800 p-5 text-center" dir="rtl">
            <Trash2 className="mx-auto mb-3 text-red-400" size={30} />
            <p className="mb-1 font-bold">تشيل وصول «{removeTarget.username}»؟</p>
            <p className="mb-4 text-sm text-gray-400">هيتشال حسابه خلاص ومش هيقدر يدخل، وبيانات الشركة مش هتتأثر.</p>
            <div className="flex gap-2">
              <Button variant="danger" onClick={removeMember} loading={busyId === removeTarget._id} className="flex-1">شيل الوصول</Button>
              <Button variant="outline" onClick={() => setRemoveTarget(null)} className="flex-1">إلغاء</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
