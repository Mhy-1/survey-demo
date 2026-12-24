import type { Content, Option, Question, Text } from '../domain/model'

export const text = (en: string, ar: string): Text => ({ en, ar })
export const option = (id: string, en: string, ar: string): Option => ({ id, label: text(en, ar) })

const title = text('How we work', 'كيف نعمل')
const intro = text(
  'A short check-in about where and how you work. It takes about two minutes, and nobody sees your name.',
  'أسئلة قصيرة عن مكان عملك وطريقته. تستغرق نحو دقيقتين، ولا يظهر اسمك لأحد.',
)

const base = { required: false, showIf: null, meaning: 1 } as const

const team: Question = {
  ...base,
  id: 'team',
  type: 'single',
  title: text('Which team are you in?', 'في أي فريق تعمل؟'),
  required: true,
  options: [
    option('design', 'Design', 'التصميم'),
    option('operations', 'Operations', 'العمليات'),
    option('support', 'Support', 'الدعم'),
    option('engineering', 'Engineering', 'الهندسة'),
  ],
}

const place: Question = {
  ...base,
  id: 'place',
  type: 'single',
  title: text('Where do you work most days?', 'أين تعمل في معظم الأيام؟'),
  required: true,
  options: [
    option('office', 'At the office', 'في المكتب'),
    option('mix', 'A mix of office and home', 'بين المكتب والمنزل'),
    option('home', 'At home', 'في المنزل'),
  ],
}
const placeWithClient: Question = {
  ...place,
  options: [...place.options, option('client', 'At a client site', 'في موقع العميل')],
}
const placeReworded: Question = {
  ...placeWithClient,
  title: text(
    'In a normal week, where do you work most days?',
    'في أسبوع عادي، أين تعمل في معظم الأيام؟',
  ),
}

const goesToOffice = { kind: 'choice', questionId: 'place', anyOf: ['office', 'mix'] } as const
const worksAtHome = { kind: 'choice', questionId: 'place', anyOf: ['home', 'mix'] } as const

const commute: Question = {
  ...base,
  id: 'commute',
  type: 'single',
  title: text('How long is your trip to the office?', 'كم تستغرق رحلتك إلى المكتب؟'),
  showIf: goesToOffice,
  options: [
    option('short', 'Under 30 minutes', 'أقل من 30 دقيقة'),
    option('medium', '30 to 60 minutes', 'من 30 إلى 60 دقيقة'),
    option('long', 'Over an hour', 'أكثر من ساعة'),
  ],
}

const fit: Question = {
  ...base,
  id: 'fit',
  type: 'scale',
  title: text('How well does this setup work for you?', 'إلى أي حد يناسبك هذا الترتيب؟'),
  required: true,
  min: 1,
  max: 5,
  lowLabel: text('Not at all', 'لا يناسبني'),
  highLabel: text('Very well', 'يناسبني تمامًا'),
}
const fitOutOfTen: Question = { ...fit, min: 0, max: 10 }

const help: Question = {
  ...base,
  id: 'help',
  type: 'multiple',
  title: text('What would help you most?', 'ما أكثر ما يساعدك؟'),
  options: [
    option('quiet', 'More quiet rooms', 'غرف هادئة أكثر'),
    option('meetings', 'Fewer meetings', 'اجتماعات أقل'),
    option('equipment', 'Better equipment', 'أجهزة أفضل'),
    option('hours', 'Flexible hours', 'ساعات مرنة'),
  ],
}
const helpReworded: Question = {
  ...help,
  title: text('What would help you do your best work?', 'ما الذي يساعدك على تقديم أفضل عمل؟'),
}
const helpWithFocus: Question = {
  ...helpReworded,
  options: [...help.options, option('focus', 'A weekly focus day', 'يوم أسبوعي للتركيز')],
}

const recommend: Question = {
  ...base,
  id: 'recommend',
  type: 'yesno',
  title: text(
    'Would you recommend Palmyard as a place to work?',
    'هل توصي بالعمل في «فناء النخيل»؟',
  ),
}

const change: Question = {
  ...base,
  id: 'change',
  type: 'text',
  title: text('What is one thing you would change?', 'ما الشيء الواحد الذي ستغيّره؟'),
}

const parking: Question = {
  ...base,
  id: 'parking',
  type: 'yesno',
  title: text('Is parking easy to find?', 'هل تجد موقفًا بسهولة؟'),
  showIf: goesToOffice,
}

const homeSetup: Question = {
  ...base,
  id: 'home-setup',
  type: 'yesno',
  title: text('Do you have what you need to work from home?', 'هل لديك ما تحتاجه للعمل من المنزل؟'),
  showIf: worksAtHome,
}

const survey = (questions: readonly Question[]): Content => ({ title, intro, questions })

export const howWeWork = {
  v1: survey([team, place, commute, fit, help, change, parking]),
  v2: survey([team, placeWithClient, commute, fit, helpReworded, change, parking]),
  v3: survey([team, placeWithClient, commute, fitOutOfTen, helpReworded, recommend, change]),
  draft: survey([team, placeReworded, commute, homeSetup, fit, helpWithFocus, recommend, change]),
}

/** Each comment is used once. */
export const comments = {
  en: [
    'A second screen at home would save me an hour a day.',
    'Move the Sunday stand-up to the afternoon.',
    'Two meeting rooms are always double booked.',
    'Let each team pick its own office days.',
    'The support desk needs headsets that actually block noise.',
    'More notice before office-wide events.',
    'Shorter meetings. Most of mine could be a message.',
    'I would keep the current setup and fix the wifi on floor two.',
    'A quiet corner without phones.',
    'Office days only work when the whole team is in.',
    'Better chairs, please.',
    'Clearer rules on when we are expected online.',
    'One day a week with no calls at all.',
    'Lockers for people who do not have a fixed desk.',
    'Make the client site days count as office days.',
    'Start later in summer.',
  ],
  ar: [
    'لو كان يوم الأحد من المنزل لبدأنا الأسبوع بهدوء.',
    'غرف الاجتماعات قليلة والحجز صعب.',
    'أحتاج شاشة ثانية في المنزل.',
    'تقليل الاجتماعات المتتالية.',
    'أن يختار كل فريق أيام حضوره.',
    'سماعات أفضل لفريق الدعم.',
    'مواقف أقرب لمن يحضر يوميًا.',
    'ساعات بداية مرنة في الصيف.',
    'مكان هادئ للمكالمات.',
    'أن تكون الاجتماعات أقصر ولها جدول واضح.',
    'الإنترنت في الدور الثاني ضعيف.',
    'يوم واحد في الأسبوع بلا اجتماعات.',
    'إشعار مبكر قبل فعاليات المكتب.',
    'الترتيب الحالي جيد، لا أغيّر شيئًا.',
  ],
}
