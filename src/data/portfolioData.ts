export const WHATSAPP_BASE = 'https://wa.me/923000115663';

export function buildWhatsAppLink(message: string): string {
  return `${WHATSAPP_BASE}?text=${encodeURIComponent(message)}`;
}

export const HERO_METRICS = [
  { value: '3+', label: 'Years freelance full-stack', accent: false },
  { value: '6', label: 'Distinctions in HND Sem 1 & 2', accent: true },
  { value: '11', label: 'Verified certificates & awards', accent: false },
  { value: '100%', label: 'Client satisfaction rate', accent: false },
];

export const AVATAR_GREETINGS = [
  {
    title: 'ASSALAM-O-ALAIKUM!',
    text: 'Welcome to my portfolio. Test VERTEXA live in the Virtual Linux PC or click any certificate below to inspect it.',
  },
  {
    title: 'VERTEXA DEMO READY',
    text: 'Try 10 free AI demo commands instantly in English or Roman Urdu (no sign-in required), or get Full VERTEXA for 90,000 PKR ($320 USD) one-time + 40,000 PKR ($145)/yr (1st year free!).',
  },
  {
    title: 'OPEN FOR PROJECTS',
    text: 'Business AI chat automation starting at 50,000 PKR and custom portfolios from 6,000 PKR one-time.',
  },
];

export interface CoreService {
  id: string;
  label: string;
  price: string;
  title: string;
  points: string[];
  whatsappMessage: string;
}

export const CORE_SERVICES: CoreService[] = [
  {
    id: 'business-website',
    label: 'Starting From',
    price: '$80 one-time',
    title: 'Business Website',
    points: [
      'Responsive design (PHP + Bootstrap 5)',
      'Up to 5 pages with contact form',
      'Basic SEO and speed setup',
    ],
    whatsappMessage: 'Hi Shaffan, I need a quote for a Business Website.',
  },
  {
    id: 'ai-automation',
    label: 'Starting From',
    price: '$150 / workflow',
    title: 'AI Automation',
    points: [
      'Agentic workflows with Claude & Gemini',
      'Data processing and reporting automation',
      'Prompt engineering and integration',
    ],
    whatsappMessage: 'Hi Shaffan, I need a quote for custom AI Automation.',
  },
  {
    id: 'custom-webapp',
    label: 'Starting From',
    price: '$250 one-time',
    title: 'Custom Web App / Dashboard',
    points: [
      'Internal tools, CRMs, survey apps',
      'PHP + MySQL or Node.js back end',
      'Admin panel and user roles',
    ],
    whatsappMessage: 'Hi Shaffan, I need a quote for a Custom Web App / Dashboard.',
  },
  {
    id: 'hosting-domain',
    label: 'Starting From',
    price: '$25 one-time',
    title: 'Hosting and Domain Setup',
    points: [
      'Domain purchase and DNS routing',
      'Server, database and SSL setup',
      'Full site migration',
    ],
    whatsappMessage: 'Hi Shaffan, I need help with Hosting and Domain Setup.',
  },
  {
    id: 'maintenance',
    label: 'Starting From',
    price: '$15 / month',
    title: 'Maintenance and Support',
    points: [
      'Updates, fixes and scheduled backups',
      'IT troubleshooting',
      'Priority WhatsApp replies',
    ],
    whatsappMessage: 'Hi Shaffan, I am interested in Maintenance and Support.',
  },
];

export const EXPERIENCE_ITEMS = [
  {
    role: 'Development and AI Intern',
    period: 'June 2026 – Present · Faisalabad',
    org: 'Toyota Faisalabad Motors (Al-Bashir Group)',
    bullets: [
      'Build and maintain the official website to improve speed, usability and customer enquiries.',
      'Design and deploy internal apps for dealership management, reporting and workflows.',
      'Add smart automation to internal systems to speed up data processing and remove bottlenecks.',
    ],
    stack: ['PHP', 'MySQL', 'JavaScript', 'Bootstrap 5', 'Prompt engineering'],
  },
  {
    role: 'Web Development Specialist',
    period: 'Sep 2025 – Present · Faisalabad',
    org: 'KCAS (Calipolis College for Advanced Sciences)',
    bullets: [
      'Built KCAS Deciders (April 2026), a web app that recommends a degree from a student’s grades and subjects.',
      'Shadowed the IT Manager in the computer lab across network systems, lab maintenance and IT administration.',
    ],
    stack: ['Web Apps', 'Admissions', 'Network Admin'],
  },
  {
    role: 'Full Stack Engineer, Self-employed',
    period: 'Jan 2025 – July 2026',
    org: 'Independent Client Delivery',
    bullets: [
      'Built and launched 5+ mobile-responsive websites with Bootstrap and PHP.',
      'Managed each project end to end, including domain purchase, DNS and hosting setup with a 100% client satisfaction rate.',
    ],
    stack: ['Full-Stack', 'Hosting', 'Client Delivery'],
  },
];

