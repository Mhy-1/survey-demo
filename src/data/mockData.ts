/**
 * Mock Data for Survey Demo
 * Contains sample surveys, responses, users, and analytics data
 */

import { User, Survey, Question, Response, Answer, DashboardStats } from '../types';

// ============================================================================
// USERS
// ============================================================================
export const mockUsers: User[] = [
  {
    id: 'user-1',
    role: 'admin',
    full_name: 'أحمد الراشد',
    email: 'admin@amsteel.demo',
    phone: '+966-50-123-4567',
    employee_id: 'EMP001',
    department: 'الإدارة العليا',
    position: 'مدير النظام',
    is_active: true,
    email_verified: true,
    created_at: '2024-01-15T08:00:00Z',
    updated_at: '2024-12-01T10:30:00Z',
    last_login_at: '2024-12-15T09:00:00Z',
  },
  {
    id: 'user-2',
    role: 'employee',
    full_name: 'سارة العتيبي',
    email: 'sarah@amsteel.demo',
    phone: '+966-50-234-5678',
    employee_id: 'EMP002',
    department: 'الهندسة',
    position: 'مهندسة أولى',
    is_active: true,
    email_verified: true,
    created_at: '2024-02-20T09:00:00Z',
    updated_at: '2024-11-15T14:20:00Z',
    last_login_at: '2024-12-14T11:30:00Z',
  },
  {
    id: 'user-3',
    role: 'employee',
    full_name: 'محمد السالم',
    email: 'mohammed@amsteel.demo',
    department: 'العمليات',
    position: 'مدير العمليات',
    is_active: true,
    email_verified: true,
    created_at: '2024-03-10T10:00:00Z',
    updated_at: '2024-10-20T16:45:00Z',
  },
  {
    id: 'user-4',
    role: 'employee',
    full_name: 'فاطمة حسن',
    email: 'fatima@amsteel.demo',
    department: 'الموارد البشرية',
    position: 'أخصائية موارد بشرية',
    is_active: true,
    email_verified: true,
    created_at: '2024-04-05T11:00:00Z',
    updated_at: '2024-09-30T09:15:00Z',
  },
];

// Demo credentials for login
export const demoCredentials = {
  admin: { email: 'admin@amsteel.demo', password: 'demo123' },
  employee: { email: 'sarah@amsteel.demo', password: 'demo123' },
};

