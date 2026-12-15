import { BookCategory, BookCondition, SharingType } from '../types';

export const EDITORIAL_IMAGES = {
  heroLibrary: '/src/assets/images/hero_pustaka_library_1797345285814.jpg',
  communityHandover: '/src/assets/images/community_book_handover_1797345285258.jpg',
  coverTech: '/src/assets/images/cover_tech_edition_1797345285005.jpg',
  coverLiterature: '/src/assets/images/cover_literature_edition_1797345286586.jpg',
  coverAcademic: '/src/assets/images/cover_academic_edition_1797345287239.jpg',
} as const;

export interface DemoBookSeed {
  slug: string;
  title: string;
  author: string;
  description: string;
  category: BookCategory;
  condition: BookCondition;
  coverImageUrl: string;
  isbn: string;
  city: string;
  state: string;
  pincode: string;
  sharingType: SharingType;
  defaultBorrowDays: number;
}

/**
 * 14 realistic sample books for development and testing.
 * Always written with `isDemo: true` so demo data is visibly distinguished
 * from real community listings and excluded from Community Impact statistics.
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
    city: 'Dehradun',
    state: 'Uttarakhand',
    pincode: '248001',
    sharingType: 'Borrowing',
    defaultBorrowDays: 14,
  },
];