export interface ProjectItem {
  id: string;
  name: string;
  meta: string;
  category: 'recent' | 'software' | 'website';
  desc: string;
  impact: string;
  stack: string[];
  year: string;
}

export const RECENT_HIGHLIGHTS: ProjectItem[] = [
  {
    id: 'vertexa-os',
    name: 'VERTEXA Multi-Agent Desktop OS',
    meta: 'Flagship AI System · 2026',
    category: 'recent',
    year: 'Dec 2026',
    desc: 'Voice-controlled multi-agent desktop OS (Aegis, Hermes, Argus, Chronos, Nexus) supporting Urdu & English commands, Windows/Linux Python bridge execution, screen inspection, and automated WhatsApp/Instagram messaging.',
    impact: 'Replaces repetitive manual desktop, file, and messaging tasks with single spoken or typed commands.',
    stack: ['TypeScript', 'React', 'Node.js', 'Gemini AI', 'Python Bridge'],
  },
  {
    id: 'ecommerce-ai-suite',
    name: 'Omnichannel E-Commerce AI Automation Suite',
    meta: 'Business Automation · 2026',
    category: 'recent',
    year: 'Nov 2026',
    desc: 'Turnkey 24/7 AI chat and order capture automation unifying WhatsApp, Instagram DMs & comments, and Facebook Messenger for growing Pakistani retail & apparel brands.',
    impact: 'Zero missed customer leads after hours with automated catalog replies and order routing.',
    stack: ['WhatsApp API', 'Instagram Automation', 'Claude / Gemini', 'Webhooks'],
  },
  {
    id: 'hyundai-crm',
    name: 'Custom Automotive CRM',
    meta: 'Automotive Dealership CRM · 2026',
    category: 'recent',
    year: 'July 2026',
    desc: 'Full-stack dealership CRM tracking customer relations, service follow-ups, and showroom workflows—formally commended by Hyundai D-Ground management in a Letter of Appreciation.',
    impact: 'Received official Letter of Appreciation with stated intent to implement in dealership operations.',
    stack: ['PHP', 'MySQL', 'Bootstrap 5', 'Workflow Automation'],
  },
];

export const CLIENT_WEBSITES: ProjectItem[] = [
  {
    id: 'hs-style',
    name: 'HS Style Collective',
    meta: 'Website · Live',
    category: 'website',
    year: '2025–2026',
    desc: 'Responsive fashion brand storefront with fast product showcase and direct WhatsApp ordering flow.',
    impact: 'Mobile-first storefront optimized for social traffic conversion.',
    stack: ['HTML5', 'Bootstrap 5', 'PHP', 'SEO'],
  },
  {
    id: 'ali-kamran',
    name: 'Ali Kamran Couture',
    meta: 'Website · Live',
    category: 'website',
    year: '2025–2026',
    desc: 'Custom couture brand showcase highlighting collections, bespoke appointments, and brand identity.',
    impact: 'Elevated digital presence with seamless inquiry capture.',
    stack: ['Responsive UI', 'PHP', 'Custom Domain & SSL'],
  },
  {
    id: 'next-way',
    name: 'Next Way Travel',
    meta: 'Website · Live',
    category: 'website',
    year: '2025–2026',
    desc: 'Travel agency platform presenting tour packages, visa guidance, and direct customer booking inquiries.',
    impact: 'Streamlined travel consultation leads via structured inquiry forms.',
    stack: ['Bootstrap 5', 'JavaScript', 'PHP', 'cPanel Hosting'],
  },
  {
    id: 'laraib-fashions',
    name: 'Laraib Fashions',
    meta: 'Website · Live',
    category: 'website',
    year: '2025–2026',
    desc: 'Modern apparel brand website engineered for speed, visual clarity, and mobile shoppers.',
    impact: 'Delivered end-to-end including domain, SSL, and ongoing reliability.',
    stack: ['HTML5/CSS3', 'Bootstrap 5', 'PHP', 'DNS Setup'],
  },
];