// ============================================================================
// SURVEYS
// ============================================================================
export const mockSurveys: Survey[] = [
  {
    id: 'survey-1',
    admin_id: 'user-1',
    title: 'استطلاع رضا الموظفين 2024',
    description: 'استطلاع سنوي لقياس رضا الموظفين ومدى ارتباطهم بالعمل في الشركة',
    welcome_message: 'نشكرك على تخصيص بعض الوقت لتعبئة هذا الاستطلاع. رأيك يهمنا ويساعدنا على التحسين!',
    thank_you_message: 'شكراً لإكمال الاستطلاع. تم تسجيل إجاباتك بنجاح.',
    survey_type: 'internal',
    target_department: 'الكل',
    duration_type: 'limited',
    start_date: '2024-12-01T00:00:00Z',
    end_date: '2024-12-31T23:59:59Z',
    status: 'active',
    unique_slug: 'employee-satisfaction-2024',
    is_anonymous: true,
    allow_multiple: false,
    requires_auth: true,
    track_ip: false,
    track_location: false,
    allow_editing: false,
    show_progress_bar: true,
    created_at: '2024-11-15T10:00:00Z',
    updated_at: '2024-12-01T08:00:00Z',
    published_at: '2024-12-01T08:00:00Z',
    total_responses: 87,
    completed_responses: 72,
    total_views: 156,
  },
  {
    id: 'survey-2',
    admin_id: 'user-1',
    title: 'استطلاع رضا العملاء - مشروع الواجهة الحديدية',
    description: 'جمع ملاحظات شركة الرياض للمقاولات حول جودة الخدمة والمنتج',
    welcome_message: 'نقدّر شراكتكم معنا. يرجى مشاركتنا رأيكم في مستوى خدماتنا.',
    thank_you_message: 'شكراً لملاحظاتكم القيّمة!',
    survey_type: 'external',
    client_name: 'شركة الرياض للمقاولات',
    client_company: 'الرياض للمقاولات',
    duration_type: 'unlimited',
    status: 'active',
    unique_slug: 'customer-feedback-alpha',
    is_anonymous: false,
    allow_multiple: false,
    requires_auth: false,
    track_ip: true,
    track_location: false,
    allow_editing: true,
    show_progress_bar: true,
    created_at: '2024-10-20T14:00:00Z',
    updated_at: '2024-12-10T16:30:00Z',
    published_at: '2024-10-25T09:00:00Z',
    total_responses: 45,
    completed_responses: 41,
    total_views: 89,
  },
  {
    id: 'survey-3',
    admin_id: 'user-1',
    title: 'تقييم برنامج التدريب على السلامة المهنية',
    description: 'قياس مدى فعالية برنامج التدريب الأخير على السلامة المهنية في الموقع',
    welcome_message: 'ساعدنا في تقييم برنامج السلامة الأخير حتى نطوّره بشكل مستمر.',
    thank_you_message: 'شكراً لمشاركتك في تقييم برنامج السلامة.',
    survey_type: 'internal',
    target_department: 'العمليات',
    duration_type: 'limited',
    start_date: '2024-11-01T00:00:00Z',
    end_date: '2024-11-30T23:59:59Z',
    status: 'closed',
    unique_slug: 'safety-training-eval',
    is_anonymous: true,
    allow_multiple: false,
    requires_auth: true,
    track_ip: false,
    track_location: false,
    allow_editing: false,
    show_progress_bar: true,
    created_at: '2024-10-15T09:00:00Z',
    updated_at: '2024-12-01T00:00:00Z',
    published_at: '2024-11-01T00:00:00Z',
    closed_at: '2024-12-01T00:00:00Z',
    total_responses: 124,
    completed_responses: 118,
    total_views: 145,
  },
  {
    id: 'survey-4',
    admin_id: 'user-1',
    title: 'استطلاع إطلاق منتج جديد - حديد التسليح المطوّر',
    description: 'جمع ملاحظات مجموعة الخليج للإنشاءات حول خط منتجات الحديد الجديد',
    welcome_message: 'يسعدنا معرفة رأيكم في منتجنا الجديد قبل إطلاقه بشكل كامل.',
    thank_you_message: 'شكراً لوقتكم وملاحظاتكم القيّمة!',
    survey_type: 'external',
    client_name: 'مجموعة الخليج للإنشاءات',
    duration_type: 'unlimited',
    status: 'draft',
    unique_slug: 'new-product-feedback',
    is_anonymous: false,
    allow_multiple: true,
    requires_auth: false,
    track_ip: true,
    track_location: true,
    allow_editing: true,
    show_progress_bar: true,
    created_at: '2024-12-10T11:00:00Z',
    updated_at: '2024-12-12T15:00:00Z',
    total_responses: 0,
    completed_responses: 0,
    total_views: 12,
  },
  {
    id: 'survey-5',
    admin_id: 'user-1',
    title: 'التقييم الفصلي للأداء - الربع الرابع',
    description: 'جمع تقييمات الأداء الوظيفي للربع الرابع من عام 2024',
    welcome_message: 'يرجى تعبئة تقييم الأداء الفصلي بصدق وموضوعية.',
    thank_you_message: 'شكراً لإكمال تقييم الأداء الفصلي.',
    survey_type: 'internal',
    target_department: 'الكل',
    duration_type: 'limited',
    start_date: '2024-12-15T00:00:00Z',
    end_date: '2024-12-30T23:59:59Z',
    status: 'active',
    unique_slug: 'q4-performance-review',
    is_anonymous: false,
    allow_multiple: false,
    requires_auth: true,
    track_ip: false,
    track_location: false,
    allow_editing: false,
    show_progress_bar: true,
    created_at: '2024-12-01T08:00:00Z',
    updated_at: '2024-12-15T09:00:00Z',
    published_at: '2024-12-15T09:00:00Z',
    total_responses: 23,
    completed_responses: 19,
    total_views: 67,
  },
];

