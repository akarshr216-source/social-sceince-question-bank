export interface SyllabusChapterEntry {
  id: string;
  number: number;
  subject: 'history' | 'geography' | 'political-science' | 'economics';
  title: string;
  bookTitle: string;
  boardExamEligible: boolean;
  mapWorkOnly?: boolean;
  syllabusStatus:
    | 'Board Exam 2026–27'
    | 'Board Exam (Sub-topics 1–1.3)'
    | 'Periodic Assessment Only'
    | 'Map Work Only (Board Exam)'
    | 'Project Work / Internal Assessment';
  topics: string[];
  excludedTopics: string[];
  forbiddenTopicKeywords: string[];
}

export const SUBJECT_NAMES: Record<SyllabusChapterEntry['subject'], string> = {
  history: 'History',
  geography: 'Geography',
  'political-science': 'Political Science',
  economics: 'Economics',
};

export const EXCLUDED_SYLLABUS_CHAPTERS: SyllabusChapterEntry[] = [
  {
    id: 'hist-4',
    number: 4,
    subject: 'history',
    title: 'The Age of Industrialisation',
    bookTitle: 'India and the Contemporary World II',
    boardExamEligible: false,
    syllabusStatus: 'Periodic Assessment Only',
    topics: [],
    excludedTopics: [
      'Entire Chapter (Proto-Industrialisation, Steam Power, Gomasthas, Early Indian Factories, Swadeshi Ads)',
    ],
    forbiddenTopicKeywords: ['industrialisation', 'proto-industrialisation', 'gomastha', 'spinning jenny', 'jobber'],
  },
  {
    id: 'eco-5',
    number: 5,
    subject: 'economics',
    title: 'Consumer Rights',
    bookTitle: 'Understanding Economic Development',
    boardExamEligible: false,
    syllabusStatus: 'Project Work / Internal Assessment',
    topics: [],
    excludedTopics: [
      'Entire Chapter (Consumer Exploitation, COPRA 1986/2019, Six Consumer Rights, Redressal Commissions, ISI/Agmark/Hallmark)',
    ],
    forbiddenTopicKeywords: ['consumer rights', 'copra', 'national consumers day', 'jago grahak', 'hallmark', 'agmark'],
  },
];

