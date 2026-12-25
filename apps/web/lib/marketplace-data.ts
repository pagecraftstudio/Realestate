/**
 * Development / Preview Adapter for the Public ABLAJ Marketplace.
 *
 * IMPORTANT: Replace these read functions with calls to the real public
 * backend API contracts (`17.1` Public Discovery & `17.5` Media URLs) once
 * implemented by the backend workflow.
 *
 * Visibility invariant: `getPublishedListings()` and all lookup helpers filter
 * strictly to `status === 'PUBLISHED'`. Draft, pending, rejected, suspended,
 * and archived records are NEVER exposed through public helpers.
 */
import type {
  MarketplaceSearchParams,
  MarketplaceSearchResult,
  PublicListing,
  PublicOrganizationProfile,
  PublicProject,
} from '@/lib/types-public-marketplace'

const PREVIEW_ORGANIZATIONS: PublicOrganizationProfile[] = [
  {
    slug: 'prestige-developments',
    nameEn: 'Prestige Developments',
    nameAr: 'بريستيج للتطوير العقاري',
    taglineEn: 'Waterfront residences & architectural communities across Dubai and Abu Dhabi.',
    taglineAr: 'مجتمعات سكنية معمارية وواجهات مائية في دبي وأبوظبي.',
    descriptionEn:
      'Prestige Developments designs and delivers turnkey residential towers, coastal penthouses, and courtyard townhouses with an emphasis on natural stone, daylight, and long-term asset stewardship.',
    descriptionAr:
      'تُصمّم وتُطوّر بريستيج أبراجاً سكنية جاهزة وبنتهاوس ساحلية ومنازل تاون هاوس مع التركيز على الحجر الطبيعي والإضاءة الطبيعية واستدامة القيمة العقارية.',
    coverImage: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
    operatingCities: ['Dubai', 'Abu Dhabi', 'New Cairo'],
    isTrusted: true,
    publicEmail: 'inquiries@prestige-dev.example',
    publicPhone: '+971 4 800 7737',
    establishedYear: 2014,
  },
  {
    slug: 'al-amlak-urban',
    nameEn: 'Al-Amlak Urban Living',
    nameAr: 'الأملاك للمعيشة الحضرية',
    taglineEn: 'Integrated gated neighborhoods crafted for families in New Cairo & Sheikh Zayed.',
    taglineAr: 'أحياء سكنية متكاملة مصممة للعائلات في القاهرة الجديدة والشيخ زايد.',
    descriptionEn:
      'Al-Amlak Urban Living develops walkable, park-centered residential communities with modern floorplans, underground parking, and transparent delivery schedules.',
    descriptionAr:
      'تُطوّر الأملاك مجتمعات سكنية هادئة تتمحور حول الحدائق والممرات الخضراء مع مخططات عصرية ومواقف سيارات تحت الأرض وجداول تسليم واضحة.',
    coverImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
    operatingCities: ['New Cairo', 'Sheikh Zayed'],
    isTrusted: false,
    publicEmail: 'sales@alamlak-urban.example',
    publicPhone: '+20 2 2610 4420',
    establishedYear: 2017,
  },
  {
    slug: 'nile-horizon',
    nameEn: 'Nile Horizon Estates',
    nameAr: 'نايل هورايزون العقارية',
    taglineEn: 'Coastal villas and architectural retreats along the Mediterranean North Coast.',
    taglineAr: 'فيلات ساحلية ومنتجعات معمارية على ساحل البحر المتوسط.',
    descriptionEn:
      'Nile Horizon curates low-density seaside homes and boutique resort residences designed for year-round coastal living and long-term capital preservation.',
    descriptionAr:
      'تختص نايل هورايزون بتطوير منازل ساحلية منخفضة الكثافة ومساكن منتجعات هادئة مصممة للمعيشة طوال العام والحفاظ على القيمة الاستثمارية.',
    coverImage: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
    operatingCities: ['North Coast', 'El Gouna'],
    isTrusted: false,
    publicEmail: 'hello@nilehorizon.example',
    publicPhone: '+20 100 554 9102',
    establishedYear: 2019,
  },
  {
    slug: 'riyadh-crest',
    nameEn: 'Riyadh Crest Properties',
    nameAr: 'قمم الرياض العقارية',
    taglineEn: 'Grade-A corporate suites and modern residences across northern Riyadh.',
    taglineAr: 'مكاتب تنفيذية فئة A ووحدات سكنية حديثة في شمال الرياض.',
    descriptionEn:
      'Riyadh Crest Properties delivers high-specification commercial offices and urban residences strategically positioned along Riyadh’s primary business corridors.',
    descriptionAr:
      'تُقدّم قمم الرياض مكاتب تجارية عالية المواصفات ووحدات سكنية حضرية في مواقع استراتيجية على محاور الأعمال الرئيسية بشمال الرياض.',
    coverImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
    operatingCities: ['Riyadh'],
    isTrusted: false,
    publicEmail: 'desk@riyadhcrest.example',
    publicPhone: '+966 11 490 8821',
    establishedYear: 2016,
  },
]