// ============================================================================
// QUESTIONS
// ============================================================================
export const mockQuestions: Record<string, Question[]> = {
  'survey-1': [
    {
      id: 'q1-1',
      survey_id: 'survey-1',
      question_type: 'rating_scale',
      question_text: 'ما مدى رضاك عن وظيفتك بشكل عام؟',
      description: 'قيّم من 1 (غير راضٍ إطلاقاً) إلى 5 (راضٍ جداً)',
      is_required: true,
      order_index: 1,
      options: { min: 1, max: 5, labels: { 1: 'غير راضٍ إطلاقاً', 5: 'راضٍ جداً' } },
      created_at: '2024-11-15T10:00:00Z',
      updated_at: '2024-11-15T10:00:00Z',
    },
    {
      id: 'q1-2',
      survey_id: 'survey-1',
      question_type: 'single_choice',
      question_text: 'كيف تقيّم توازنك بين العمل والحياة الشخصية؟',
      is_required: true,
      order_index: 2,
      options: { choices: ['ممتاز', 'جيد', 'مقبول', 'ضعيف', 'ضعيف جداً'] },
      created_at: '2024-11-15T10:00:00Z',
      updated_at: '2024-11-15T10:00:00Z',
    },
    {
      id: 'q1-3',
      survey_id: 'survey-1',
      question_type: 'multiple_choice',
      question_text: 'ما هي المزايا الأكثر أهمية بالنسبة لك؟ (اختر كل ما ينطبق)',
      is_required: true,
      order_index: 3,
      options: { choices: ['التأمين الصحي', 'خطة التقاعد', 'الإجازات المدفوعة', 'فرص التدريب', 'ساعات عمل مرنة', 'خيارات العمل عن بُعد'] },
      created_at: '2024-11-15T10:00:00Z',
      updated_at: '2024-11-15T10:00:00Z',
    },
    {
      id: 'q1-4',
      survey_id: 'survey-1',
      question_type: 'nps',
      question_text: 'ما مدى احتمالية أن توصي بشركتنا كمكان عمل رائع؟',
      description: '0 = غير محتمل إطلاقاً، 10 = محتمل جداً',
      is_required: true,
      order_index: 4,
      created_at: '2024-11-15T10:00:00Z',
      updated_at: '2024-11-15T10:00:00Z',
    },
    {
      id: 'q1-5',
      survey_id: 'survey-1',
      question_type: 'textarea',
      question_text: 'ما هي مقترحاتك لتحسين بيئة العمل؟',
      is_required: false,
      order_index: 5,
      validation_rules: { maxLength: 1000 },
      created_at: '2024-11-15T10:00:00Z',
      updated_at: '2024-11-15T10:00:00Z',
    },
  ],
  'survey-2': [
    {
      id: 'q2-1',
      survey_id: 'survey-2',
      question_type: 'rating',
      question_text: 'كيف تقيّم جودة منتجاتنا؟',
      is_required: true,
      order_index: 1,
      options: { maxRating: 5 },
      created_at: '2024-10-20T14:00:00Z',
      updated_at: '2024-10-20T14:00:00Z',
    },
    {
      id: 'q2-2',
      survey_id: 'survey-2',
      question_type: 'rating',
      question_text: 'كيف تقيّم خدمة العملاء لدينا؟',
      is_required: true,
      order_index: 2,
      options: { maxRating: 5 },
      created_at: '2024-10-20T14:00:00Z',
      updated_at: '2024-10-20T14:00:00Z',
    },
    {
      id: 'q2-3',
      survey_id: 'survey-2',
      question_type: 'yes_no',
      question_text: 'هل توصي بخدماتنا للآخرين؟',
      is_required: true,
      order_index: 3,
      created_at: '2024-10-20T14:00:00Z',
      updated_at: '2024-10-20T14:00:00Z',
    },
    {
      id: 'q2-4',
      survey_id: 'survey-2',
      question_type: 'textarea',
      question_text: 'يرجى مشاركة أي ملاحظات إضافية حول تجربتك معنا.',
      is_required: false,
      order_index: 4,
      created_at: '2024-10-20T14:00:00Z',
      updated_at: '2024-10-20T14:00:00Z',
    },
  ],
  'survey-3': [
    {
      id: 'q3-1',
      survey_id: 'survey-3',
      question_type: 'rating_scale',
      question_text: 'ما مدى وضوح محتوى التدريب على السلامة المهنية؟',
      description: 'قيّم من 1 (غير واضح) إلى 5 (واضح جداً)',
      is_required: true,
      order_index: 1,
      options: { min: 1, max: 5, labels: { 1: 'غير واضح', 5: 'واضح جداً' } },
      created_at: '2024-10-15T09:00:00Z',
      updated_at: '2024-10-15T09:00:00Z',
    },
    {
      id: 'q3-2',
      survey_id: 'survey-3',
      question_type: 'single_choice',
      question_text: 'هل تشعر بثقة أكبر في تطبيق إجراءات السلامة بعد التدريب؟',
      is_required: true,
      order_index: 2,
      options: { choices: ['نعم بشكل كبير', 'نعم إلى حد ما', 'محايد', 'لا', 'لا إطلاقاً'] },
      created_at: '2024-10-15T09:00:00Z',
      updated_at: '2024-10-15T09:00:00Z',
    },
    {
      id: 'q3-3',
      survey_id: 'survey-3',
      question_type: 'multiple_choice',
      question_text: 'أي مواضيع تودّ التعمق فيها أكثر في التدريبات القادمة؟',
      is_required: false,
      order_index: 3,
      options: { choices: ['استخدام معدات الوقاية الشخصية', 'التعامل مع المواد الخطرة', 'إخلاء الطوارئ', 'الإسعافات الأولية', 'سلامة الرافعات والمعدات الثقيلة'] },
      created_at: '2024-10-15T09:00:00Z',
      updated_at: '2024-10-15T09:00:00Z',
    },
    {
      id: 'q3-4',
      survey_id: 'survey-3',
      question_type: 'textarea',
      question_text: 'ما مقترحاتك لتحسين برنامج السلامة المهنية؟',
      is_required: false,
      order_index: 4,
      created_at: '2024-10-15T09:00:00Z',
      updated_at: '2024-10-15T09:00:00Z',
    },
  ],
  'survey-4': [
    {
      id: 'q4-1',
      survey_id: 'survey-4',
      question_type: 'rating',
      question_text: 'كيف تقيّم جودة حديد التسليح المطوّر مقارنة بالمنتج السابق؟',
      is_required: true,
      order_index: 1,
      options: { maxRating: 5 },
      created_at: '2024-12-10T11:00:00Z',
      updated_at: '2024-12-10T11:00:00Z',
    },
    {
      id: 'q4-2',
      survey_id: 'survey-4',
      question_type: 'single_choice',
      question_text: 'ما مدى ملاءمة سعر المنتج الجديد لمشاريعكم؟',
      is_required: true,
      order_index: 2,
      options: { choices: ['ملائم جداً', 'ملائم', 'مقبول', 'مرتفع بعض الشيء', 'مرتفع جداً'] },
      created_at: '2024-12-10T11:00:00Z',
      updated_at: '2024-12-10T11:00:00Z',
    },
    {
      id: 'q4-3',
      survey_id: 'survey-4',
      question_type: 'textarea',
      question_text: 'ما الميزات التي تودّ رؤيتها في الإصدارات القادمة من المنتج؟',
      is_required: false,
      order_index: 3,
      created_at: '2024-12-10T11:00:00Z',
      updated_at: '2024-12-10T11:00:00Z',
    },
  ],
  'survey-5': [
    {
      id: 'q5-1',
      survey_id: 'survey-5',
      question_type: 'text',
      question_text: 'ما أبرز إنجازاتك خلال هذا الربع؟',
      is_required: true,
      order_index: 1,
      created_at: '2024-12-01T08:00:00Z',
      updated_at: '2024-12-01T08:00:00Z',
    },
    {
      id: 'q5-2',
      survey_id: 'survey-5',
      question_type: 'rating_scale',
      question_text: 'كيف تقيّم أداءك خلال هذا الربع؟',
      is_required: true,
      order_index: 2,
      options: { min: 1, max: 10 },
      created_at: '2024-12-01T08:00:00Z',
      updated_at: '2024-12-01T08:00:00Z',
    },
    {
      id: 'q5-3',
      survey_id: 'survey-5',
      question_type: 'multiple_choice',
      question_text: 'ما المهارات التي تودّ تطويرها؟',
      is_required: false,
      order_index: 3,
      options: { choices: ['المهارات التقنية', 'القيادة', 'التواصل', 'إدارة المشاريع', 'تحليل البيانات'] },
      created_at: '2024-12-01T08:00:00Z',
      updated_at: '2024-12-01T08:00:00Z',
    },
    {
      id: 'q5-4',
      survey_id: 'survey-5',
      question_type: 'textarea',
      question_text: 'ما أهدافك للربع القادم؟',
      is_required: true,
      order_index: 4,
      created_at: '2024-12-01T08:00:00Z',
      updated_at: '2024-12-01T08:00:00Z',
    },
  ],
};

