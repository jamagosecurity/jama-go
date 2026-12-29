/**
 * The people shown on the About Us page (/about/company), in the order they appear.
 *
 * HOW TO ADD OR CHANGE SOMEONE
 *   1. Put their photo in  public/img/team/  — portrait 4:5 WEBP on a plain light background,
 *      e.g. public/img/team/ahmed.webp
 *   2. Add or edit their line below: name, role (English and Arabic), optional credentials, and
 *      photo: '/img/team/ahmed.webp'. No photo yet? Leave photo out — the card shows their initials.
 *
 * The General Manager opens the section, then the rows of large cards in LEADERSHIP_ROWS (by name, in that
 * order); then everyone else has their own card of the same size, department by department (the head first),
 * with the department shown on the card.
 */

export interface Text2 {
  en: string;
  ar: string;
}

export interface TeamMember {
  name: string;
  role: Text2;
  /** Short qualifications shown as chips, e.g. "MOI Certified Engineer". */
  credentials?: Text2[];
  /** e.g. '/img/team/ahmed.webp' */
  photo?: string;
  email?: string;
  /** A page about this person, e.g. '/sifeddine'. */
  link?: string;
}

export interface TeamDepartment {
  key: string;
  name: Text2;
  /** Colour of the department's icon tile and initials. */
  tone: 'red' | 'maroon' | 'indigo' | 'blue' | 'orange' | 'teal' | 'green' | 'cyan' | 'violet' | 'navy';
  /** 24×24 stroke icon; several paths separated by "|". */
  icon: string;
  head?: TeamMember;
  members: TeamMember[];
}

const t = (en: string, ar: string): Text2 => ({ en, ar });

const MOI_CERTIFIED = t('MOI Certified Engineer', 'مهندس معتمد من وزارة الداخلية');
const QUOTATIONS = t('Quotations expert', 'خبير عروض الأسعار');
/** Designation not given yet: the card shows the name and department only. */
const NO_TITLE_YET = t('', '');
/** Works on MOI and Non-MOI projects alike. */
const SENIOR_PRESALES = t('Senior Presales Admin', 'مسؤول أول ما قبل البيع');
const SENIOR_SALES = t('Senior Sales Executive', 'تنفيذي مبيعات أول');
const MOI_TECHNICIAN = t('MOI & Non-MOI Technician', 'فني مشاريع الوزارة وخارجها');

export const CEO: TeamMember = {
  name: 'Mohammad Abdel Hakeem',
  photo: '/img/team/mohammad-abdel-hakeem.webp',
  link: '/mohammad-abdel-hakeem',
  role: t('General Manager & CEO', 'المدير العام والرئيس التنفيذي'),
  credentials: [MOI_CERTIFIED],
};

