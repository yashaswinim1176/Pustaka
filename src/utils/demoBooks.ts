import { BookCategory, BookCondition, SharingType } from '../types';

export const EDITORIAL_IMAGES = {
  heroLibrary: '/src/assets/images/hero_pustaka_library_1797345285814.jpg',
  communityHandover: '/src/assets/images/community_book_handover_1797345285258.jpg',
  coverTech: '/src/assets/images/cover_tech_edition_1797345285005.jpg',
  coverLiterature: '/src/assets/images/cover_literature_edition_1797345286586.jpg',
  coverAcademic: '/src/assets/images/cover_academic_edition_1797345287239.jpg',
} as const;

export interface DemoAccountPersona {
  uid: string;
  roleType: 'reader' | 'author';
  fullName: string;
  email: string;
  city: string;
  state: string;
  pincode: string;
  mobileNumber: string;
  tagline: string;
}

export const DEMO_READER_ACCOUNT: DemoAccountPersona = {
  uid: 'demo_reader_ananya',
  roleType: 'reader',
  fullName: 'Ananya Kulkarni',
  email: 'ananya.reader.demo@gmail.com',
  city: 'Bengaluru',
  state: 'Karnataka',
  pincode: '560038',
  mobileNumber: '+91 9845012345',
  tagline: 'Demo Borrower & Reader · Bengaluru, Karnataka',
};

export const DEMO_AUTHORS: DemoAccountPersona[] = [
  {
    uid: 'demo_author_aarav',
    roleType: 'author',
    fullName: 'Aarav Mehta',
    email: 'aarav.mehta.pustaka@gmail.com',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    mobileNumber: '+91 9880123456',
    tagline: 'Tech & Engineering Author · Bengaluru, Karnataka',
  },
  {
    uid: 'demo_author_meenakshi',
    roleType: 'author',
    fullName: 'Dr. Meenakshi Iyer',
    email: 'meenakshi.iyer.books@gmail.com',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600020',
    mobileNumber: '+91 9840123456',
    tagline: 'Academic & CS Mentor · Chennai, Tamil Nadu',
  },
  {
    uid: 'demo_author_raghav',
    roleType: 'author',
    fullName: 'Raghavendra Joshi',
    email: 'raghav.joshi.reads@gmail.com',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411004',
    mobileNumber: '+91 9822123456',
    tagline: 'Fiction & West India Donor · Pune, Maharashtra',
  },
  {
    uid: 'demo_author_anindita',
    roleType: 'author',
    fullName: 'Anindita Sen',
    email: 'anindita.sen.library@gmail.com',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700016',
    mobileNumber: '+91 9830123456',
    tagline: 'Literature & East India Curator · Kolkata, West Bengal',
  },
  {
    uid: 'demo_author_vikram',
    roleType: 'author',
    fullName: 'Vikramaditya Singh',
    email: 'vikram.singh.pustak@gmail.com',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110060',
    mobileNumber: '+91 9811123456',
    tagline: 'Civil Services & North India Donor · New Delhi, Delhi',
  },
  {
    uid: 'demo_author_fatima',
    roleType: 'author',
    fullName: 'Fatima Siddiqui',
    email: 'fatima.siddiqui.edu@gmail.com',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    pincode: '226001',
    mobileNumber: '+91 9839123456',
    tagline: 'Humanities & Exam Coach · Lucknow, Uttar Pradesh',
  },
];

export const DEMO_ACCOUNTS: DemoAccountPersona[] = [DEMO_READER_ACCOUNT, ...DEMO_AUTHORS];

export const DEMO_ACCOUNTS_BY_UID: Record<string, DemoAccountPersona> = Object.fromEntries(
  DEMO_ACCOUNTS.map((acc) => [acc.uid, acc])
);

export interface DemoBookSeed {
  slug: string;
  title: string;
  author: string;
  description: string;
  category: BookCategory;
  condition: BookCondition;
  coverImageUrl: string;
  isbn: string;
  ownerUid: string;
  ownerName: string;
  ownerEmail: string;
  city: string;
  state: string;
  pincode: string;
  sharingType: SharingType;
  defaultBorrowDays: number;
}

/**
 * 24 realistic community sample books distributed across North, South, East, West,
 * Central, and North-East India, owned by realistic Demo Author Gmail personas so
 * readers (including Demo Reader & real Google users) can immediately borrow, claim, or exchange them.
 */