// ============================================================================
// RESPONSES
// ============================================================================
export const mockResponses: Response[] = [
  {
    id: 'resp-1',
    survey_id: 'survey-1',
    employee_id: 'user-2',
    status: 'completed',
    device_type: 'desktop',
    browser: 'Chrome',
    os: 'Windows',
    started_at: '2024-12-05T10:30:00Z',
    completed_at: '2024-12-05T10:45:00Z',
    duration_seconds: 900,
    created_at: '2024-12-05T10:30:00Z',
    updated_at: '2024-12-05T10:45:00Z',
  },
  {
    id: 'resp-2',
    survey_id: 'survey-1',
    employee_id: 'user-3',
    status: 'completed',
    device_type: 'mobile',
    browser: 'Safari',
    os: 'iOS',
    started_at: '2024-12-06T14:00:00Z',
    completed_at: '2024-12-06T14:20:00Z',
    duration_seconds: 1200,
    created_at: '2024-12-06T14:00:00Z',
    updated_at: '2024-12-06T14:20:00Z',
  },
  {
    id: 'resp-3',
    survey_id: 'survey-2',
    respondent_name: 'عبدالله الشمري',
    respondent_email: 'abdullah@riyadh-contracting.sa',
    status: 'completed',
    ip_address: '192.168.1.100',
    device_type: 'desktop',
    browser: 'Firefox',
    os: 'macOS',
    started_at: '2024-11-15T09:00:00Z',
    completed_at: '2024-11-15T09:15:00Z',
    duration_seconds: 900,
    created_at: '2024-11-15T09:00:00Z',
    updated_at: '2024-11-15T09:15:00Z',
  },
  {
    id: 'resp-4',
    survey_id: 'survey-1',
    status: 'in_progress',
    device_type: 'tablet',
    browser: 'Chrome',
    os: 'Android',
    started_at: '2024-12-15T11:00:00Z',
    created_at: '2024-12-15T11:00:00Z',
    updated_at: '2024-12-15T11:00:00Z',
  },
];