export const SYLLABUS_CHAPTERS: SyllabusChapterEntry[] = [
  {
    id: 'hist-1',
    number: 1,
    subject: 'history',
    title: 'The Rise of Nationalism in Europe',
    bookTitle: 'India and the Contemporary World II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Sorrieu’s Utopian Vision & French Revolution',
      'Napoleonic Code (1804) & Congress of Vienna (1815)',
      'Age of Revolutions (1830–1848) & Romanticism',
      'Unification of Germany & Italy (incl. Strange Case of Britain)',
      'Visualising the Nation: Marianne & Germania',
      'Balkan Crisis & Imperialism',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'hist-2',
    number: 2,
    subject: 'history',
    title: 'Nationalism in India',
    bookTitle: 'India and the Contemporary World II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'First World War, Khilafat & Rowlatt Satyagraha (1919)',
      'Non-Cooperation Movement in Towns, Countryside & Plantations',
      'Salt March & Civil Disobedience Movement (1930)',
      'Poona Pact (1932) & Limits of Civil Disobedience',
      'Sense of Collective Belonging: Bharat Mata, Folklore & Swaraj Flag',
      'Prescribed Map Work: INC Sessions (Calcutta Sept 1920, Nagpur Dec 1920, Madras 1927) & Centres (Champaran, Kheda, Ahmedabad, Amritsar, Dandi)',
    ],
    excludedTopics: ['Chauri Chaura Map Pointing (theory chronology is allowed, map pointing is excluded)'],
    forbiddenTopicKeywords: ['map chauri chaura', 'locate chauri chaura'],
  },
  {
    id: 'hist-3',
    number: 3,
    subject: 'history',
    title: 'The Making of a Global World',
    bookTitle: 'India and the Contemporary World II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam (Sub-topics 1–1.3)',
    topics: [
      '1. The Pre-Modern World',
      '1.1 Silk Routes Link the World',
      '1.2 Food Travels: Spaghetti and Potato',
      '1.3 Conquest, Disease and Trade in the 16th Century',
    ],
    excludedTopics: [
      '2. The Nineteenth Century (1815–1914): Corn Laws, Rinderpest, Indentured Labour (Interdisciplinary Project Only)',
      '3. The Inter-war Economy: Wartime Transformations & Great Depression (Interdisciplinary Project Only)',
      '4. Rebuilding a World Economy: Post-war Era, Bretton Woods, IMF/World Bank, G-77 (Interdisciplinary Project Only)',
    ],
    forbiddenTopicKeywords: [
      'nineteenth century',
      'corn laws',
      'rinderpest',
      'indentured labour',
      'inter-war',
      'interwar',
      'great depression',
      'bretton woods',
      'imf',
      'world bank',
      'g-77',
      'post-war era',
      'henry ford',
      'canal colonies',
      'hosay',
      'chutney music',
    ],
  },
  {
    id: 'hist-5',
    number: 5,
    subject: 'history',
    title: 'Print Culture and the Modern World',
    bookTitle: 'India and the Contemporary World II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Earliest Print in China, Japan & Woodblock Printing',
      'Gutenberg Press & Print Revolution in Europe',
      'Reading Mania, Enlightenment & French Revolution',
      'Print in India, Religious Debates, Women & Poor',
      'Vernacular Press Act (1878) & Censorship',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'geo-1',
    number: 1,
    subject: 'geography',
    title: 'Resources and Development',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Concept & Development of Resources & Sustainable Development',
      'Rio Earth Summit (1992) & Agenda 21',
      'Resource Planning in India & Land Utilisation / Degradation',
      'Major Soil Types (Map Identification): Alluvial, Black, Red & Yellow, Laterite, Arid, Forest & Mountainous',
      'Soil Erosion & Conservation Methods',
    ],
    excludedTopics: ['Deleted NCERT Box Classification of Resources (Biotic/Abiotic, Exhaustibility, Ownership, Status of Development)'],
    forbiddenTopicKeywords: ['potential resource stock reserve'],
  },
  {
    id: 'geo-2',
    number: 2,
    subject: 'geography',
    title: 'Forest and Wildlife Resources',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Biodiversity Conservation & Indian Wildlife (Protection) Act (1972)',
      'Project Tiger (1973) & Reserved / Protected / Unclassed Forests',
      'Community Conservation: Chipko, Beej Bachao Andolan, Bhairodev Dakav Sonchuri',
      'Sacred Groves & Joint Forest Management (JFM)',
    ],
    excludedTopics: ['Deleted NCERT sections on Vanishing Forests statistics and IUCN extinction species tables (Asiatic Cheetah, Pink-headed Duck)'],
    forbiddenTopicKeywords: ['asiatic cheetah', 'pink-headed duck', 'vanishing forests', 'iucn normal vulnerable rare endemic'],
  },
  {
    id: 'geo-3',
    number: 3,
    subject: 'geography',
    title: 'Water Resources',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Water Scarcity & Qualitative/Quantitative Causes',
      'Multi-Purpose River Valley Projects & Ecological Debates',
      'Traditional Rainwater Harvesting: Johads, Khadins, Tankas, Guls/Kuls, Bamboo Drip Irrigation',
      'Jal Jeevan Mission & Prescribed Major Dams Map Work (Salal, Bhakra Nangal, Tehri, Rana Pratap Sagar, Sardar Sarovar, Hirakud, Nagarjuna Sagar, Tungabhadra)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'geo-4',
    number: 4,
    subject: 'geography',
    title: 'Agriculture',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Types of Farming: Primitive Subsistence, Intensive Subsistence, Commercial',
      'Cropping Seasons: Rabi, Kharif, Zaid',
      'Major Food & Non-Food Crops (Rice, Wheat, Millets, Pulses, Sugarcane, Tea, Coffee, Rubber, Cotton, Jute)',
      'Technological & Institutional Reforms & Bhoodan-Gramdan',
      'Prescribed Map Identification: Major Rice/Wheat areas & Largest Producer States',
    ],
    excludedTopics: ['Impact of Globalisation on Agriculture (Deleted from rationalized NCERT)'],
    forbiddenTopicKeywords: ['impact of globalisation on agriculture', 'globalisation on agriculture'],
  },
  {
    id: 'geo-5',
    number: 5,
    subject: 'geography',
    title: 'Minerals and Energy Resources',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Mode of Occurrence & Ferrous/Non-Ferrous Minerals (Iron Ore, Manganese, Bauxite, Copper, Mica)',
      'Conventional Energy: Coal, Petroleum, Natural Gas (HVJ), Thermal & Hydel Power',
      'Non-Conventional Energy: Solar, Wind, Biogas, Geothermal, Tidal, Nuclear',
      'Conservation of Minerals & Prescribed Map Work (Iron Ore Mines, Coal Mines, Oil Fields, Thermal & Nuclear Power Plants)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'geo-6',
    number: 6,
    subject: 'geography',
    title: 'Manufacturing Industries',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Importance of Manufacturing & Industrial Location Factors',
      'Agro-Based Industries: Cotton Textiles, Jute Textiles & Sugar',
      'Mineral-Based Industries: Iron & Steel, Aluminium, Chemical, Fertiliser, Cement, IT & Electronics',
      'Industrial Pollution & Environmental Degradation Control (NTPC ISO 14001)',
      'Prescribed Map Work: Cotton Textiles (5), Iron & Steel Plants (6), Software Technology Parks (8)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'geo-7',
    number: 7,
    subject: 'geography',
    title: 'Lifelines of National Economy',
    bookTitle: 'Contemporary India II',
    boardExamEligible: true,
    mapWorkOnly: true,
    syllabusStatus: 'Map Work Only (Board Exam)',
    topics: [
      'Map Work Only — Major Sea Ports (10): Kandla, Mumbai, Marmagao, New Mangalore, Kochi, Tuticorin, Chennai, Visakhapatnam, Paradip, Haldia',
      'Map Work Only — International Airports (6): Amritsar (Raja Sansi), Delhi (Indira Gandhi), Mumbai (Chhatrapati Shivaji), Chennai (Meenambakkam), Kolkata (Netaji Subhash Chandra Bose), Hyderabad (Rajiv Gandhi)',
    ],
    excludedTopics: [
      'Transport Theory (Roadways, Golden Quadrilateral, Railways, Pipelines, Waterways)',
      'Communication, International Trade & Tourism as a Trade (Interdisciplinary Project Only)',
    ],
    forbiddenTopicKeywords: [
      'golden quadrilateral',
      'super highways',
      'national highways',
      'border roads',
      'atal tunnel',
      'konkan railway',
      'railway gauge',
      'pipelines theory',
      'national waterway',
      'inland waterways',
      'postal network',
      'mass communication',
      'balance of trade',
      'international trade',
      'tourism as a trade',
      'medical tourism',
    ],
  },
  {
    id: 'pol-1',
    number: 1,
    subject: 'political-science',
    title: 'Power-sharing',
    bookTitle: 'Democratic Politics II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Ethnic Composition of Belgium & Accommodation Model',
      'Majoritarianism in Sri Lanka (1956 Act) & Civil War',
      'Prudential & Moral Reasons for Power-Sharing',
      'Forms of Power-Sharing: Horizontal, Vertical, Social Groups, Coalitions',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'pol-2',
    number: 2,
    subject: 'political-science',
    title: 'Federalism',
    bookTitle: 'Democratic Politics II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Key Features of Federalism & Coming Together vs Holding Together Federations',
      'Union, State, Concurrent & Residuary Lists in India',
      'Linguistic States, Language Policy & Centre-State Relations',
      'Decentralisation & 73rd/74th Constitutional Amendments (1992)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'pol-3',
    number: 3,
    subject: 'political-science',
    title: 'Gender, Religion and Caste',
    bookTitle: 'Democratic Politics II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Sexual Division of Labour, Literacy & Women’s Representation (Nari Shakti Vandan Adhiniyam 2023)',
      'Religion, Communalism & Secular State Provisions in India',
      'Caste Inequalities, Caste in Politics & Politics in Caste',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'pol-4',
    number: 4,
    subject: 'political-science',
    title: 'Political Parties',
    bookTitle: 'Democratic Politics II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Necessity & Functions of Political Parties',
      'One-Party, Two-Party & Multi-Party Systems',
      'ECI Recognition Criteria for National Parties (AAP, BSP, BJP, CPI(M), INC, NPP) & State Parties',
      'Challenges to Political Parties & Reforms (Anti-Defection, Affidavit, ECI Orders)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'pol-5',
    number: 5,
    subject: 'political-science',
    title: 'Outcomes of Democracy',
    bookTitle: 'Democratic Politics II',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Accountable, Responsive and Legitimate Government',
      'Economic Growth, Inequality & Poverty Reduction in Democracies',
      'Accommodation of Social Diversity',
      'Dignity and Freedom of Citizens',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'eco-1',
    number: 1,
    subject: 'economics',
    title: 'Development',
    bookTitle: 'Understanding Economic Development',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Different People, Different Developmental Goals & Income vs Non-Material Goals',
      'World Bank Per Capita Income Criterion vs UNDP Human Development Index (HDI)',
      'Infant Mortality Rate (IMR), Literacy Rate, Net Attendance Ratio & BMI',
      'Sustainability of Development & Groundwater Overuse',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'eco-2',
    number: 2,
    subject: 'economics',
    title: 'Sectors of the Indian Economy',
    bookTitle: 'Understanding Economic Development',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Primary, Secondary & Tertiary Sectors and Final Goods / GDP Calculation',
      'Rising Importance of Tertiary Sector & Disguised Unemployment',
      'MGNREGA 2005 & Employment Creation Strategies',
      'Organised vs Unorganised Sector & Public vs Private Sector',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'eco-3',
    number: 3,
    subject: 'economics',
    title: 'Money and Credit',
    bookTitle: 'Understanding Economic Development',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'Barter System, Double Coincidence of Wants & Modern Forms of Money',
      'RBI’s Supervisory Role & Demand Deposits / Cheques',
      'Terms of Credit, Collateral & Debt Trap',
      'Formal vs Informal Credit Sources & Self-Help Groups (SHGs)',
    ],
    excludedTopics: [],
    forbiddenTopicKeywords: [],
  },
  {
    id: 'eco-4',
    number: 4,
    subject: 'economics',
    title: 'Globalisation and the Indian Economy',
    bookTitle: 'Understanding Economic Development',
    boardExamEligible: true,
    syllabusStatus: 'Board Exam 2026–27',
    topics: [
      'What is Globalisation? (Rapid integration/interconnection between countries)',
      'Factors Enabling Globalisation: Technology (Transportation & ICT)',
      'Factors Enabling Globalisation: Liberalisation of Foreign Trade & Foreign Investment Policy (Trade Barriers & 1991 Reforms)',
    ],
    excludedTopics: [
      'Production Across the Countries & MNC Interlinking Case Studies (Interdisciplinary Project Only)',
      'Chinese Toys in India, SEZs & Flexibility in Labour Laws (Interdisciplinary Project Only)',
      'World Trade Organisation (WTO) & Struggle for a Fair Globalisation (Interdisciplinary Project Only)',
    ],
    forbiddenTopicKeywords: [
      'production across',
      'chinese toys',
      'world trade organisation',
      'world trade organization',
      'wto',
      'fair globalisation',
      'struggle for a fair',
      'special economic zone',
      'sez',
      'labour laws flexibility',
      'cargill',
      'parakh foods',
      'ford motors',
    ],
  },
];