export const DEPARTMENTS: TeamDepartment[] = [
  {
    key: 'moi',
    name: t('MOI Department', 'قسم وزارة الداخلية'),
    tone: 'red',
    icon: 'M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z|M9 12l2 2 4-4',
    head: {
      name: 'Jalel Aouichaoui',
      photo: '/img/team/jalel-aouichaoui.webp',
      role: t('Head of MOI Department', 'رئيس قسم وزارة الداخلية'),
      credentials: [t('Mandoob', 'مندوب')],
    },
    members: [
      {
        name: 'Rufath Ahamad',
        role: t('Senior Architect', 'مهندس معماري أول'),
        credentials: [t('MOI Project Specialist', 'أخصائي مشاريع وزارة الداخلية'), t('DSA drawings', 'مخططات DSA')],
        photo: '/img/team/rufath-ahamad-v3.webp',
      },
      {
        name: 'Mohammad Nahan',
        role: t('Draftsman · Intern', 'رسام · متدرب'),
        credentials: [t('DSA drawings', 'مخططات DSA'), t('AutoCAD', 'أوتوكاد')],
        photo: '/img/team/mohammad-nahan.webp',
      },
    ],
  },
  {
    key: 'moi-projects',
    name: t('MOI Projects', 'مشاريع وزارة الداخلية'),
    tone: 'maroon',
    icon: 'M9 4h6v3H9z|M7 5.5H5v15h14v-15h-2|m9 13.5 2 2 4-4',
    head: {
      name: 'Sifeddine Taghelabet',
      photo: '/img/team/sifeddine-taghelabet-v2.webp',
      role: t('MOI Project Manager', 'مدير مشاريع وزارة الداخلية'),
      email: 'sifeddine@jamago.qa',
      link: '/sifeddine',
    },
    members: [],
  },
  {
    key: 'projects',
    name: t('Projects, R&D & Design', 'المشاريع والبحث والتطوير والتصميم'),
    tone: 'indigo',
    icon: 'M4 20h16|M6 16 16 6l2 2L8 18H6z|m14 8 2 2',
    head: {
      name: 'Shaik Hasan Ali',
      photo: '/img/team/shaik-hasan-ali.webp',
      role: t('Research & Development', 'البحث والتطوير'),
      credentials: [MOI_CERTIFIED, t('Senior IT Developer', 'مطور تقنية معلومات أول'), t('IT Engineer', 'مهندس تقنية معلومات')],
    },
    members: [
      { name: 'Mohammad Rizwan', role: t('Engineer & Designer', 'مهندس ومصمم') },
      { name: 'Akbar Ali', role: t('Designer & Video Editor', 'مصمم ومحرر فيديو') },
    ],
  },
  {
    key: 'engineering',
    name: t('Engineering', 'الهندسة'),
    tone: 'blue',
    icon: 'M7 7h10v10H7z|M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4',
    head: {
      name: 'Rahul K Balan',
      role: t('Senior Engineer', 'مهندس أول'),
      photo: '/img/team/rahul-k-balan.webp',
      credentials: [
        MOI_CERTIFIED,
        t('UPDA Licensed Engineer', 'مهندس مرخّص من UPDA'),
        t('ELV Engineer', 'مهندس أنظمة التيار المنخفض'),
        t('Senior MOI Professional', 'خبير أول في مشاريع وزارة الداخلية'),
      ],
    },
    members: [
      {
        name: 'Zohur',
        role: t('Engineer · Non-MOI Projects Admin', 'مهندسة · مسؤولة المشاريع خارج الوزارة'),
        credentials: [t('Non-MOI project coordination', 'تنسيق المشاريع خارج الوزارة'), t('Client handover', 'تسليم المشاريع للعملاء')],
        photo: '/img/team/zohur-v2.webp',
      },
      { name: 'Belal Ahamad', role: t('Engineer', 'مهندس') },
    ],
  },
  {
    key: 'maintenance',
    name: t('Maintenance', 'الصيانة'),
    tone: 'orange',
    icon: 'M14.7 6.3a4 4 0 0 1-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 1 5.4-5.4l-2.6 2.6-2-2z',
    head: { name: 'Imane Faci', role: t('Head of Maintenance', 'رئيس قسم الصيانة'), photo: '/img/team/imane-faci-v2.webp' },
    members: [],
  },
  {
    key: 'presales',
    name: t('Presales & Quotations', 'ما قبل البيع وعروض الأسعار'),
    tone: 'teal',
    icon: 'M7 3h7l5 5v13H7z|M14 3v5h5|M10 13h6M10 17h6',
    head: {
      name: 'Khemaies',
      photo: '/img/team/khemaies.webp',
      role: t('Head of Presales', 'رئيس قسم ما قبل البيع'),
      credentials: [QUOTATIONS],
    },
    members: [
      {
        name: 'Abdelraheem Yousef Kotb',
        photo: '/img/team/abdelraheem-yousef-kotb.webp',
        role: t('Presales & Quotations Admin', 'مسؤول ما قبل البيع وعروض الأسعار'),
        credentials: [QUOTATIONS],
      },
      {
        name: 'Farhan',
        role: SENIOR_PRESALES,
        credentials: [t('Quotations & BOQs', 'عروض الأسعار وجداول الكميات'), t('Client follow-ups', 'متابعة العملاء')],
        photo: '/img/team/farhan.webp',
      },
      {
        name: 'SM Mohamed Ansath',
        role: SENIOR_PRESALES,
        credentials: [t('Quotations & BOQs', 'عروض الأسعار وجداول الكميات'), t('Technical proposals', 'العروض الفنية')],
        photo: '/img/team/sm-mohamed-ansath.webp',
      },
    ],
  },
  {
    key: 'sales',
    name: t('Sales', 'المبيعات'),
    tone: 'green',
    icon: 'M4 19h16|M6 16l4-5 3 3 5-7|M15 7h3v3',
    head: {
      name: 'Newton Shil',
      role: t('Sales Manager', 'مدير المبيعات'),
      photo: '/img/team/newton-shil.webp',
      credentials: [
        t('Sales leadership', 'قيادة المبيعات'),
        t('Key client relationships', 'علاقات كبار العملاء'),
        t('MOI & commercial projects', 'مشاريع الوزارة والمشاريع التجارية'),
      ],
    },
    members: [
      {
        name: 'Jitu Das',
        role: SENIOR_SALES,
        credentials: [t('Client consultations', 'استشارات العملاء'), t('Site visits & proposals', 'الزيارات الميدانية والعروض')],
        photo: '/img/team/jittu-das.webp',
      },
      {
        name: 'Abdulla Bin Mohamed Mohamed Rasool',
        role: SENIOR_SALES,
        credentials: [t('Villa & residential projects', 'مشاريع الفلل والسكن'), t('Client relationships', 'علاقات العملاء')],
        photo: '/img/team/abdulla-bin-mohamed-mohamed-rasool.webp',
      },
    ],
  },
  {
    key: 'office',
    name: t('Administration & Accounts', 'الإدارة والحسابات'),
    tone: 'cyan',
    icon: 'M6 3h12v18H6z|M9 7h6|M9 11h.01M12 11h.01M15 11h.01M9 14h.01M12 14h.01M15 14v3M9 17h.01M12 17h.01',
    head: {
      name: 'Murshid Sulaiman',
      role: t('Administrator & Senior Accountant', 'مسؤول إداري ومحاسب أول'),
      photo: '/img/team/murshid-sulaiman.webp',
      credentials: [
        t('MOI accounts expert', 'خبير حسابات مشاريع وزارة الداخلية'),
        t('Finance & administration', 'المالية والإدارة'),
        t('Company operations', 'عمليات الشركة'),
      ],
    },
    members: [
      {
        name: 'Mahshooq Rahman',
        role: t('Accountant · Internal Accounts', 'محاسب · الحسابات الداخلية'),
        credentials: [t('All internal accounts', 'جميع الحسابات الداخلية'), t('Invoices & payments', 'الفواتير والمدفوعات')],
        photo: '/img/team/mahshooq-rahman.webp',
      },
      { name: 'Gulab', role: t('Transport & Logistics Officer', 'مسؤول النقل والخدمات اللوجستية'), photo: '/img/team/gulab.webp' },
      { name: 'Sujina', role: t('Office Hospitality Executive', 'مسؤولة الضيافة المكتبية'), photo: '/img/team/sujina.webp' },
    ],
  },
  {
    key: 'technicians',
    name: t('Technicians', 'الفنيون'),
    tone: 'violet',
    icon: 'M3 8.5 14.5 5l2.4 6.2L5.4 14.7Z|M16.9 11.2 20 10l1 3-3.2 1.2|M7 14.5V19H3',
    members: [
      {
        name: 'Farzad',
        role: t('Specialist Technician', 'فني متخصص'),
        credentials: [t('MOI projects', 'مشاريع وزارة الداخلية'), t('Non-MOI projects', 'مشاريع خارج الوزارة'), t('Villas', 'الفلل')],
        photo: '/img/team/farzad.webp',
      },
      {
        name: 'Gajan',
        role: MOI_TECHNICIAN,
        credentials: [t('CCTV & NVR systems', 'أنظمة الكاميرات والمسجلات'), t('MOI-SSD installations', 'تركيبات معتمدة من MOI-SSD')],
        photo: '/img/team/gajan.webp',
      },
      {
        name: 'Gurvan',
        role: MOI_TECHNICIAN,
        credentials: [t('IP camera networks', 'شبكات كاميرات IP'), t('Structured cabling', 'التمديدات الهيكلية')],
        photo: '/img/team/gurvan.webp',
      },
      {
        name: 'Jhonny',
        role: MOI_TECHNICIAN,
        credentials: [t('Access control', 'التحكم بالدخول'), t('Video intercoms', 'الإنتركم المرئي')],
        photo: '/img/team/jhonny.webp',
      },
      {
        name: 'Mohammed Kamal',
        role: MOI_TECHNICIAN,
        credentials: [t('PTZ & long-range cameras', 'كاميرات PTZ وبعيدة المدى'), t('Large sites', 'المواقع الكبيرة')],
        photo: '/img/team/mohammed-kamal.webp',
      },
      {
        name: 'Mohammed Samani',
        role: MOI_TECHNICIAN,
        credentials: [t('Cable routing & termination', 'تمديد الكابلات وإنهاؤها'), t('DIA inspection ready', 'الجاهزية لمعاينة DIA')],
        photo: '/img/team/mohammed-samani.webp',
      },
      {
        name: 'Vikram',
        role: MOI_TECHNICIAN,
        credentials: [t('Network racks & switches', 'خزائن الشبكات والمحولات'), t('Camera setup & testing', 'إعداد الكاميرات واختبارها')],
        photo: '/img/team/vikram.webp',
      },
      { name: 'Rukshan', role: t('Technician', 'فني'), photo: '/img/team/rukshan.webp' },
      { name: 'Simam', role: t('Technician', 'فني') },
      { name: 'Dino Masangya', role: t('Technician', 'فني'), photo: '/img/team/dino-masangya.webp' },
    ],
  },
  {
    // People whose designations are still to come: each moves to their own department once it is known.
    key: 'team',
    name: t('Jama Go team', 'فريق جاما جو'),
    tone: 'navy',
    icon: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z|M2.5 20a6.5 6.5 0 0 1 13 0|M16 4.5a3.5 3.5 0 0 1 0 6.5|M18 14a6 6 0 0 1 3.5 6',
    members: [
      { name: 'Abdul Rahman', role: NO_TITLE_YET, photo: '/img/team/abdul-rahman.webp' },
    ],
  },
];