// ============================================================================
// ANSWERS
// ============================================================================
export const mockAnswers: Answer[] = [
  // Response 1 answers
  { id: 'ans-1-1', response_id: 'resp-1', question_id: 'q1-1', answer_number: 4, created_at: '2024-12-05T10:35:00Z', updated_at: '2024-12-05T10:35:00Z' },
  { id: 'ans-1-2', response_id: 'resp-1', question_id: 'q1-2', answer_text: 'جيد', created_at: '2024-12-05T10:38:00Z', updated_at: '2024-12-05T10:38:00Z' },
  { id: 'ans-1-3', response_id: 'resp-1', question_id: 'q1-3', answer_json: { selected: ['التأمين الصحي', 'الإجازات المدفوعة', 'ساعات عمل مرنة'] }, created_at: '2024-12-05T10:40:00Z', updated_at: '2024-12-05T10:40:00Z' },
  { id: 'ans-1-4', response_id: 'resp-1', question_id: 'q1-4', answer_number: 8, created_at: '2024-12-05T10:42:00Z', updated_at: '2024-12-05T10:42:00Z' },
  { id: 'ans-1-5', response_id: 'resp-1', question_id: 'q1-5', answer_text: 'أقترح تنظيم فعاليات لبناء روح الفريق بشكل أكبر!', created_at: '2024-12-05T10:45:00Z', updated_at: '2024-12-05T10:45:00Z' },

  // Response 2 answers
  { id: 'ans-2-1', response_id: 'resp-2', question_id: 'q1-1', answer_number: 5, created_at: '2024-12-06T14:05:00Z', updated_at: '2024-12-06T14:05:00Z' },
  { id: 'ans-2-2', response_id: 'resp-2', question_id: 'q1-2', answer_text: 'ممتاز', created_at: '2024-12-06T14:10:00Z', updated_at: '2024-12-06T14:10:00Z' },
  { id: 'ans-2-3', response_id: 'resp-2', question_id: 'q1-3', answer_json: { selected: ['فرص التدريب', 'خيارات العمل عن بُعد'] }, created_at: '2024-12-06T14:15:00Z', updated_at: '2024-12-06T14:15:00Z' },
  { id: 'ans-2-4', response_id: 'resp-2', question_id: 'q1-4', answer_number: 9, created_at: '2024-12-06T14:18:00Z', updated_at: '2024-12-06T14:18:00Z' },

  // Response 3 answers (external survey)
  { id: 'ans-3-1', response_id: 'resp-3', question_id: 'q2-1', answer_number: 5, created_at: '2024-11-15T09:05:00Z', updated_at: '2024-11-15T09:05:00Z' },
  { id: 'ans-3-2', response_id: 'resp-3', question_id: 'q2-2', answer_number: 4, created_at: '2024-11-15T09:08:00Z', updated_at: '2024-11-15T09:08:00Z' },
  { id: 'ans-3-3', response_id: 'resp-3', question_id: 'q2-3', answer_boolean: true, created_at: '2024-11-15T09:10:00Z', updated_at: '2024-11-15T09:10:00Z' },
  { id: 'ans-3-4', response_id: 'resp-3', question_id: 'q2-4', answer_text: 'خدمة وجودة منتج ممتازة. راضون جداً عن الشراكة.', created_at: '2024-11-15T09:15:00Z', updated_at: '2024-11-15T09:15:00Z' },
];