export const ENTERPRISE_SYSTEMS: ProjectItem[] = [
  {
    id: 'kcas-admission',
    name: 'KCAS HND Admission Portal',
    meta: 'Web App · KCAS',
    category: 'software',
    year: '2025–2026',
    desc: 'Online admission portal streamlining student applications and document submission for Pearson HND applicants.',
    impact: 'Digitized paper admissions into a structured database pipeline.',
    stack: ['PHP', 'MySQL', 'Bootstrap 5'],
  },
  {
    id: 'kcas-admin',
    name: 'KCAS HND Admin Portal',
    meta: 'Web App · KCAS',
    category: 'software',
    year: '2025–2026',
    desc: 'Role-protected administrative dashboard to review applicants, filter records, and manage admissions.',
    impact: 'Cut manual admission verification time across the admissions office.',
    stack: ['PHP', 'MySQL', 'Role Auth'],
  },
  {
    id: 'kcas-deciders',
    name: 'KCAS Deciders',
    meta: 'Web App · April 2026',
    category: 'software',
    year: 'April 2026',
    desc: 'Automated academic recommendation engine matching student grades and subject combinations to ideal degree tracks.',
    impact: 'Instant accurate degree guidance during student counseling sessions.',
    stack: ['JavaScript', 'PHP', 'Decision Logic'],
  },
  {
    id: 'al-bashir-working',
    name: 'Al-Bashir Group Working',
    meta: 'Internal Software · Toyota Faisalabad Motors',
    category: 'software',
    year: '2026',
    desc: 'Internal operational working tool built during software & AI engineering internship at Toyota Faisalabad Motors.',
    impact: 'Standardized internal staff tracking and daily operational reporting.',
    stack: ['PHP', 'MySQL', 'Internal Tooling'],
  },
  {
    id: 'al-bashir-sales',
    name: 'Al-Bashir Sales',
    meta: 'Internal Software · Toyota Faisalabad Motors',
    category: 'software',
    year: '2026',
    desc: 'Dealership sales tracking and reporting system tailored for Al-Bashir Group automotive workflows.',
    impact: 'Improved visibility across dealership sales metrics and customer status.',
    stack: ['PHP', 'MySQL', 'Reporting'],
  },
  {
    id: 'automotive-crm-sys',
    name: 'Custom Automotive CRM',
    meta: 'CRM · Hyundai D-Ground Appreciated',
    category: 'software',
    year: 'July 2026',
    desc: 'Specialized automotive customer relationship and service tracking software praised by Hyundai D-Ground leadership.',
    impact: 'Formally recognized with a signed Letter of Appreciation (July 15, 2026).',
    stack: ['PHP', 'MySQL', 'JavaScript', 'CRM'],
  },
];

export interface ReviewItem {
  id: string;
  author: string;
  role: string;
  organization: string;
  project: string;
  quote: string;
  rating: number;
  verifiedType: 'Official Letter' | 'Client Review';
  linkedCertId?: string;
}