const PREVIEW_PROJECTS: PublicProject[] = [
  {
    slug: 'marina-bay-tower',
    nameEn: 'Marina Bay Tower',
    nameAr: 'برج مارينا باي',
    summaryEn: 'Sculptural waterfront tower offering panoramic sky residences in Dubai Marina.',
    summaryAr: 'برج سكني معماري على الواجهة المائية يوفر إطلالات بانورامية في دبي مارينا.',
    descriptionEn:
      'Positioned directly on the marina promenade, Marina Bay Tower pairs floor-to-ceiling low-iron glazing with travertine lobbies, private lift access, and resort-caliber wellness decks.',
    descriptionAr:
      'يقع برج مارينا باي مباشرة على ممشى المارينا ويجمع بين الواجهات الزجاجية الممتدة والبهو المكسو بالحجر الطبيعي والمصاعد الخاصة ومرافق العافية.',
    city: 'Dubai',
    cityAr: 'دبي',
    district: 'Dubai Marina',
    districtAr: 'دبي مارينا',
    organizationSlug: 'prestige-developments',
    coverImage: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
    ],
    handoverQuarter: 'Q4 2026',
    amenitiesEn: ['Private marina berth access', '25m infinity pool', '24/7 concierge', 'Resident wellness lounge', 'EV underground charging'],
    amenitiesAr: ['وصول مباشر لممشى المارينا', 'مسبح إنفينيتي بطول 25 م', 'خدمة كونسيرج 24/7', 'صالة عافية للسكان', 'شحن مركبات كهربائية'],
    isFeatured: true,
  },
  {
    slug: 'saadiyat-courtyard-homes',
    nameEn: 'Saadiyat Courtyard Homes',
    nameAr: 'منازل فناء السعديات',
    summaryEn: 'Limestone-clad townhouses surrounding shaded botanical courtyards in Abu Dhabi.',
    summaryAr: 'منازل تاون هاوس مكسوة بالحجر الجيري تحيط بأفنية خضراء مظللة في أبوظبي.',
    descriptionEn:
      'Designed around passive cooling principles, Saadiyat Courtyard Homes sit minutes from Abu Dhabi’s Cultural District and feature generous family terraces and quiet landscaped lanes.',
    descriptionAr:
      'صُمّمت منازل فناء السعديات وفق مبادئ التبريد الطبيعي على بُعد دقائق من المنطقة الثقافية في أبوظبي مع تراسات عائلية واسعة وممرات مشاة هادئة.',
    city: 'Abu Dhabi',
    cityAr: 'أبوظبي',
    district: 'Saadiyat Island',
    districtAr: 'جزيرة السعديات',
    organizationSlug: 'prestige-developments',
    coverImage: 'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80',
    ],
    handoverQuarter: 'Q2 2027',
    amenitiesEn: ['Shaded courtyard gardens', 'Smart climate systems', 'Cycling track', 'Private parking bays', 'Community clubhouse'],
    amenitiesAr: ['أفنية وحدائق مظللة', 'أنظمة تكييف ذكية', 'مسارات دراجات', 'مواقف سيارات خاصة', 'نادي اجتماعي للمجتمع'],
    isFeatured: true,
  },
  {
    slug: 'palm-vista-residence',
    nameEn: 'Palm Vista Residence',
    nameAr: 'بالم فيستا ريزيدنس',
    summaryEn: 'Low-rise lagoon apartments in the heart of New Cairo’s Fifth Settlement.',
    summaryAr: 'شقق سكنية منخفضة الارتفاع مطلة على البحيرات في التجمع الخامس بالقاهرة الجديدة.',
    descriptionEn:
      'Palm Vista Residence blends tranquil water features with contemporary apartments designed for bright cross-ventilation, quiet bedroom wings, and seamless indoor-outdoor terraces.',
    descriptionAr:
      'يمزج بالم فيستا بين المسطحات المائية الهادئة والشقق العصرية المصممة للتهوية الطبيعية وفصل أجنحة النوم والتراسات الواسعة.',
    city: 'New Cairo',
    cityAr: 'القاهرة الجديدة',
    district: 'Fifth Settlement',
    districtAr: 'التجمع الخامس',
    organizationSlug: 'al-amlak-urban',
    coverImage: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
    ],
    handoverQuarter: 'Q4 2027',
    amenitiesEn: ['Central swimmable lagoon', 'Underground parking', 'Kids play parks', '24-hour gated security', 'Retail promenade'],
    amenitiesAr: ['بحيرة مركزية صالحة للسباحة', 'مواقف تحت الأرض', 'حدائق ألعاب للأطفال', 'أمن وبوابات 24 ساعة', 'ممشى تجاري'],
    isFeatured: true,
  },
  {
    slug: 'cove-sanctuary-villas',
    nameEn: 'Cove Sanctuary Villas',
    nameAr: 'فيلات كوف سانكتشواري',
    summaryEn: 'Private coastal sanctuary villas overlooking turquoise waters in Ras El Hekma.',
    summaryAr: 'فيلات ساحلية خاصة مطلة على المياه الفيروزية في رأس الحكمة.',
    descriptionEn:
      'Each standalone villa sits on an elevated coastal terrace ensuring unobstructed sea views, breezy pergolas, and direct walking paths to the shoreline boardwalk.',
    descriptionAr:
      'تقع كل فيلا مستقلة على مصطبة ساحلية مرتفعة لضمان إطلالة بحرية مفتوحة وبرجولات مظللة وممرات مشاة مباشرة إلى الشاطئ.',
    city: 'North Coast',
    cityAr: 'الساحل الشمالي',
    district: 'Ras El Hekma',
    districtAr: 'رأس الحكمة',
    organizationSlug: 'nile-horizon',
    coverImage: 'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
    ],
    handoverQuarter: 'Q3 2027',
    amenitiesEn: ['Private beach club', 'Landscaped garden plots', 'Private plunge pools', 'Coastal boardwalk', 'Golf cart mobility'],
    amenitiesAr: ['نادي شاطئي خاص', 'حدائق خاصة منسقة', 'مسابح خاصة', 'ممشى ساحلي', 'تنقل بعربات الجولف'],
    isFeatured: false,
  },
]