/** Everyone on the page: the CEO, every head and every member. */
export const TEAM_SIZE = 1 + DEPARTMENTS.reduce((n, d) => n + (d.head ? 1 : 0) + d.members.length, 0);

/**
 * The large cards under the General Manager: one row each, people named exactly as above, in this order.
 * A row without a label shows no label chip on its cards.
 */
export const LEADERSHIP_ROWS: { key: string; label?: Text2; names: string[] }[] = [
  { key: 'senior', label: t('Senior management', 'الإدارة العليا'), names: ['Sifeddine Taghelabet', 'Newton Shil', 'Murshid Sulaiman'] },
  { key: 'second', names: ['Rahul K Balan', 'Jalel Aouichaoui', 'Shaik Hasan Ali'] },
];

/**
 * Order of the equal cards under the large ones: these people first, in this order, then everyone else in
 * department order. Names exactly as above.
 */
export const PEOPLE_ORDER: string[] = [
  'Mahshooq Rahman',
  'Rufath Ahamad',
  'Abdelraheem Yousef Kotb',
  'Farhan',
  'SM Mohamed Ansath',
  'Khemaies',
  'Imane Faci',
  'Zohur',
  'Belal Ahamad',
  'Mohammad Rizwan',
  'Akbar Ali',
  'Abdul Rahman',
  'Abdulla Bin Mohamed Mohamed Rasool',
  'Jitu Das',
  'Jhonny',
  'Farzad',
];
