import type { Content } from '../domain/model'
import { option, text } from './how-we-work'

const base = { required: false, showIf: null, meaning: 1 } as const

export const deliveryFeedback: Content = {
  title: text('Delivery feedback', 'رأيك في التوصيل'),
  intro: text(
    'Tell us how your last delivery from Palmyard went.',
    'أخبرنا كيف كان آخر توصيل وصلك من «فناء النخيل».',
  ),
  questions: [
    {
      ...base,
      id: 'on-time',
      type: 'yesno',
      required: true,
      title: text('Did your order arrive on time?', 'هل وصل طلبك في موعده؟'),
    },
    {
      ...base,
      id: 'how-late',
      type: 'single',
      required: true,
      title: text('How late was it?', 'كم تأخر؟'),
      showIf: { kind: 'yesno', questionId: 'on-time', equals: false },
      options: [
        option('same-day', 'Later the same day', 'في اليوم نفسه'),
        option('days', 'One or two days', 'يوم أو يومان'),
        option('longer', 'Three days or more', 'ثلاثة أيام أو أكثر'),
      ],
    },
    {
      ...base,
      id: 'packing',
      type: 'scale',
      required: true,
      title: text('How carefully was it packed?', 'كيف كانت العناية بالتغليف؟'),
      min: 1,
      max: 5,
      lowLabel: text('Carelessly', 'بلا عناية'),
      highLabel: text('Very carefully', 'بعناية كبيرة'),
    },
    {
      ...base,
      id: 'damage',
      type: 'multiple',
      title: text('What was wrong with the packing?', 'ما مشكلة التغليف؟'),
      showIf: { kind: 'scale', questionId: 'packing', op: 'atMost', value: 3 },
      options: [
        option('torn', 'The box was torn', 'الصندوق ممزق'),
        option('loose', 'Items were loose', 'القطع غير مثبتة'),
        option('wet', 'It was wet', 'كان مبللًا'),
      ],
    },
    {
      ...base,
      id: 'comment',
      type: 'text',
      title: text('Anything else we should know?', 'هل تود إضافة شيء؟'),
    },
  ],
}

export const deliveryComments = {
  en: [
    'The driver called ahead, which helped.',
    'Tracking said delivered an hour before it was.',
    'Please leave parcels with the guard.',
    'Good packing, no plastic. Keep it up.',
    'I would like to choose an evening slot.',
  ],
  ar: [
    'السائق متعاون واتصل قبل الوصول.',
    'أتمنى إمكانية اختيار وقت المساء.',
    'وصلتني رسالة التوصيل قبل الموعد بيوم، وهذا مفيد.',
    'التغليف ممتاز.',
  ],
}

export const firstWeek: Content = {
  title: text('Your first week', 'أسبوعك الأول'),
  intro: text(
    'For people who joined Palmyard this month.',
    'لمن انضم إلى «فناء النخيل» هذا الشهر.',
  ),
  questions: [
    {
      ...base,
      id: 'desk-ready',
      type: 'yesno',
      required: true,
      title: text('Was your desk ready on day one?', 'هل كان مكتبك جاهزًا في اليوم الأول؟'),
    },
    {
      ...base,
      id: 'missing',
      type: 'multiple',
      title: text('What was missing?', 'ما الذي كان ناقصًا؟'),
      showIf: { kind: 'yesno', questionId: 'desk-ready', equals: false },
      options: [
        option('laptop', 'Laptop', 'الحاسب'),
        option('accounts', 'Accounts and access', 'الحسابات والصلاحيات'),
        option('badge', 'Building badge', 'بطاقة الدخول'),
      ],
    },
    {
      ...base,
      id: 'welcome',
      type: 'scale',
      required: true,
      title: text('How welcome did you feel?', 'إلى أي حد شعرت بالترحيب؟'),
      min: 1,
      max: 5,
      lowLabel: text('Not at all', 'لم أشعر به'),
      highLabel: text('Very', 'كثيرًا'),
    },
    {
      ...base,
      id: 'tip',
      type: 'text',
      title: text('What should we tell the next person?', 'ماذا نقول لمن ينضم بعدك؟'),
    },
  ],
}

export const firstWeekTips = {
  en: ['Ask for the building badge before Sunday.', 'Lunch on Tuesday is when you meet everyone.'],
  ar: ['اسأل عن بطاقة الدخول مبكرًا.', 'غداء الثلاثاء أفضل فرصة للتعارف.'],
}