const PREVIEW_LISTINGS: PublicListing[] = [
  {
    id: 'pub-1001',
    slug: 'full-floor-sky-penthouse-dubai-marina',
    status: 'PUBLISHED',
    transactionType: 'BUY',
    propertyType: 'PENTHOUSE',
    titleEn: 'Full-Floor Sky Penthouse with Panoramic Marina Deck',
    titleAr: 'بنتهاوس طابق كامل بإطلالة بانورامية على المارينا',
    descriptionEn:
      'Turnkey full-floor penthouse crafted in natural travertine and smoked walnut, featuring a double-height reception salon, private elevator foyer, chef’s show kitchen, and a 360-degree sunset terrace overlooking Dubai Marina.',
    descriptionAr:
      'بنتهاوس جاهز على طابق كامل مصمم بالحجر الطبيعي والخشب المدخن، يضم صالة استقبال بارتفاع مزدوج وبهو مصعد خاص ومطبخ عرض وتراس بانورامي بزاوية 360 درجة يطل على دبي مارينا.',
    city: 'Dubai',
    cityAr: 'دبي',
    district: 'Dubai Marina',
    districtAr: 'دبي مارينا',
    projectSlug: 'marina-bay-tower',
    organizationSlug: 'prestige-developments',
    price: 11800000,
    currency: 'AED',
    areaSqm: 445,
    bedrooms: 4,
    bathrooms: 5,
    parkingSpaces: 3,
    finishingEn: 'Fully Finished (Travertine & Walnut)',
    finishingAr: 'تشطيب كامل فاخر',
    handoverEn: 'Ready to Move',
    handoverAr: 'جاهز للسكن',
    amenitiesEn: ['Private Elevator', '360° Terrace', 'Smart Home', 'Concierge 24/7', 'Infinity Pool', 'Maids Suite'],
    amenitiesAr: ['مصعد خاص', 'تراس بانورامي', 'منزل ذكي', 'كونسيرج 24/7', 'مسبح إنفينيتي', 'غرفة مربية'],
    images: [
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: true,
    publishedAt: '2026-12-10T09:05:00Z',
  },
  {
    id: 'pub-1002',
    slug: 'architectural-3br-townhouse-saadiyat-island',
    status: 'PUBLISHED',
    transactionType: 'BUY',
    propertyType: 'TOWNHOUSE',
    titleEn: 'Architectural 3BR Townhouse near Cultural District',
    titleAr: 'تاون هاوس معماري 3 غرف نوم قرب المنطقة الثقافية',
    descriptionEn:
      'Sunlit limestone townhouse tucked beside Saadiyat’s shaded courtyard garden. Includes open-plan dining, ground-floor guest room, shaded outdoor lounge, and two covered EV-ready bays.',
    descriptionAr:
      'تاون هاوس مشرق من الحجر الجيري بجوار الأفنية المظللة في السعديات. يضم صالة طعام مفتوحة وغرفة ضيوف أرضية وجلسة خارجية مظللة وموقفين مغطيين مجهزين للشحن الكهربائي.',
    city: 'Abu Dhabi',
    cityAr: 'أبوظبي',
    district: 'Saadiyat Island',
    districtAr: 'جزيرة السعديات',
    projectSlug: 'saadiyat-courtyard-homes',
    organizationSlug: 'prestige-developments',
    price: 5900000,
    currency: 'AED',
    areaSqm: 285,
    bedrooms: 3,
    bathrooms: 4,
    parkingSpaces: 2,
    finishingEn: 'Super Lux',
    finishingAr: 'سوبر لوكس',
    handoverEn: 'Q2 2027',
    handoverAr: 'الربع الثاني 2027',
    amenitiesEn: ['Private Courtyard', 'EV Charging', 'Smart Climate', 'Cycling Track', 'Covered Parking'],
    amenitiesAr: ['فناء خاص', 'شحن كهربائي', 'تكييف ذكي', 'مسار دراجات', 'موقف مغطى'],
    images: [
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: true,
    publishedAt: '2026-12-08T10:15:00Z',
  },
  {
    id: 'pub-1003',
    slug: 'corner-3br-lagoon-apartment-new-cairo',
    status: 'PUBLISHED',
    transactionType: 'BUY',
    propertyType: 'APARTMENT',
    titleEn: 'Corner 3BR Apartment Overlooking Central Lagoon',
    titleAr: 'شقة ناصية 3 غرف نوم مطلة على البحيرة المركزية',
    descriptionEn:
      'Well-proportioned corner residence with wide wrap-around terrace, bright dual-aspect living room, en-suite primary bedroom, and direct elevator access to subterranean parking.',
    descriptionAr:
      'شقة ناصية متوازنة بتراس واسع وغرفة معيشة مشرقة بواجهتين وجناح نوم رئيسي بحمام خاص ووصول مباشر بالمصعد لمواقف السيارات.',
    city: 'New Cairo',
    cityAr: 'القاهرة الجديدة',
    district: 'Fifth Settlement',
    districtAr: 'التجمع الخامس',
    projectSlug: 'palm-vista-residence',
    organizationSlug: 'al-amlak-urban',
    price: 8450000,
    currency: 'EGP',
    areaSqm: 192,
    bedrooms: 3,
    bathrooms: 3,
    parkingSpaces: 1,
    finishingEn: 'Semi-Finished',
    finishingAr: 'نصف تشطيب',
    handoverEn: 'Q4 2027',
    handoverAr: 'الربع الرابع 2027',
    amenitiesEn: ['Lagoon View', 'Underground Parking', 'Gated Security', 'Walkable Parks', 'Clubhouse'],
    amenitiesAr: ['إطلالة على البحيرة', 'موقف تحت الأرض', 'أمن وبوابات', 'حدائق للمشي', 'نادي اجتماعي'],
    images: [
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: true,
    publishedAt: '2026-12-12T12:00:00Z',
  },
  {
    id: 'pub-1004',
    slug: 'standalone-sea-view-villa-ras-el-hekma',
    status: 'PUBLISHED',
    transactionType: 'BUY',
    propertyType: 'VILLA',
    titleEn: 'Standalone Sea-View Villa with Private Pool',
    titleAr: 'فيلا مستقلة مطلة على البحر مع مسبح خاص',
    descriptionEn:
      'Elevated coastal villa positioned on a 520 sqm landscaped plot, offering four en-suite bedrooms, shaded dining pergola, private lap pool, and effortless access to the beach club.',
    descriptionAr:
      'فيلا ساحلية مرتفعة على قطعة أرض بمساحة 520 م²، تضم 4 غرف نوم بحمامات خاصة وبرجولا طعام مظللة ومسبح خاص ووصول سهل للنادي الشاطئي.',
    city: 'North Coast',
    cityAr: 'الساحل الشمالي',
    district: 'Ras El Hekma',
    districtAr: 'رأس الحكمة',
    projectSlug: 'cove-sanctuary-villas',
    organizationSlug: 'nile-horizon',
    price: 29500000,
    currency: 'EGP',
    areaSqm: 340,
    bedrooms: 4,
    bathrooms: 5,
    parkingSpaces: 2,
    finishingEn: 'Fully Finished (Coastal Palette)',
    finishingAr: 'تشطيب كامل ساحلي',
    handoverEn: 'Q3 2027',
    handoverAr: 'الربع الثالث 2027',
    amenitiesEn: ['Private Pool', 'Sea View', 'Beach Club Access', 'Landscaped Garden', 'Pergola Terrace'],
    amenitiesAr: ['مسبح خاص', 'إطلالة بحرية', 'نادي شاطئي', 'حديقة منسقة', 'تراس برجولا'],
    images: [
      'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: true,
    publishedAt: '2026-12-14T15:30:00Z',
  },
  {
    id: 'pub-1005',
    slug: 'duplex-garden-loft-sheikh-zayed',
    status: 'PUBLISHED',
    transactionType: 'BUY',
    propertyType: 'DUPLEX',
    titleEn: 'Garden Duplex Loft with Double-Height Living Room',
    titleAr: 'دوبلكس بحديقة خاصة وغرفة معيشة بارتفاع مزدوج',
    descriptionEn:
      'Ground-and-first duplex opening directly onto a private hedged garden. Features soaring 5.6m living volume, upper family mezzanine, and serene neighborhood views.',
    descriptionAr:
      'دوبلكس أرضي وأول يفتح مباشرة على حديقة خاصة محاطة بالخضرة، يتميز بغرفة معيشة بارتفاع 5.6 م وميزانين عائلي وإطلالات هادئة.',
    city: 'Sheikh Zayed',
    cityAr: 'الشيخ زايد',
    district: 'Beverly Hills Axis',
    districtAr: 'محور بيفرلي هيلز',
    organizationSlug: 'al-amlak-urban',
    price: 11200000,
    currency: 'EGP',
    areaSqm: 255,
    bedrooms: 3,
    bathrooms: 4,
    parkingSpaces: 2,
    finishingEn: 'Core & Shell',
    finishingAr: 'بدون تشطيب',
    handoverEn: 'Q1 2027',
    handoverAr: 'الربع الأول 2027',
    amenitiesEn: ['Private Garden', 'Double-Height Living', 'Gated Community', 'Underground Parking'],
    amenitiesAr: ['حديقة خاصة', 'معيشة بارتفاع مزدوج', 'كمبوند مغلق', 'موقف تحت الأرض'],
    images: [
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: false,
    publishedAt: '2026-12-16T11:20:00Z',
  },
  {
    id: 'pub-1006',
    slug: 'executive-grade-a-office-riyadh',
    status: 'PUBLISHED',
    transactionType: 'RENT',
    propertyType: 'OFFICE',
    titleEn: 'Executive Grade-A Office Suite — Northern Riyadh',
    titleAr: 'مكتب تنفيذي فئة A — شمال الرياض',
    descriptionEn:
      'Turnkey corporate headquarters suite with acoustic glass meeting room, high-density fiber backbone, executive pantry, and four reserved basement parking bays along King Fahd corridor.',
    descriptionAr:
      'مكتب مؤسسي جاهز يضم غرفة اجتماعات زجاجية عازلة للصوت وبنية ألياف بصرية ومطبخ ضيافة وأربعة مواقف سيارات محجوزة على طريق الملك فهد.',
    city: 'Riyadh',
    cityAr: 'الرياض',
    district: 'Al Olaya',
    districtAr: 'العليا',
    organizationSlug: 'riyadh-crest',
    price: 285000,
    currency: 'SAR',
    areaSqm: 180,
    bedrooms: 0,
    bathrooms: 2,
    parkingSpaces: 4,
    finishingEn: 'Fitted Grade-A',
    finishingAr: 'تشطيب مكتبي فئة A',
    handoverEn: 'Immediate Lease',
    handoverAr: 'تأجير فوري',
    amenitiesEn: ['Fiber Backbone', 'Acoustic Meeting Room', '4 Reserved Bays', 'Reception Lobby', '24/7 Access'],
    amenitiesAr: ['ألياف بصرية', 'غرفة اجتماعات عازلة', '4 مواقف محجوزة', 'بهو استقبال', 'دخول 24/7'],
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: false,
    publishedAt: '2026-12-18T08:40:00Z',
  },
  {
    id: 'pub-1007',
    slug: 'marina-2br-waterfront-residence-dubai',
    status: 'PUBLISHED',
    transactionType: 'RENT',
    propertyType: 'APARTMENT',
    titleEn: 'Bright 2BR Waterfront Residence in Dubai Marina',
    titleAr: 'شقة مشرقة 2 غرفة نوم على الواجهة المائية بدبي مارينا',
    descriptionEn:
      'Contemporary high-floor residence bathed in afternoon light with unobstructed marina channel views, integrated kitchen appliances, and immediate proximity to the tram and promenade.',
    descriptionAr:
      'وحدة عصرية في طابق مرتفع بإطلالة مفتوحة على قناة المارينا ومطبخ مجهز بالكامل وعلى بُعد خطوات من الترام والممشى البحري.',
    city: 'Dubai',
    cityAr: 'دبي',
    district: 'Dubai Marina',
    districtAr: 'دبي مارينا',
    projectSlug: 'marina-bay-tower',
    organizationSlug: 'prestige-developments',
    price: 215000,
    currency: 'AED',
    areaSqm: 145,
    bedrooms: 2,
    bathrooms: 2,
    parkingSpaces: 1,
    finishingEn: 'Furnished & Ready',
    finishingAr: 'مفروش وجاهز',
    handoverEn: 'Immediate Lease',
    handoverAr: 'تأجير فوري',
    amenitiesEn: ['Marina View', 'Shared Gym', 'Infinity Pool', 'Concierge', 'Walk to Tram'],
    amenitiesAr: ['إطلالة مارينا', 'نادي رياضي', 'مسبح إنفينيتي', 'كونسيرج', 'قريب من الترام'],
    images: [
      'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?auto=format&fit=crop&w=1400&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80',
    ],
    isFeatured: false,
    publishedAt: '2026-12-20T09:10:00Z',
  },
  // Non-published sentinel record verifying public filter strictly hides unpublished entries
  {
    id: 'priv-draft-99',
    slug: 'internal-draft-must-never-appear',
    status: 'DRAFT',
    transactionType: 'BUY',
    propertyType: 'APARTMENT',
    titleEn: 'Internal Draft Unit (Hidden)',
    titleAr: 'وحدة مسودة داخلية (مخفية)',
    descriptionEn: 'Must never appear on public marketplace surfaces.',
    descriptionAr: 'يجب ألا تظهر هذه الوحدة أبداً في السوق العام.',
    city: 'Dubai',
    cityAr: 'دبي',
    district: 'Dubai Marina',
    districtAr: 'دبي مارينا',
    organizationSlug: 'prestige-developments',
    price: 1000000,
    currency: 'AED',
    areaSqm: 100,
    bedrooms: 1,
    bathrooms: 1,
    parkingSpaces: 0,
    finishingEn: 'Unfinished',
    finishingAr: 'غير مشطب',
    handoverEn: 'TBD',
    handoverAr: 'يحدد لاحقاً',
    amenitiesEn: [],
    amenitiesAr: [],
    images: [],
    isFeatured: false,
    publishedAt: '2026-12-22T00:00:00Z',
  },
]

export function getPublishedListings(): PublicListing[] {
  return PREVIEW_LISTINGS.filter((item) => item.status === 'PUBLISHED')
}

export function getFeaturedListings(): PublicListing[] {
  return getPublishedListings().filter((item) => item.isFeatured)
}

export function getListingBySlug(slug: string): PublicListing | undefined {
  return getPublishedListings().find((item) => item.slug === slug)
}

export function getSimilarListings(listing: PublicListing, limit = 3): PublicListing[] {
  return getPublishedListings()
    .filter((item) => item.slug !== listing.slug)
    .sort((a, b) => {
      const aScore = (a.city === listing.city ? 2 : 0) + (a.propertyType === listing.propertyType ? 1 : 0)
      const bScore = (b.city === listing.city ? 2 : 0) + (b.propertyType === listing.propertyType ? 1 : 0)
      return bScore - aScore
    })
    .slice(0, limit)
}

export function getPublicProjects(): PublicProject[] {
  return [...PREVIEW_PROJECTS]
}

export function getFeaturedProjects(): PublicProject[] {
  return PREVIEW_PROJECTS.filter((p) => p.isFeatured)
}

export function getProjectBySlug(slug: string): PublicProject | undefined {
  return PREVIEW_PROJECTS.find((p) => p.slug === slug)
}

export function getPublicOrganizations(): PublicOrganizationProfile[] {
  return [...PREVIEW_ORGANIZATIONS]
}

export function getOrganizationBySlug(slug: string): PublicOrganizationProfile | undefined {
  return PREVIEW_ORGANIZATIONS.find((o) => o.slug === slug)
}

export function getAvailableCities(): Array<{ value: string; labelAr: string; count: number }> {
  const map = new Map<string, { labelAr: string; count: number }>()
  for (const item of getPublishedListings()) {
    const existing = map.get(item.city)
    if (existing) {
      existing.count += 1
    } else {
      map.set(item.city, { labelAr: item.cityAr, count: 1 })
    }
  }
  return Array.from(map.entries()).map(([value, meta]) => ({
    value,
    labelAr: meta.labelAr,
    count: meta.count,
  }))
}

export function filterPublicListings(params: MarketplaceSearchParams = {}): MarketplaceSearchResult {
  const {
    q = '',
    city = 'ALL',
    type = 'ALL',
    transaction = 'ALL',
    bedrooms = null,
    minPrice = null,
    maxPrice = null,
    currency = 'ALL',
    project,
    org,
    sort = 'featured',
    page = 1,
    pageSize = 9,
  } = params

  const needle = q.trim().toLowerCase()

  let items = getPublishedListings().filter((item) => {
    if (city && city !== 'ALL' && item.city !== city) return false
    if (type && type !== 'ALL' && item.propertyType !== type) return false
    if (transaction && transaction !== 'ALL' && item.transactionType !== transaction) return false
    if (currency && currency !== 'ALL' && item.currency !== currency) return false
    if (bedrooms !== null && bedrooms !== undefined && item.bedrooms < bedrooms) return false
    if (minPrice !== null && minPrice !== undefined && item.price < minPrice) return false
    if (maxPrice !== null && maxPrice !== undefined && item.price > maxPrice) return false
    if (project && item.projectSlug !== project) return false
    if (org && item.organizationSlug !== org) return false
    if (needle) {
      const haystack = [
        item.titleEn,
        item.titleAr,
        item.descriptionEn,
        item.descriptionAr,
        item.city,
        item.cityAr,
        item.district,
        item.districtAr,
        item.propertyType,
      ]
        .join(' ')
        .toLowerCase()
      if (!haystack.includes(needle)) return false
    }
    return true
  })

  switch (sort) {
    case 'newest':
      items = [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      break
    case 'price_asc':
      items = [...items].sort((a, b) => a.price - b.price)
      break
    case 'price_desc':
      items = [...items].sort((a, b) => b.price - a.price)
      break
    case 'area_desc':
      items = [...items].sort((a, b) => b.areaSqm - a.areaSqm)
      break
    case 'featured':
    default:
      items = [...items].sort(
        (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.publishedAt.localeCompare(a.publishedAt),
      )
      break
  }

  const total = items.length
  const safePageSize = Math.max(1, pageSize)
  const totalPages = Math.max(1, Math.ceil(total / safePageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * safePageSize

  return {
    items: items.slice(start, start + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  }
}
