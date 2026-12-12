// قائمة فيديوهات «تعلّم النظام». لإضافة فيديو أو تغيير الترتيب عدّل هذه القائمة فقط.
// youtubeId = الجزء اللي بعد v= في رابط اليوتيوب. لو القائمة فاضية بيختفي زرار «تعلّم النظام» وكارت الترحيب.
// المصدر: بلاي ليست «كورس المخزنجي | Makhzangy Course» على القناة.

export interface TutorialVideo {
  id: string;
  title: string;
  youtubeId: string;
}

export const tutorialVideos: TutorialVideo[] = [
  { id: "v1", title: "فيديو ١: البداية والدخول والواجهة والمخزون", youtubeId: "4fykilB6mIc" },
  { id: "v2", title: "فيديو ٢: الموردين وفواتير المشتريات والتسويات", youtubeId: "OBbpkoM1unc" },
  { id: "v2b", title: "فيديو ٢، الجزء ٢: تسوية المخزون (تالف، فاقد، جرد)", youtubeId: "_8MGi-7GLfg" },
  { id: "v3", title: "فيديو ٣، الجزء ١: إزاي تسجل عملائك", youtubeId: "qOC6OTnD57s" },
  { id: "v4", title: "فيديو ٣، الجزء ٢: إزاي تسجل مناديب البيع وتحدد العمولة", youtubeId: "up25eVrseFA" },
  { id: "v5", title: "فيديو ٣، الجزء ٣: رصيد العميل وتقرير عمولة المندوب", youtubeId: "p6VwwyPPbB0" },
  { id: "v6", title: "فيديو ٤، الجزء ١: إزاي تسجّل بيعة جديدة بأكتر من صنف", youtubeId: "ubjKiG9KLPk" },
  { id: "v7", title: "فيديو ٤، الجزء ٢: الدفعات وسجل التعديلات وطباعة الفاتورة", youtubeId: "3-EbxASYMQo" },
  { id: "v8", title: "فيديو ٤، الجزء ٣: إزاي تسجّل مرتجع من فاتورة بيع", youtubeId: "IkURtIAjFeI" },
  { id: "v9", title: "فيديو ٥، الجزء ١: تسجيل المصروفات", youtubeId: "zIulUzhOxfI" },
  { id: "v10", title: "فيديو ٥، الجزء ٢: الأرباح والتقارير المالية", youtubeId: "S_BikVNhmRc" },
  { id: "v11", title: "فيديو ٥، الجزء ٣: حالة الاشتراك وحدود الاستخدام", youtubeId: "xSjAlDXB5W4" },
  { id: "v12", title: "فيديو ٥، الجزء ٤: المساعد الذكي", youtubeId: "9K0iKQqO5l8" },
  { id: "v13", title: "فيديو ٦: الصلاحيات والأدوار (مين يشوف ومين يعدّل)", youtubeId: "cgykN0rBQQY" },
];