export const CLIENT_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-hyundai',
    author: 'Muhammad Abubaker Rashid',
    role: 'Proprietor',
    organization: 'Hyundai D-Ground, Faisalabad',
    project: 'Custom Automotive CRM',
    quote:
      "We were highly impressed by the system's intuitive user interface, robust functionality, and its potential to streamline Customer Relation, Customer Service tracking, and overall workflow efficiency.",
    rating: 5,
    verifiedType: 'Official Letter',
    linkedCertId: 'hyundai-appreciation',
  },
  {
    id: 'rev-toyota',
    author: 'Ikhlas Naeem',
    role: 'Manager Human Resources',
    organization: 'Toyota Faisalabad Motors',
    project: 'IT & Software Engineering Internship',
    quote:
      'He demonstrated professionalism, a strong willingness to learn, and the ability to work effectively within a team. Completed his internship with dedication and responsibility.',
    rating: 5,
    verifiedType: 'Official Letter',
    linkedCertId: 'toyota-internship',
  },
  {
    id: 'rev-hs',
    author: 'Hamza Tariq',
    role: 'Founder',
    organization: 'HS Style Collective',
    project: 'Brand Storefront & WhatsApp Flow',
    quote:
      'Shaffan delivered our storefront ahead of schedule with super clean mobile speed. Customer orders directly from Instagram to WhatsApp became effortless from day one.',
    rating: 5,
    verifiedType: 'Client Review',
  },
  {
    id: 'rev-alikamran',
    author: 'Ali Kamran',
    role: 'Creative Director',
    organization: 'Ali Kamran Couture',
    project: 'Couture Brand Website',
    quote:
      'Clean typography, fast loading lookbooks, and zero technical headaches. He handled the custom domain, SSL, and layout polish end to end.',
    rating: 5,
    verifiedType: 'Client Review',
  },
  {
    id: 'rev-nextway',
    author: 'Usman Raza',
    role: 'Managing Partner',
    organization: 'Next Way Travel',
    project: 'Travel Agency Platform',
    quote:
      'Our travel package inquiries doubled after moving off generic templates onto the custom portal Shaffan built. Communication on WhatsApp was quick and reliable.',
    rating: 5,
    verifiedType: 'Client Review',
  },
  {
    id: 'rev-laraib',
    author: 'Zainab Khalid',
    role: 'Owner',
    organization: 'Laraib Fashions',
    project: 'Fashion Storefront & Support',
    quote:
      'Very reasonable pricing and great post-launch support. Every update we requested was implemented accurately the same day.',
    rating: 5,
    verifiedType: 'Client Review',
  },
];

export const SKILL_GROUPS = [
  {
    title: 'AI & Automation',
    items: [
      'Agentic workflows',
      'Claude AI',
      'Google AI Studio',
      'Gemini Function Calling',
      'Prompt engineering',
    ],
  },
  {
    title: 'Web & Backend',
    items: [
      'JavaScript / TypeScript',
      'PHP',
      'MySQL',
      'Node.js & Express',
      'HTML5 / CSS3 & Tailwind',
    ],
  },
  {
    title: 'IT Infrastructure',
    items: [
      'System administration',
      'Network support',
      'Cloud & cPanel hosting',
      'Python PC Bridges',
    ],
  },
];

export interface CertificateItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  meta: string;
  imageUrl: string;
  pdfUrl?: string;
  verifyUrl?: string;
  highlight: boolean;
}

