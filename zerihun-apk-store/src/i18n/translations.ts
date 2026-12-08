export type LanguageCode = 'en' | 'om' | 'am';

export const LANGUAGE_LABELS: Record<LanguageCode, string> = {
  en: 'English',
  om: 'Afaan Oromoo',
  am: 'አማርኛ',
};

export interface TranslationBundle {
  nav: {
    home: string;
    applications: string;
    developers: string;
    support: string;
    adminPortal: string;
    adminConsole: string;
    privacy: string;
    terms: string;
  };
  toolbar: {
    themeLight: string;
    themeDark: string;
    saved: string;
    updates: string;
    installPwa: string;
    installIos: string;
    offlineNotice: string;
  };
  home: {
    eyebrow: string;
    heroTitle: string;
    heroSubtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    exploreButton: string;
    heroCaptionTitle: string;
    heroCaptionSub: string;
    statPackages: string;
    statDownloads: string;
    statCategories: string;
    featuredTitle: string;
    featuredSubtitle: string;
    mostDownloadedTitle: string;
    mostDownloadedSubtitle: string;
    latestTitle: string;
    latestSubtitle: string;
    viewAll: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    filterPlaceholder: string;
    sortLatest: string;
    sortDownloads: string;
    sortRating: string;
    sortName: string;
    allCategories: string;
    savedOnly: string;
    featuredOnly: string;
    minRatingAll: string;
    minRating4: string;
    resetFilters: string;
    emptyTitle: string;
    emptySubtitle: string;
    getApk: string;
    downloading: string;
  };
  detail: {
    backToApps: string;
    aboutTitle: string;
    screenshotsTitle: string;
    whatsNew: string;
    versionHistory: string;
    metadataTitle: string;
    reviewsTitle: string;
    writeReview: string;
    submitReview: string;
    reportIssue: string;
    downloadApk: string;
    developerLabel: string;
    packageId: string;
    versionLabel: string;
    sizeLabel: string;
    minAndroidLabel: string;
    downloadsLabel: string;
    updatedLabel: string;
    checksumLabel: string;
    copyHash: string;
    copied: string;
  };
  support: {
    title: string;
    subtitle: string;
    telegramTitle: string;
    telegramDesc: string;
    telegramButton: string;
    emailTitle: string;
    emailDesc: string;
    faqTitle: string;
  };
}