export const DEMO_BOOKS_SEED: DemoBookSeed[] = [
  {
    slug: 'demo_python_crash_course',
    title: 'Python Programming: A Hands-On Introduction',
    author: 'Eric Matthes',
    description:
      'Clear, project-driven guide to Python fundamentals, functions, object-oriented design, data visualization, and web basics. Lightly annotated with helpful margin notes for first-year B.Tech and B.Sc students.',
    category: 'Computer Science & Technology',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
    isbn: '978-1718502703',
    ownerUid: 'demo_author_aarav',
    ownerName: 'Aarav Mehta',
    ownerEmail: 'aarav.mehta.pustaka@gmail.com',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 21,
  },
  {
    slug: 'demo_effective_java',
    title: 'Java Programming & Object-Oriented Practice',
    author: 'Joshua Bloch',
    description:
      'Practical guide to writing clean, maintainable Java applications covering generics, lambdas, concurrency, and design best practices. Ideal for university coursework and placement preparation.',
    category: 'Computer Science & Technology',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
    isbn: '978-0134685991',
    ownerUid: 'demo_author_raghav',
    ownerName: 'Raghavendra Joshi',
    ownerEmail: 'raghav.joshi.reads@gmail.com',
    city: 'Pune',
    state: 'Maharashtra',
    pincode: '411004',
    sharingType: 'Exchange',
    defaultBorrowDays: 21,
  },
  {
    slug: 'demo_dbms_korth',
    title: 'Database System Concepts (7th Edition)',
    author: 'Abraham Silberschatz, Henry F. Korth & S. Sudarshan',
    description:
      'Comprehensive undergraduate textbook on relational databases, SQL, normalization, indexing, query processing, and transaction management. Clean pages with intact binding.',
    category: 'Computer Science & Technology',
    condition: 'Good',
    coverImageUrl: '',
    isbn: '978-0078022159',
    ownerUid: 'demo_author_meenakshi',
    ownerName: 'Dr. Meenakshi Iyer',
    ownerEmail: 'meenakshi.iyer.books@gmail.com',
    city: 'Hyderabad',
    state: 'Telangana',
    pincode: '500032',
    sharingType: 'Donation or Borrowing',
    defaultBorrowDays: 30,
  },
  {
    slug: 'demo_dsa_clrs',
    title: 'Data Structures and Algorithms Made Clear',
    author: 'Narasimha Karumanchi',
    description:
      'Structured problem-solving workbook covering arrays, linked lists, trees, graphs, dynamic programming, and greedy algorithms. Great companion for GATE and campus interviews.',
    category: 'Computer Science & Technology',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
    isbn: '978-8193245279',
    ownerUid: 'demo_author_meenakshi',
    ownerName: 'Dr. Meenakshi Iyer',
    ownerEmail: 'meenakshi.iyer.books@gmail.com',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '600020',
    sharingType: 'Borrowing',
    defaultBorrowDays: 21,
  },
  {
    slug: 'demo_higher_engineering_math',
    title: 'Higher Engineering Mathematics',
    author: 'B. S. Grewal',
    description:
      'Essential reference across linear algebra, differential equations, Laplace transforms, vector calculus, and numerical methods for Indian engineering undergraduates.',
    category: 'Academic Books',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-8193328491',
    ownerUid: 'demo_author_aarav',
    ownerName: 'Aarav Mehta',
    ownerEmail: 'aarav.mehta.pustaka@gmail.com',
    city: 'Mysuru',
    state: 'Karnataka',
    pincode: '570001',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_ncert_physics_compendium',
    title: 'Concepts of Physics — Volume 1 & 2 Set',
    author: 'H. C. Verma',
    description:
      'Complete two-volume set covering mechanics, optics, thermodynamics, and electromagnetism with worked examples. Free to donate to a Class 11/12 or JEE aspirant.',
    category: 'Academic Books',
    condition: 'Acceptable',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-8177091878',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'Kota',
    state: 'Rajasthan',
    pincode: '324005',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_indian_polity_laxmikanth',
    title: 'Indian Polity for Civil Services & State Examinations',
    author: 'M. Laxmikanth',
    description:
      'Well-kept edition covering constitutional framework, parliament, judiciary, federalism, and constitutional bodies for UPSC, KPSC, TNPSC, and MPSC aspirants.',
    category: 'Competitive Examinations',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-9355325341',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110060',
    sharingType: 'Donation or Borrowing',
    defaultBorrowDays: 30,
  },
  {
    slug: 'demo_general_knowledge_handbook',
    title: 'General Knowledge & Indian Heritage Compendium',
    author: 'Manohar Pandey',
    description:
      'Concise handbook of Indian history, geography, economy, ecology, and everyday science suited for SSC, banking, railway, and state public service exams.',
    category: 'Competitive Examinations',
    condition: 'Like New',
    coverImageUrl: '',
    isbn: '978-9327197327',
    ownerUid: 'demo_author_fatima',
    ownerName: 'Fatima Siddiqui',
    ownerEmail: 'fatima.siddiqui.edu@gmail.com',
    city: 'Patna',
    state: 'Bihar',
    pincode: '800001',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_malgudi_days',
    title: 'Malgudi Days',
    author: 'R. K. Narayan',
    description:
      'Timeless collection of thirty-two short stories set in the fictional South Indian town of Malgudi, portraying everyday warmth, wit, and resilience.',
    category: 'Literature',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-8185986173',
    ownerUid: 'demo_author_meenakshi',
    ownerName: 'Dr. Meenakshi Iyer',
    ownerEmail: 'meenakshi.iyer.books@gmail.com',
    city: 'Kochi',
    state: 'Kerala',
    pincode: '682001',
    sharingType: 'Exchange',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_god_of_small_things',
    title: 'Gitanjali & Selected Verse',
    author: 'Rabindranath Tagore',
    description:
      'Clothbound paperback edition of Tagore’s celebrated English prose translations accompanied by brief historical notes on the Bengal literary renaissance.',
    category: 'Literature',
    condition: 'New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-8171676767',
    ownerUid: 'demo_author_anindita',
    ownerName: 'Anindita Sen',
    ownerEmail: 'anindita.sen.library@gmail.com',
    city: 'Kolkata',
    state: 'West Bengal',
    pincode: '700016',
    sharingType: 'Borrowing',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_wings_of_fire',
    title: 'Wings of Fire: An Autobiography',
    author: 'A. P. J. Abdul Kalam with Arun Tiwari',
    description:
      'Inspiring life story tracing Dr. Kalam’s childhood in Rameswaram through India’s space and defence research milestones. Ideal for students and young readers.',
    category: 'Non-Fiction',
    condition: 'Good',
    coverImageUrl: '',
    isbn: '978-8173711466',
    ownerUid: 'demo_author_meenakshi',
    ownerName: 'Dr. Meenakshi Iyer',
    ownerEmail: 'meenakshi.iyer.books@gmail.com',
    city: 'Madurai',
    state: 'Tamil Nadu',
    pincode: '625001',
    sharingType: 'Donation or Borrowing',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_grandmas_bag_of_stories',
    title: "Grandma's Bag of Stories",
    author: 'Sudha Murty',
    description:
      'Heartwarming collection of illustrated folktales and childhood adventures told during summer holidays in Shiggaon. Clean copy suited for readers aged 7 to 12.',
    category: "Children's Books",
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-0143333623',
    ownerUid: 'demo_author_aarav',
    ownerName: 'Aarav Mehta',
    ownerEmail: 'aarav.mehta.pustaka@gmail.com',
    city: 'Hubballi',
    state: 'Karnataka',
    pincode: '580020',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_atomic_habits',
    title: 'Atomic Habits: Tiny Changes, Remarkable Results',
    author: 'James Clear',
    description:
      'Practical framework for building sustainable study routines and breaking unhelpful habits through small, repeatable systems.',
    category: 'Self-Development',
    condition: 'Like New',
    coverImageUrl: '',
    isbn: '978-1847941831',
    ownerUid: 'demo_author_raghav',
    ownerName: 'Raghavendra Joshi',
    ownerEmail: 'raghav.joshi.reads@gmail.com',
    city: 'Ahmedabad',
    state: 'Gujarat',
    pincode: '380009',
    sharingType: 'Exchange',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_train_to_pakistan',
    title: 'The Blue Umbrella & Himalayan Tales',
    author: 'Ruskin Bond',
    description:
      'Gentle novella and hillside stories set in Garhwal celebrating kindness, simplicity, and everyday village life in the Indian mountains.',
    category: 'Fiction',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-8171673407',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pincode: '248001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_discovery_of_india_jaipur',
    title: 'The Discovery of India',
    author: 'Jawaharlal Nehru',
    description:
      'Classic historical and philosophical panorama of India’s civilizational heritage written in 1944. Crisp hardcover copy preserved in Jaipur.',
    category: 'Non-Fiction',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-0143031031',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'Jaipur',
    state: 'Rajasthan',
    pincode: '302001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 21,
  },
  {
    slug: 'demo_godaan_lucknow',
    title: 'Godaan (The Gift of a Cow)',
    author: 'Munshi Premchand',
    description:
      'Celebrated Hindi classic in English translation depicting rural North Indian society, dignity, and human compassion.',
    category: 'Literature',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-8172240806',
    ownerUid: 'demo_author_fatima',
    ownerName: 'Fatima Siddiqui',
    ownerEmail: 'fatima.siddiqui.edu@gmail.com',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    pincode: '226001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_clean_code_chandigarh',
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    description:
      'Well-maintained reference on naming, testing, refactoring, and readable software architecture used by college devs across Chandigarh.',
    category: 'Computer Science & Technology',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
    isbn: '978-0132350884',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'Chandigarh',
    state: 'Chandigarh',
    pincode: '160017',
    sharingType: 'Exchange',
    defaultBorrowDays: 21,
  },
  {
    slug: 'demo_indian_economy_bhopal',
    title: 'Indian Economy for Civil Services & University Courses',
    author: 'Ramesh Singh',
    description:
      'Updated macroeconomics, banking, agriculture, fiscal policy, and NITI Aayog overview ideal for UPSC and MPPSC learners in Bhopal.',
    category: 'Competitive Examinations',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-9355325396',
    ownerUid: 'demo_author_fatima',
    ownerName: 'Fatima Siddiqui',
    ownerEmail: 'fatima.siddiqui.edu@gmail.com',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    pincode: '462001',
    sharingType: 'Donation or Borrowing',
    defaultBorrowDays: 30,
  },
  {
    slug: 'demo_ignited_minds_bhubaneswar',
    title: 'Ignited Minds: Unleashing the Power Within India',
    author: 'A. P. J. Abdul Kalam',
    description:
      'Conversations with young students across India exploring innovation, ethics, and nation-building. Free to claim for school or college readers.',
    category: 'Non-Fiction',
    condition: 'Like New',
    coverImageUrl: '',
    isbn: '978-0143424123',
    ownerUid: 'demo_author_anindita',
    ownerName: 'Anindita Sen',
    ownerEmail: 'anindita.sen.library@gmail.com',
    city: 'Bhubaneswar',
    state: 'Odisha',
    pincode: '751001',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_operating_systems_guwahati',
    title: 'Operating System Concepts (10th Edition)',
    author: 'Abraham Silberschatz & Greg Gagne',
    description:
      'Clean copy covering processes, CPU scheduling, deadlocks, virtual memory, and file systems for North-East engineering students.',
    category: 'Computer Science & Technology',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
    isbn: '978-1119800361',
    ownerUid: 'demo_author_anindita',
    ownerName: 'Anindita Sen',
    ownerEmail: 'anindita.sen.library@gmail.com',
    city: 'Guwahati',
    state: 'Assam',
    pincode: '781001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 30,
  },
  {
    slug: 'demo_shadow_lines_srinagar',
    title: 'The Shadow Lines',
    author: 'Amitav Ghosh',
    description:
      'Sahitya Akademi Award-winning novel weaving memory, borders, and family stories between Dhaka, Kolkata, and London.',
    category: 'Fiction',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-0143066569',
    ownerUid: 'demo_author_fatima',
    ownerName: 'Fatima Siddiqui',
    ownerEmail: 'fatima.siddiqui.edu@gmail.com',
    city: 'Srinagar',
    state: 'Jammu and Kashmir',
    pincode: '190001',
    sharingType: 'Exchange',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_deep_work_shimla',
    title: 'Deep Work: Rules for Focused Success',
    author: 'Cal Newport',
    description:
      'Clear strategies for cultivating distraction-free study sessions and deep analytical reading habits.',
    category: 'Self-Development',
    condition: 'Like New',
    coverImageUrl: '',
    isbn: '978-0349413686',
    ownerUid: 'demo_author_vikram',
    ownerName: 'Vikramaditya Singh',
    ownerEmail: 'vikram.singh.pustak@gmail.com',
    city: 'Shimla',
    state: 'Himachal Pradesh',
    pincode: '171001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 14,
  },
  {
    slug: 'demo_organic_chemistry_ranchi',
    title: 'Organic Chemistry for Science & Engineering Students',
    author: 'R. T. Morrison & R. N. Boyd',
    description:
      'Trusted undergraduate reaction-mechanism reference in sturdy binding. Free donation for B.Sc or entrance exam aspirants in Jharkhand.',
    category: 'Academic Books',
    condition: 'Good',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
    isbn: '978-8131704813',
    ownerUid: 'demo_author_anindita',
    ownerName: 'Anindita Sen',
    ownerEmail: 'anindita.sen.library@gmail.com',
    city: 'Ranchi',
    state: 'Jharkhand',
    pincode: '834001',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
  {
    slug: 'demo_panchatantra_panaji',
    title: 'Illustrated Panchatantra & Indian Folk Tales',
    author: 'Vishnu Sharma (Retold Edition)',
    description:
      'Hardcover collection of classic Indian fables with colourful illustrations for young readers. Shared free of cost in Panaji.',
    category: "Children's Books",
    condition: 'New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-8184950120',
    ownerUid: 'demo_author_raghav',
    ownerName: 'Raghavendra Joshi',
    ownerEmail: 'raghav.joshi.reads@gmail.com',
    city: 'Panaji',
    state: 'Goa',
    pincode: '403001',
    sharingType: 'Free Donation',
    defaultBorrowDays: 0,
  },
];

export const DEMO_READER_STARTER_BOOKS: DemoBookSeed[] = [
  {
    slug: 'demo_reader_karnataka_stories',
    title: 'Ghachar Ghochar',
    author: 'Vivek Shanbhag',
    description:
      'Concise, critically acclaimed contemporary novella set in Bengaluru, offered for a friendly local book exchange.',
    category: 'Fiction',
    condition: 'Like New',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
    isbn: '978-9351775690',
    ownerUid: DEMO_READER_ACCOUNT.uid,
    ownerName: DEMO_READER_ACCOUNT.fullName,
    ownerEmail: DEMO_READER_ACCOUNT.email,
    city: DEMO_READER_ACCOUNT.city,
    state: DEMO_READER_ACCOUNT.state,
    pincode: DEMO_READER_ACCOUNT.pincode,
    sharingType: 'Exchange',
    defaultBorrowDays: 14,
  },
];

export interface ShareBookDemoPreset {
  label: string;
  title: string;
  author: string;
  isbn: string;
  category: BookCategory;
  condition: BookCondition;
  sharingType: SharingType;
  borrowDays: number;
  description: string;
  city: string;
  state: string;
  pincode: string;
  coverImageUrl: string;
}

export const DEMO_SHARE_BOOK_PRESETS: ShareBookDemoPreset[] = [
  {
    label: 'Design of Everyday Things · Bengaluru',
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    isbn: '978-0465050659',
    category: 'Non-Fiction',
    condition: 'Like New',
    sharingType: 'Borrowing',
    borrowDays: 14,
    description:
      'Insightful introduction to human-centered product design, affordances, and usability principles. Clean paperback kept near Indiranagar Metro.',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    coverImageUrl: EDITORIAL_IMAGES.coverAcademic,
  },
  {
    label: 'Introduction to Algorithms · Mumbai',
    title: 'Algorithms Unlocked',
    author: 'Thomas H. Cormen',
    isbn: '978-0262518802',
    category: 'Computer Science & Technology',
    condition: 'Good',
    sharingType: 'Borrowing',
    borrowDays: 21,
    description:
      'Accessible explanation of searching, sorting, graph algorithms, and cryptography for engineering students in Mumbai.',
    city: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    coverImageUrl: EDITORIAL_IMAGES.coverTech,
  },
  {
    label: 'Train to Pakistan · New Delhi',
    title: 'Train to Pakistan',
    author: 'Khushwant Singh',
    isbn: '978-0143065883',
    category: 'Literature',
    condition: 'Like New',
    sharingType: 'Donation or Borrowing',
    borrowDays: 14,
    description:
      'Classic historical novel of 1947 Punjab exploring humanity and resilience in difficult times.',
    city: 'New Delhi',
    state: 'Delhi',
    pincode: '110001',
    coverImageUrl: EDITORIAL_IMAGES.coverLiterature,
  },
];