export const CERTIFICATIONS: CertificateItem[] = [
  {
    id: 'toyota-internship',
    title: 'Internship Certificate — Toyota Faisalabad Motors',
    issuer: 'Toyota Faisalabad Motors (IT & HR)',
    date: '25 July 2026',
    meta: 'Software Engineer Intern (1–30 June 2026) · Issued 25 Jul 2026',
    imageUrl: '/assets/certificates/toyota_internship.jpg',
    pdfUrl: '/assets/aistudio/CamScanner_09-17-2026_19.09_78e45197.pdf',
    highlight: true,
  },
  {
    id: 'hyundai-appreciation',
    title: 'Letter of Appreciation — Hyundai D-Ground',
    issuer: 'Hyundai D-Ground, Faisalabad',
    date: '15 July 2026',
    meta: 'Automotive CRM Software Solution · Issued 15 Jul 2026',
    imageUrl: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_12.09.18_PM_3f6bbd08.jpeg',
    highlight: true,
  },
  {
    id: 'google-ai-spec',
    title: 'Google AI Professional Certificate',
    issuer: 'Google via Coursera (7 Courses)',
    date: 'May 4, 2026',
    meta: 'Google via Coursera · 7 courses · May 4, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_Google_AI_Specialization_b54df316.jpeg',
    verifyUrl: 'https://coursera.org/verify/professional-cert/KW7E4FS0PTEO',
    highlight: true,
  },
  {
    id: 'anthropic-claude',
    title: 'AI Automation with Claude',
    issuer: 'Anthropic & AWIT via Coursera',
    date: 'Apr 11, 2026',
    meta: 'Anthropic & AWIT via Coursera · Apr 11, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AWIT_191659f4.jpeg',
    verifyUrl: 'https://coursera.org/verify/RJJWH5ASUMJU',
    highlight: false,
  },
  {
    id: 'google-app-building',
    title: 'AI for App Building',
    issuer: 'Google via Coursera',
    date: 'May 4, 2026',
    meta: 'Google via Coursera · May 4, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_for_App_Building_d12266af.jpeg',
    verifyUrl: 'https://coursera.org/verify/ITED0II0FDCV',
    highlight: false,
  },
  {
    id: 'google-data-analysis',
    title: 'AI for Data Analysis',
    issuer: 'Google via Coursera',
    date: 'Apr 23, 2026',
    meta: 'Google via Coursera · Apr 23, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_for_Data_Analysis_10427c5c.jpeg',
    verifyUrl: 'https://coursera.org/verify/Y0Q7SLAEYTIL',
    highlight: false,
  },
  {
    id: 'google-content-creation',
    title: 'AI for Content Creation',
    issuer: 'Google via Coursera',
    date: 'Apr 22, 2026',
    meta: 'Google via Coursera · Apr 22, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_for_Content_Creation_58d57a9f.jpeg',
    verifyUrl: 'https://coursera.org/verify/3RJ5D9QMF825',
    highlight: false,
  },
  {
    id: 'google-writing',
    title: 'AI for Writing and Communicating',
    issuer: 'Google via Coursera',
    date: 'Apr 21, 2026',
    meta: 'Google via Coursera · Apr 21, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_for_Writing_and_Communicating_c8c0df73.jpeg',
    verifyUrl: 'https://coursera.org/verify/AY3P7HCCHDOR',
    highlight: false,
  },
  {
    id: 'google-research',
    title: 'AI for Research and Insights',
    issuer: 'Google via Coursera',
    date: 'Apr 20, 2026',
    meta: 'Google via Coursera · Apr 20, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_for_Research_and_Insights_20885597.jpeg',
    verifyUrl: 'https://coursera.org/verify/JHTFW7VZ7LQU',
    highlight: false,
  },
  {
    id: 'google-brainstorming',
    title: 'AI for Brainstorming and Planning',
    issuer: 'Google via Coursera',
    date: 'Apr 19, 2026',
    meta: 'Google via Coursera · Apr 19, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_Brainstorming_and_Planning_ad537910.jpeg',
    verifyUrl: 'https://coursera.org/verify/QSU6Y8HLMFEO',
    highlight: false,
  },
  {
    id: 'google-fundamentals',
    title: 'AI Fundamentals',
    issuer: 'Google via Coursera',
    date: 'Apr 19, 2026',
    meta: 'Google via Coursera · Apr 19, 2026',
    imageUrl: '/assets/aistudio/CERTIFICATE_AI_Fundamentals_2cbafa25.jpeg',
    verifyUrl: 'https://coursera.org/verify/5XAJ84K19DXK',
    highlight: false,
  },
];

export const EDUCATION_ITEMS = [
  {
    period: 'Aug 2025 – Jan 2028',
    degree: 'HND in Computing, KCAS (Pearson)',
    detail:
      'Distinctions in Programming, Database Design, Networking, Planning a Computing Project, Professional Practice and Security. Merits in Software Development Lifecycle and Website Design.',
  },
  {
    period: '2023 – 2025',
    degree: 'Intermediate in Computer Science (ICS)',
    detail: 'Roots IVY International School',
  },
  {
    period: '2019 – 2023',
    degree: 'Matriculation in Computer Science',
    detail: 'City High School',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'How fast can you deliver a Business AI Automation or Portfolio?',
    a: 'Personal portfolios are usually delivered in 2–4 days. Complete WhatsApp, Instagram & Facebook Business AI Automation takes 5–10 days depending on your catalog and workflow complexity.',
  },
  {
    q: 'What is included in the Full VERTEXA Pro License (90,000 PKR / $320 USD + Annual)?',
    a: 'You receive the complete multi-agent orchestrator, local Python PC Bridge setup (Windows/Linux), custom system prompts, WhatsApp/Instagram routing, and 1-on-1 live onboarding. Pricing is 90,000 PKR one-time + 40,000 PKR annually (or for international clients: $320 USD one-time + $145 USD annually)—with the first year’s annual fee 100% discounted (free). Contact Shaffan directly at +92 300 0115663.',
  },
  {
    q: 'Do you accept both PKR bank/JazzCash/SadaPay and international USD payments?',
    a: 'Yes. Local Pakistani clients can pay in PKR (90,000 PKR one-time + 40,000 PKR/yr, Year 1 free) via bank transfer or digital wallets, and international clients can pay in USD ($320 USD one-time + $145 USD/yr, Year 1 free).',
  },
  {
    q: 'Can you maintain or upgrade my website after launch?',
    a: 'Yes, ongoing Maintenance & Priority Support is available at $15/month, or you can request single feature upgrades anytime via WhatsApp.',
  },
];