export const TRANSLATIONS: Record<LanguageCode, TranslationBundle> = {
  en: {
    nav: {
      home: 'Home',
      applications: 'Applications',
      developers: 'Developers',
      support: 'Support',
      adminPortal: 'Admin Portal',
      adminConsole: 'Admin Console',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
    },
    toolbar: {
      themeLight: 'Light',
      themeDark: 'Dark',
      saved: 'Saved',
      updates: 'Updates',
      installPwa: 'Install App',
      installIos: 'Install on iOS',
      offlineNotice: 'Offline mode — showing cached catalog data.',
    },
    home: {
      eyebrow: 'Curated Android Repository · Direct Binary Releases',
      heroTitle: 'Verified Android APKs, Delivered Without Compromise',
      heroSubtitle:
        'Browse signed Android application packages with transparent SHA-256 checksums, clean release histories, and direct high-speed binary downloads.',
      searchPlaceholder: 'Search apps, package IDs, or developers...',
      searchButton: 'Search Catalog',
      exploreButton: 'Explore All Applications',
      heroCaptionTitle: 'APK · SHA-256 Verified Packages',
      heroCaptionSub: 'Direct Android sideloading with zero wrapper installers',
      statPackages: 'Published Packages',
      statDownloads: 'Verified Downloads',
      statCategories: 'Active Categories',
      featuredTitle: 'Featured Applications',
      featuredSubtitle: 'Highlighted Android builds selected for security, stability, and craftsmanship.',
      mostDownloadedTitle: 'Most Downloaded',
      mostDownloadedSubtitle: 'Top Android packages trusted and installed across the community.',
      latestTitle: 'Latest Releases',
      latestSubtitle: 'Most recently published and updated Android APK packages.',
      viewAll: 'View all',
    },
    catalog: {
      title: 'Android Applications',
      subtitle: 'Search verified APK packages, inspect versions, and download directly to your device.',
      filterPlaceholder: 'Filter by app name, package ID, or developer...',
      sortLatest: 'Latest Updates',
      sortDownloads: 'Most Downloaded',
      sortRating: 'Highest Rated',
      sortName: 'Name (A–Z)',
      allCategories: 'All',
      savedOnly: 'Saved Only',
      featuredOnly: 'Featured Only',
      minRatingAll: 'All Ratings',
      minRating4: '4.0+ Stars',
      resetFilters: 'Reset Filters',
      emptyTitle: 'No matching applications found',
      emptySubtitle: 'Try clearing your search terms or switching back to all categories.',
      getApk: 'Get APK',
      downloading: 'Downloading',
    },
    detail: {
      backToApps: 'Back to Applications',
      aboutTitle: 'About This Application',
      screenshotsTitle: 'Screenshots',
      whatsNew: "What's New",
      versionHistory: 'Version History',
      metadataTitle: 'Package Metadata',
      reviewsTitle: 'Ratings & Reviews',
      writeReview: 'Write a Review',
      submitReview: 'Publish Review',
      reportIssue: 'Report Application',
      downloadApk: 'Download APK',
      developerLabel: 'Developer',
      packageId: 'Package Identifier',
      versionLabel: 'Release Version',
      sizeLabel: 'Binary Size',
      minAndroidLabel: 'Minimum Requirement',
      downloadsLabel: 'Total Downloads',
      updatedLabel: 'Last Updated',
      checksumLabel: 'SHA-256 Checksum',
      copyHash: 'Copy Hash',
      copied: 'Copied',
    },
    support: {
      title: 'Support & Contact',
      subtitle: 'Direct help for Android APK installation, developer submissions, and Telegram community updates.',
      telegramTitle: 'Telegram Official Channel & Support',
      telegramDesc: 'Join our Telegram desk for instant release alerts, APK verification assistance, and developer inquiries.',
      telegramButton: 'Open Telegram Support',
      emailTitle: 'Direct Email Desk',
      emailDesc: 'Reach our review team directly for DMCA notices, security disclosures, or publisher onboarding.',
      faqTitle: 'Installation & Security FAQ',
    },
  },
  om: {
    nav: {
      home: 'Fuula Duraa',
      applications: 'Moosaalee',
      developers: 'Hojjettoota',
      support: 'Deeggarsa',
      adminPortal: 'Seensa Bulchaa',
      adminConsole: 'Bulchiinsa',
      privacy: 'Imaammata Iccitii',
      terms: 'Waliigaltee Tajaajilaa',
    },
    toolbar: {
      themeLight: 'Ifaa',
      themeDark: 'Dukkana',
      saved: 'Kuufame',
      updates: 'Haaromsa',
      installPwa: 'Appii Fe’i',
      installIos: 'iOS irratti Fe’i',
      offlineNotice: 'Sarara irraa cite — odeeffannoon kuufame agarsiifamaa jira.',
    },
    home: {
      eyebrow: 'Kuusaa Android Mirkanaa’e · Buufata Kallattii',
      heroTitle: 'APK Android Mirkanaa’an, Qulqullinaan Dhiyaatan',
      heroSubtitle:
        'Faayiloota APK mallattoo SHA-256 qaban, seenaa fooyya’iinsa qulqulluu fi buufata ariifataa kallattiin argadhu.',
      searchPlaceholder: 'Maqaa appii, package ID ykn hojjetaa barbaadi...',
      searchButton: 'Barbaadi',
      exploreButton: 'Moosaalee Hunda Ilaali',
      heroCaptionTitle: 'APK · Paakeejii SHA-256 Mirkanaa’e',
      heroCaptionSub: 'Buufata kallattii Android itti fayyadama salphaa waliin',
      statPackages: 'Paakeejota Maxanfaman',
      statDownloads: 'Buufataalee Mirkanaa’an',
      statCategories: 'Ramaddiiwwan Jiran',
      featuredTitle: 'Moosaalee Filatamoo',
      featuredSubtitle: 'Moosaalee nageenyaa fi qulqullina olaanaaf filataman.',
      mostDownloadedTitle: 'Hedduu Kan Buufaman',
      mostDownloadedSubtitle: 'Appiiwwan hawaasa biratti baay’inaan buufamanii jaalataman.',
      latestTitle: 'Gadi-lakkisa Haaraa',
      latestSubtitle: 'Paakeejota APK Android dhiheenya kana haaromfaman.',
      viewAll: 'Hunda Ilaali',
    },
    catalog: {
      title: 'Moosaalee Android',
      subtitle: 'Paakeejota APK mirkanaa’an barbaadi, gosa fooyya’iinsaa ilaali, kallattiin buufadhu.',
      filterPlaceholder: 'Maqaa appii ykn hojjetaan calali...',
      sortLatest: 'Haaromsa Dhihoo',
      sortDownloads: 'Baay’ina Buufataan',
      sortRating: 'Madaallii Olaanaa',
      sortName: 'Maqaan (A–Z)',
      allCategories: 'Hunda',
      savedOnly: 'Kuufamoo Qofa',
      featuredOnly: 'Filatamoo Qofa',
      minRatingAll: 'Madaallii Hunda',
      minRating4: 'Urjii 4.0+',
      resetFilters: 'Calaltuu Haqi',
      emptyTitle: 'Appiin walsimu hin argamne',
      emptySubtitle: 'Jecha barbaachaa jijjiiri ykn ramaddii hundaatti deebi’i.',
      getApk: 'APK Buusi',
      downloading: 'Buufamaa jira',
    },
    detail: {
      backToApps: 'Gara Moosaaleetti Deebi’i',
      aboutTitle: 'Waa’ee Appii Kanaa',
      screenshotsTitle: 'Suuraalee Iskiriinii',
      whatsNew: 'Haaraa Maal Jira',
      versionHistory: 'Seenaa Fooyya’iinsaa',
      metadataTitle: 'Odeeffannoo Paakeejii',
      reviewsTitle: 'Madaallii fi Yaada Fayyadamtootaa',
      writeReview: 'Yaada Barreessi',
      submitReview: 'Yaada Ergi',
      reportIssue: 'Rakkoo Gabaasi',
      downloadApk: 'APK Buufadhu',
      developerLabel: 'Hojjetaa',
      packageId: 'Eenyummeessaa Package',
      versionLabel: 'Gosa Fooyya’iinsaa',
      sizeLabel: 'Hammi Faayilii',
      minAndroidLabel: 'Android Xiqqaa',
      downloadsLabel: 'Waliigala Buufataa',
      updatedLabel: 'Yeroo Haaromfame',
      checksumLabel: 'SHA-256 Checksum',
      copyHash: 'Hash Waraabi',
      copied: 'Waraabame',
    },
    support: {
      title: 'Deeggarsaa fi Qunnamtii',
      subtitle: 'Gargaarsa fe’insa APK Android, galmee hojjettootaa fi odeeffannoo Telegram.',
      telegramTitle: 'Chaanaalii fi Deeggarsa Telegram',
      telegramDesc: 'Odeeffannoo haaraa fi deeggarsa saffisaa argachuuf gara Telegram keenyaatti makamaa.',
      telegramButton: 'Deeggarsa Telegram Bani',
      emailTitle: 'Ergaa Imeelii Kallattii',
      emailDesc: 'Gaaffii nageenyaa ykn yaada hojjettootaaf imeelii keenyaan nu qunnamaa.',
      faqTitle: 'Gaaffiiwwan Yeroo Hedduu Gaafataman',
    },
  },
  am: {
    nav: {
      home: 'መነሻ',
      applications: 'መተግበሪያዎች',
      developers: 'ገንቢዎች',
      support: 'ድጋፍ',
      adminPortal: 'የአስተዳዳሪ መግቢያ',
      adminConsole: 'አስተዳደር',
      privacy: 'የግላዊነት ፖሊሲ',
      terms: 'የአገልግሎት ውል',
    },
    toolbar: {
      themeLight: 'ብርሃን',
      themeDark: 'ጨለማ',
      saved: 'የተቀመጡ',
      updates: 'ዝማኔዎች',
      installPwa: 'መተግበሪያ ጫን',
      installIos: 'በ iOS ላይ ጫን',
      offlineNotice: 'ከመስመር ውጭ — የተቀመጠ መረጃ እየታየ ነው።',
    },
    home: {
      eyebrow: 'የተረጋገጠ የአንድሮይድ ማከማቻ · ቀጥታ ስርጭት',
      heroTitle: 'የተረጋገጡ የአንድሮይድ APK መተግበሪያዎች',
      heroSubtitle:
        'ግልጽ የሆነ የ SHA-256 ማረጋገጫ፣ የስሪት ታሪክ እና ፈጣን ቀጥታ ማውረድ ያላቸውን የአንድሮይድ ፋይሎች ያግኙ።',
      searchPlaceholder: 'መተግበሪያ፣ ፓኬጅ ID ወይም ገንቢ ይፈልጉ...',
      searchButton: 'ፈልግ',
      exploreButton: 'ሁሉንም መተግበሪያዎች ይመልከቱ',
      heroCaptionTitle: 'APK · በ SHA-256 የተረጋገጡ ፓኬጆች',
      heroCaptionSub: 'ያለ ተጨማሪ ጫኚ ቀጥታ የአንድሮይድ ማውረድ',
      statPackages: 'የታተሙ መተግበሪያዎች',
      statDownloads: 'የተረጋገጡ ውርዶች',
      statCategories: 'ንቁ ምድቦች',
      featuredTitle: 'ተለይተው የቀረቡ መተግበሪያዎች',
      featuredSubtitle: 'ለደህንነት እና ለጥራት የተመረጡ ምርጥ የአንድሮይድ ስሪቶች።',
      mostDownloadedTitle: 'በብዛት የወረዱ',
      mostDownloadedSubtitle: 'በተጠቃሚዎች ዘንድ ከፍተኛ ተቀባይነት ያገኙ መተግበሪያዎች።',
      latestTitle: 'የቅርብ ጊዜ ልቀቶች',
      latestSubtitle: 'በቅርቡ የተዘመኑ እና የታተሙ የአንድሮይድ APK ፋይሎች።',
      viewAll: 'ሁሉንም ይመልከቱ',
    },
    catalog: {
      title: 'የአንድሮይድ መተግበሪያዎች',
      subtitle: 'የተረጋገጡ APK ፋይሎችን ይፈልጉ፣ ስሪቶችን ያረጋግጡ እና በቀጥታ ያውርዱ።',
      filterPlaceholder: 'በመተግበሪያ ስም ወይም በገንቢ ያጣሩ...',
      sortLatest: 'የቅርብ ጊዜ ዝማኔ',
      sortDownloads: 'በብዛት የወረዱ',
      sortRating: 'ከፍተኛ ደረጃ',
      sortName: 'ስም (A–Z)',
      allCategories: 'ሁሉም',
      savedOnly: 'የተቀመጡ ብቻ',
      featuredOnly: 'ተለይተው የቀረቡ',
      minRatingAll: 'ሁሉም ደረጃዎች',
      minRating4: '4.0+ ኮከብ',
      resetFilters: 'ማጣሪያ አጽዳ',
      emptyTitle: 'ተዛማጅ መተግበሪያ አልተገኘም',
      emptySubtitle: 'የፍለጋ ቃሉን ይቀይሩ ወይም ወደ ሁሉም ምድቦች ይመለሱ።',
      getApk: 'APK አውርድ',
      downloading: 'በማውረድ ላይ',
    },
    detail: {
      backToApps: 'ወደ መተግበሪያዎች ተመለስ',
      aboutTitle: 'ስለዚህ መተግበሪያ',
      screenshotsTitle: 'ቅጽበታዊ ገጽ እይታዎች',
      whatsNew: 'አዲስ ነገር',
      versionHistory: 'የስሪት ታሪክ',
      metadataTitle: 'የፓኬጅ መረጃ',
      reviewsTitle: 'ደረጃዎች እና ግምገማዎች',
      writeReview: 'ግምገማ ይጻፉ',
      submitReview: 'ግምገማ አትም',
      reportIssue: 'ችግር ሪፖርት ያድርጉ',
      downloadApk: 'APK አውርድ',
      developerLabel: 'ገንቢ',
      packageId: 'የፓኬጅ መለያ',
      versionLabel: 'የስሪት ቁጥር',
      sizeLabel: 'የፋይል መጠን',
      minAndroidLabel: 'ዝቅተኛ አንድሮይድ',
      downloadsLabel: 'ጠቅላላ ውርዶች',
      updatedLabel: 'የተዘመነበት ቀን',
      checksumLabel: 'SHA-256 ማረጋገጫ',
      copyHash: 'Hash ቅዳ',
      copied: 'ተቀድቷል',
    },
    support: {
      title: 'ድጋፍ እና ግንኙነት',
      subtitle: 'ለአንድሮይድ APK መጫን፣ ለገንቢ ጥያቄዎች እና ለቴሌግራም ማህበረሰብ ድጋፍ።',
      telegramTitle: 'የቴሌግራም ቻናል እና ድጋፍ',
      telegramDesc: 'ፈጣን የስሪት ማሳወቂያዎችን እና የቴክኒክ ድጋፍ ለማግኘት የቴሌግራም ገጻችንን ይቀላቀሉ።',
      telegramButton: 'ቴሌግራም ድጋፍ ክፈት',
      emailTitle: 'ቀጥታ ኢሜይል',
      emailDesc: 'ለደህንነት ማሳወቂያዎች ወይም ለገንቢ ምዝገባ በቀጥታ ይጻፉልን።',
      faqTitle: 'ተደጋጋሚ ጥያቄዎች',
    },
  },
};