// ============================================================================
// DASHBOARD STATS
// ============================================================================
export const mockDashboardStats: DashboardStats = {
  total_employees: 156,
  total_admins: 4,
  total_surveys: 12,
  total_responses: 279,
  active_surveys: 3,
  completed_surveys: 7,
  new_employees_this_week: 3,
  new_employees_today: 1,
};

// ============================================================================
// ANALYTICS DATA
// ============================================================================
export const mockAnalytics = {
  'survey-1': {
    summary: {
      totalResponses: 87,
      completedResponses: 72,
      completionRate: 82.8,
      averageTime: 945, // seconds
      npsScore: 42,
    },
    questionBreakdown: {
      'q1-1': {
        question: 'ما مدى رضاك عن وظيفتك بشكل عام؟',
        type: 'rating_scale',
        responses: 72,
        average: 3.8,
        distribution: { 1: 3, 2: 5, 3: 12, 4: 28, 5: 24 },
      },
      'q1-2': {
        question: 'كيف تقيّم توازنك بين العمل والحياة الشخصية؟',
        type: 'single_choice',
        responses: 72,
        distribution: { 'ممتاز': 18, 'جيد': 32, 'مقبول': 15, 'ضعيف': 5, 'ضعيف جداً': 2 },
      },
      'q1-3': {
        question: 'ما هي المزايا الأكثر أهمية بالنسبة لك؟',
        type: 'multiple_choice',
        responses: 72,
        distribution: {
          'التأمين الصحي': 65,
          'الإجازات المدفوعة': 58,
          'ساعات عمل مرنة': 52,
          'خطة التقاعد': 45,
          'فرص التدريب': 38,
          'خيارات العمل عن بُعد': 34,
        },
      },
      'q1-4': {
        question: 'ما مدى احتمالية أن توصي بشركتنا؟',
        type: 'nps',
        responses: 72,
        promoters: 38,
        passives: 22,
        detractors: 12,
        npsScore: 36,
      },
    },
    trends: {
      daily: [
        { date: '2024-12-01', responses: 12 },
        { date: '2024-12-02', responses: 8 },
        { date: '2024-12-03', responses: 15 },
        { date: '2024-12-04', responses: 10 },
        { date: '2024-12-05', responses: 18 },
        { date: '2024-12-06', responses: 14 },
        { date: '2024-12-07', responses: 5 },
      ],
    },
    demographics: {
      byDepartment: {
        'الهندسة': 28,
        'العمليات': 22,
        'الموارد البشرية': 12,
        'المالية': 8,
        'المبيعات': 15,
        'الإدارة': 2,
      },
      byDevice: {
        'desktop': 45,
        'mobile': 20,
        'tablet': 7,
      },
    },
  },
  'survey-2': {
    summary: {
      totalResponses: 45,
      completedResponses: 41,
      completionRate: 91.1,
      averageTime: 720,
      satisfactionScore: 4.3,
    },
    questionBreakdown: {
      'q2-1': {
        question: 'تقييم جودة المنتج',
        type: 'rating',
        responses: 41,
        average: 4.5,
        distribution: { 1: 0, 2: 1, 3: 3, 4: 15, 5: 22 },
      },
      'q2-2': {
        question: 'تقييم خدمة العملاء',
        type: 'rating',
        responses: 41,
        average: 4.2,
        distribution: { 1: 1, 2: 2, 3: 5, 4: 18, 5: 15 },
      },
      'q2-3': {
        question: 'هل توصي بنا؟',
        type: 'yes_no',
        responses: 41,
        yes: 38,
        no: 3,
      },
    },
    trends: {
      weekly: [
        { week: 'الأسبوع 1', responses: 12 },
        { week: 'الأسبوع 2', responses: 15 },
        { week: 'الأسبوع 3', responses: 10 },
        { week: 'الأسبوع 4', responses: 8 },
      ],
    },
  },
};

