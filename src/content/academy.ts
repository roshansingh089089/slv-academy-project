/** Content transcribed from the approved November 2026 prototype. */
export const academy = {
  name: 'SLV Academy',
  tagline: 'Concepts first. Confidence always.',
  admissionsYear: '2027–28',
  phoneDisplay: '082109 97726',
  phoneHref: 'tel:+918210997726',
  whatsappHref: 'https://wa.me/918210997726',
  mapsHref: 'https://www.google.com/maps/search/?api=1&query=SLV%20Academy%20Jayanagar%204th%20Block%20Bengaluru',
  navigation: [
    { label: 'Programmes', href: '#programmes' },
    { label: 'Learning modes', href: '#learning' },
    { label: 'Faculty', href: '#faculty' },
    { label: 'Reviews', href: '#reviews' },
    { label: 'Contact', href: '#contact' },
  ],
  programmes: [
    { symbol: 'x²', title: 'Class 7–10', description: 'Maths and Science • Build a strong foundation and prepare confidently for boards.' },
    { symbol: 'π', title: 'Class 11–12', description: 'Physics, Maths and online Chemistry • Concept clarity and exam-oriented practice.' },
    { symbol: '⚛', title: 'JEE preparation', description: 'Strengthen problem solving and core concepts in Physics and Mathematics.' },
    { symbol: '✚', title: 'NEET preparation', description: 'Explore available subject coaching and a study plan for your medical entrance goals.' },
  ],
  grades: [7, 8, 9, 10, 11, 12],
  modes: [
    { symbol: '⌂', title: 'Offline classroom', description: 'Join us at our Jayanagar 4th Block centre in Bengaluru.', benefits: ['Small, focused batches', 'Face-to-face interaction and doubt clearing', 'Regular practice and personal guidance'], mode: 'Offline', action: 'Visit the academy' },
    { symbol: '▣', title: 'Live online coaching', description: 'Interactive classes from the comfort of home.', benefits: ['Live, teacher-led learning', 'Concept explanations and problem solving', 'Connect with experienced subject teachers'], mode: 'Online', action: 'Try an online demo' },
  ],
  approach: [
    { title: 'Clear explanations', description: 'Break difficult topics into simple ideas, examples and practical questions.' },
    { title: 'Personal attention', description: 'Smaller groups make it easier to ask questions and work through learning gaps.' },
    { title: 'Consistent practice', description: 'Strengthen learning through revision, problem solving and targeted feedback.' },
  ],
  faculty: { name: 'Rashmikar Roy sir', description: 'Helping students develop a stronger understanding of Mathematics and Physics. He teaches online classes, enabling students beyond Jayanagar to learn from the same teacher.', subjects: ['Mathematics', 'Physics', 'Class 10–12'], quote: "A reviewer described Rashmikar Roy sir's online tuition as an exceptional experience." },
  rating: { score: '4.9', count: '68 Google reviews', provenance: 'Rating and review count from the academy’s supplied November 2026 reference.' },
  reviews: [
    { label: '✦ GOOGLE REVIEW', title: '', body: '“The best coaching academy in Bangalore. Real guidance to maximize your potential and marks.”', name: 'Aakash', source: 'Google review · excerpt', initial: 'A', featured: true },
    { label: 'Conceptual learning', title: 'Concepts first, then marks.', body: 'Abhishek enrolled his son in Class 12, who went on to score very good marks. He describes SLV as one of the best for conceptual learning.', name: 'Abhishek', source: 'Parent review · summary', initial: 'A' },
    { label: 'Classroom atmosphere', title: 'A motivating place to learn.', body: 'A student review describes a disciplined, motivating and student-friendly learning environment.', name: 'Student review', source: 'Google review · summary', initial: 'S' },
    { label: 'Online teaching', title: 'Exceptional online tuition.', body: "Another reviewer calls Rashmikar Roy sir's online tuition an exceptional experience.", name: 'Online tuition review', source: 'Google review · summary', initial: 'R' },
  ],
  steps: [
    { title: 'Free demo', description: 'Experience a class and see how we teach.' },
    { title: 'Discuss your learning goals', description: 'Tell our team your class, board, subjects and preferred mode.' },
    { title: 'Choose your batch', description: 'Confirm the suitable schedule and admission details with the academy.' },
  ],
  faqs: [
    { question: 'Do you offer both online and offline classes?', answer: 'Yes. Online classes are available, and our offline centre is in Jayanagar 4th Block, Bengaluru.' },
    { question: 'Which boards and classes do you support?', answer: 'We offer coaching for Classes 7–12 across CBSE, ICSE, ISC and Karnataka boards. Please enquire about individual subjects and batch availability.' },
    { question: 'How do I book a free demo?', answer: 'Choose Book Free Demo, select your programme and preferred learning mode, and provide contact details. On the live academy website, our team will confirm your slot.' },
    { question: 'What about JEE and NEET preparation?', answer: 'Enquire about current subjects, batch availability and learning plans before confirming admission.' },
  ],
  courseOptions: ['Class 7–10', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11–12', 'Class 11', 'Class 12', 'JEE preparation', 'NEET preparation'],
} as const;

export type LearningMode = 'Online' | 'Offline';
export type BookingDefaults = { course?: string; mode?: LearningMode };