export const ALL_SYLLABUS_CHAPTERS: SyllabusChapterEntry[] = [
  ...SYLLABUS_CHAPTERS,
  ...EXCLUDED_SYLLABUS_CHAPTERS,
];

export const PRESCRIBED_MAP_REFERENCE = `
Prescribed CBSE Class 10 Board Exam Map Items (2026–27, Official Code 087):
- History (Ch 2 Nationalism in India · 2M): INC Sessions (Calcutta Sept 1920, Nagpur Dec 1920, Madras 1927); Satyagraha Centres (Champaran, Kheda, Ahmedabad, Amritsar, Dandi). [Chauri Chaura is NOT in map pointing]
- Geography Ch 1 (Identify only): Major Soil Types (Alluvial, Black, Red & Yellow, Laterite, Arid, Forest & Mountainous).
- Geography Dams (Ch 3 · Locate & Label): Salal, Bhakra Nangal, Tehri, Rana Pratap Sagar, Sardar Sarovar, Hirakud, Nagarjuna Sagar, Tungabhadra.
- Geography Agriculture (Ch 4 · Identify): Major areas of Rice & Wheat; Largest producer states of Sugarcane, Tea, Coffee, Rubber, Cotton, Jute.
- Geography Minerals & Energy (Ch 5):
  • Identify Iron Ore Mines: Mayurbhanj, Durg, Bailadila, Bellary, Kudremukh.
  • Identify Coal Mines: Raniganj, Bokaro, Talcher, Neyveli.
  • Identify Oil Fields: Digboi, Naharkatia, Mumbai High, Bassien, Kalol, Ankaleshwar.
  • Locate & Label Thermal Power Plants: Namrup, Singrauli, Ramagundam.
  • Locate & Label Nuclear Power Plants: Narora, Kakrapar, Tarapur, Kalpakkam.
- Geography Manufacturing Industries (Ch 6 · Locate & Label):
  • Cotton Textile Industries: Mumbai, Indore, Surat, Kanpur, Coimbatore.
  • Iron & Steel Plants: Durgapur, Bokaro, Jamshedpur, Bhilai, Vijayanagar, Salem.
  • Software Technology Parks: Noida, Gandhinagar, Mumbai, Pune, Hyderabad, Bengaluru, Chennai, Thiruvananthapuram.
- Geography Lifelines of National Economy (Ch 7 · Locate & Label ONLY):
  • Major Sea Ports (10): Kandla (Deendayal), Mumbai, Marmagao, New Mangalore, Kochi, Tuticorin, Chennai, Visakhapatnam, Paradip, Haldia.
  • International Airports (6): Amritsar (Raja Sansi - Sri Guru Ram Dass Jee), Delhi (Indira Gandhi), Mumbai (Chhatrapati Shivaji), Chennai (Meenambakkam), Kolkata (Netaji Subhash Chandra Bose), Hyderabad (Rajiv Gandhi).
`;