// ============================================================================
// CLIENT TRACKING DATA
// ============================================================================
export const mockClients = [
  {
    id: 'client-1',
    name: 'شركة الرياض للمقاولات',
    company: 'الرياض للمقاولات',
    email: 'info@riyadh-contracting.sa',
    phone: '+966 11 234 5678',
    location: 'الرياض',
    joinDate: '2024-01-05',
    totalSurveys: 2,
    totalResponses: 89,
    completedSurveys: 2,
    averageRating: 4.5,
    lastSurveyDate: '2024-12-10',
    lastActivity: '2024-12-10',
    status: 'active',
    improvementPercentage: 14,
    trend: 'up',
  },
  {
    id: 'client-2',
    name: 'مجموعة الخليج للإنشاءات',
    company: 'مجموعة الخليج',
    email: 'contact@gulf-construction.com',
    phone: '+966 13 456 7890',
    location: 'الدمام',
    joinDate: '2024-03-12',
    totalSurveys: 1,
    totalResponses: 12,
    completedSurveys: 0,
    averageRating: 0,
    lastSurveyDate: '2024-12-12',
    lastActivity: '2024-12-12',
    status: 'active',
    improvementPercentage: 0,
    trend: 'stable',
  },
  {
    id: 'client-3',
    name: 'الشركة الوطنية للصناعات الفولاذية',
    company: 'الوطنية للصناعات الفولاذية',
    email: 'partnerships@nsi-steel.sa',
    phone: '+966 12 567 8901',
    location: 'جدة',
    joinDate: '2023-11-20',
    totalSurveys: 5,
    totalResponses: 156,
    completedSurveys: 5,
    averageRating: 4.7,
    lastSurveyDate: '2024-12-14',
    lastActivity: '2024-12-14',
    status: 'active',
    improvementPercentage: 20,
    trend: 'up',
  },
  {
    id: 'client-4',
    name: 'مؤسسة الدمام لمواد البناء',
    company: 'الدمام لمواد البناء',
    email: 'sales@dammam-materials.sa',
    phone: '+966 13 678 9012',
    location: 'الدمام',
    joinDate: '2024-05-08',
    totalSurveys: 1,
    totalResponses: 4,
    completedSurveys: 0,
    averageRating: 0,
    lastSurveyDate: '2024-11-25',
    lastActivity: '2024-11-25',
    status: 'inactive',
    improvementPercentage: -3,
    trend: 'down',
  },
];

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Simulate API delay
 */
export const delay = (ms: number = 300) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Get survey by ID
 */
export const getSurveyById = (id: string): Survey | undefined => {
  return mockSurveys.find(s => s.id === id);
};

/**
 * Get survey by slug
 */
export const getSurveyBySlug = (slug: string): Survey | undefined => {
  return mockSurveys.find(s => s.unique_slug === slug);
};

/**
 * Get questions for a survey
 */
export const getQuestionsBySurveyId = (surveyId: string): Question[] => {
  return mockQuestions[surveyId] || [];
};

/**
 * Get responses for a survey
 */
export const getResponsesBySurveyId = (surveyId: string): Response[] => {
  return mockResponses.filter(r => r.survey_id === surveyId);
};

/**
 * Get analytics for a survey
 */
export const getAnalyticsBySurveyId = (surveyId: string) => {
  return mockAnalytics[surveyId as keyof typeof mockAnalytics] || null;
};

/**
 * Validate demo login
 */
export const validateDemoLogin = (email: string, password: string): User | null => {
  if (email === demoCredentials.admin.email && password === demoCredentials.admin.password) {
    return mockUsers[0];
  }
  if (email === demoCredentials.employee.email && password === demoCredentials.employee.password) {
    return mockUsers[1];
  }
  return null;
};
