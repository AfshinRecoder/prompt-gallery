import {Language} from './types/prompt';

export interface Translations {
  appName: string;
  appTitleTag: string;
  menuLabel: string;
  navGallery: string;
  navReview: string;
  navInspiration: string;
  navAnalytics: string;
  navBackup: string;
  navUsers: string;
  switchUserLock: string;
  newPrompt: string;
  searchPlaceholder: string;
  clearSearch: string;
  slideshowLabel: string;
  slideshowSpeedFast: string;
  slideshowSpeedBalanced: string;
  slideshowSpeedSlow: string;
  grid2: string;
  grid3: string;
  grid4: string;
  allPrompts: string;
  favoritesOnly: string;
  sortLabel: string;
  sortNewest: string;
  sortOldest: string;
  sortMostUsed: string;
  sortAZ: string;
  countPrompts: (prompts: number, images: number) => string;
  emptyNoPromptsTitle: string;
  emptyNoPromptsDesc: string;
  emptyFilteredTitle: string;
  emptyFilteredDesc: string;
  showAllPrompts: string;
  addFirstPrompt: string;
  offlineBanner: string;
  lightMode: string;
  darkMode: string;
  switchToEn: string;
  switchToFa: string;
  // Users & Liquid Glass Login
  guestUserName: string;
  guestUserSub: string;
  loginTitle: string;
  loginSubtitle: string;
  continueAsGuest: string;
  createUserBtn: string;
  enterPasswordPrompt: (name: string) => string;
  passwordPlaceholder: string;
  unlockBtn: string;
  backToUsers: string;
  wrongPassword: string;
  passwordProtectedLabel: string;
  noPasswordLabel: string;
  usersModalTitle: string;
  usersModalSubtitle: string;
  newUserNameLabel: string;
  newUserNamePlaceholder: string;
  newUserPasswordLabel: string;
  newUserPasswordPlaceholder: string;
  newUserColorLabel: string;
  transferGuestLabel: (count: number) => string;
  createProfileSubmit: string;
  userNameRequired: string;
  editUserPasswordPlaceholder: string;
  saveChanges: string;
  removePasswordBtn: string;
  deleteUserBtn: string;
  activeNowLabel: string;
  switchToUserBtn: string;
  adminBadge: string;
  adminPasswordImmutableHint: string;
  firstUserAdminHint: string;
  onlySelfManageHint: string;
  confirmSelfDeleteQuestion: string;
  confirmDeleteUserQuestion: (name: string) => string;
  restoreUsersNotice: (usersCount: number) => string;
  // Card
  noPreviewImage: string;
  variationsCount: (count: number) => string;
  variationDefaultLabel: (idx: number) => string;
  noPromptText: string;
  copyPrompt: string;
  copied: string;
  viewDetails: string;
  editPrompt: string;
  favoriteAdd: string;
  favoriteRemove: string;
  copyCountTitle: string;
  copyCountLabel: (count: number) => string;
  // Editor
  editorTitleNew: string;
  editorTitleEdit: string;
  editorSubtitle: string;
  close: string;
  promptNameLabel: string;
  promptNamePlaceholder: string;
  variationsHeading: (count: number) => string;
  variationsSubheading: string;
  duplicateVariation: string;
  addVariation: string;
  variationNameLabel: string;
  variationNamePlaceholder: string;
  promptTextLabel: string;
  promptTextPlaceholder: string;
  imagesHeading: string;
  imagesHint: string;
  imagesAspectRatioTip: string;
  slotImageLabel: (n: number) => string;
  removeImage: string;
  moveLeft: string;
  moveRight: string;
  changeImage: string;
  pickMultipleImages: string;
  cancel: string;
  saveOffline: string;
  saving: string;
  errTitleRequired: string;
  errSaveImage: string;
  errSavePrompt: string;
  // Lightbox
  imageCounter: (current: number, total: number) => string;
  emptySlot: string;
  prevImage: string;
  nextImage: string;
  savedVariations: (count: number) => string;
  copyFull: string;
  edit: string;
  duplicateCard: string;
  deletePrompt: string;
  confirmDeleteQuestion: string;
  confirmDeleteYes: string;
  // Settings, Backup & Storage
  storageTitle: string;
  storageSubtitle: string;
  settingsAppearanceTitle: string;
  settingsAppearanceDesc: string;
  settingsThemeLabel: string;
  settingsLanguageLabel: string;
  langPersian: string;
  langEnglish: string;
  statPrompts: string;
  statVariations: string;
  statImages: string;
  statSize: string;
  windowsStorageStatus: string;
  persistedLabel: string;
  normalStorageLabel: string;
  quotaEstimate: (formatted: string) => string;
  quotaFallback: string;
  lockPersistent: string;
  persistEnabledMsg: string;
  persistWarnMsg: string;
  folderBackupTitle: string;
  folderBackupDesc: string;
  backupScopeAdminNote: string;
  backupScopePersonalNote: (ownerLabel: string) => string;
  btnDirectFolderBackup: string;
  btnZipFolderBackup: string;
  folderBackupSuccess: (folders: number, files: number) => string;
  zipBackupSuccess: (prompts: number, images: number) => string;
  restoreTitle: string;
  restoreDesc: string;
  mergeMode: string;
  replaceMode: string;
  replaceModeAdminOnly: string;
  btnSelectZipOrJsonBackup: string;
  btnSelectBackupFolder: string;
  btnDownloadJsonBackup: string;
  restoreSuccess: (prompts: number, images: number) => string;
  resetCountersTitle: string;
  resetCountersDesc: string;
  btnResetCounters: string;
  confirmResetCounters: string;
  resetCountersSuccess: (count: number) => string;
  adminOnlyLockBadge: string;
  adminOnlyFeatureHint: string;
  dangerTitle: string;
  dangerDesc: string;
  btnClearAll: string;
  confirmClearAll: string;
  clearSuccess: string;
  // Review Prompts
  reviewPageTitle: string;
  reviewPageSubtitle: string;
  reviewNewBtn: string;
  reviewSearchPlaceholder: string;
  reviewEmptyTitle: string;
  reviewEmptyDesc: string;
  reviewEditorTitleNew: string;
  reviewEditorTitleEdit: string;
  reviewEditorSubtitle: string;
  reviewPromoteBtn: string;
  reviewPromoteSubtitle: string;
  reviewCountLabel: (count: number) => string;
  // Inspiration Hub
  inspPageTitle: string;
  inspPageSubtitle: string;
  inspNewBtn: string;
  inspSearchPlaceholder: string;
  inspFilterAll: string;
  inspFilterWithImage: string;
  inspFilterTextOnly: string;
  inspCountLabel: (count: number) => string;
  inspEmptyTitle: string;
  inspEmptyDesc: string;
  inspEditorTitleNew: string;
  inspEditorTitleEdit: string;
  inspEditorSubtitle: string;
  inspImageLabel: string;
  inspImageDropHint: string;
  inspSelectImageBtn: string;
  inspCaptionLabel: string;
  inspCaptionPlaceholder: string;
  inspRawIdeaLabel: string;
  inspRawIdeaPlaceholder: string;
  inspSourceLabel: string;
  inspSourcePlaceholder: string;
  inspErrEmptyItem: string;
  inspCopyIdea: string;
  inspOpenSource: string;
  inspCopySource: string;
  inspSendToReview: string;
  inspConfirmDeleteQuestion: string;
  inspRawIdeaBadge: string;
  inspSourceTitle: string;
  // Prompt Analytics
  analyticsPageTitle: string;
  analyticsPageSubtitle: string;
  analyticsOfflineBadge: string;
  analyticsTotalPrompts: string;
  analyticsTotalVariations: string;
  analyticsTotalImages: string;
  analyticsTotalFavorites: string;
  analyticsReviewCount: string;
  analyticsInspCount: string;
  analyticsMostCopied: string;
  analyticsMostVariations: string;
  analyticsMostImages: string;
  analyticsAddedThisMonth: string;
  analyticsEditedPrompts: string;
  analyticsComponentsTitle: string;
  analyticsComponentsSub: string;
  analyticsCompMultiVar: string;
  analyticsCompWithImages: string;
  analyticsCompTextWords: string;
  analyticsChartGrowthTitle: string;
  analyticsChartGrowthSub: string;
  analyticsChartTopUsedTitle: string;
  analyticsChartTopUsedSub: string;
  analyticsChartTagsTitle: string;
  analyticsChartTagsSub: string;
  analyticsChartVarMonthTitle: string;
  analyticsChartVarMonthSub: string;
  analyticsChartCollectionsTitle: string;
  analyticsChartCollectionsSub: string;
  analyticsChartWeeklyTitle: string;
  analyticsChartWeeklySub: string;
  analyticsLegendPublished: string;
  analyticsLegendFavorites: string;
  analyticsLegendReview: string;
  analyticsLegendInspiration: string;
  analyticsWeeklyCreates: string;
  analyticsWeeklyEdits: string;
  analyticsWeeklyCopies: string;
  analyticsWeeklyTotal: string;
  analyticsNoDataYet: string;
  analyticsNoCopiesYet: string;
  analyticsNoTagsYet: string;
  analyticsCumulativeLabel: string;
  analyticsMonthlyAddedLabel: string;
  analyticsCopiesUnit: (n: number) => string;
  analyticsVarsUnit: (n: number) => string;
  analyticsImgsUnit: (n: number) => string;
  analyticsPromptsUnit: (n: number) => string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  fa: {
    appName: 'گالری پرامت Prompt Gallery',
    appTitleTag: 'گالری پرامت Prompt Gallery',
    menuLabel: 'منو',
    navGallery: 'گالری پرامت‌ها',
    navReview: 'پرامت‌های در حال بررسی',
    navInspiration: 'مرکز الهام',
    navAnalytics: 'آمار آرشیو',
    navBackup: 'تنظیمات',
    navUsers: 'پروفایل‌ها و کاربران',
    switchUserLock: 'تغییر کاربر / قفل صفحه',
    newPrompt: 'پرامت جدید',
    searchPlaceholder: 'جستجو در نام پرامت یا متن...',
    clearSearch: 'پاک کردن جستجو',
    slideshowLabel: 'اسلایدشو خودکار',
    slideshowSpeedFast: 'سریع (۱.۲ ثانیه)',
    slideshowSpeedBalanced: 'متعادل (۲.۲ ثانیه)',
    slideshowSpeedSlow: 'آرام (۳.۸ ثانیه)',
    grid2: 'نمایش بزرگ (۲ ستون)',
    grid3: 'نمایش متوسط (۳ ستون)',
    grid4: 'نمایش کوچک (۴ ستون)',
    allPrompts: 'همه پرامت‌ها',
    favoritesOnly: 'علاقه‌مندی‌ها',
    sortLabel: 'مرتب‌سازی',
    sortNewest: 'جدیدترین',
    sortOldest: 'قدیمی‌ترین',
    sortMostUsed: 'بیشترین استفاده',
    sortAZ: 'حروف الفبا (A–Z)',
    countPrompts: (p, i) => `${p} پرامت · ${i} تصویر محلی`,
    emptyNoPromptsTitle: 'هنوز هیچ پرامتی ذخیره نکرده‌اید',
    emptyNoPromptsDesc:
      'اولین پرامت خود را همراه با حالت‌های مختلف و ۵ عکس اصلی ذخیره کنید تا کاملاً آفلاین روی سیستم بماند.',
    emptyFilteredTitle: 'موردی پیدا نشد',
    emptyFilteredDesc: 'عبارت جستجو یا فیلتر را تغییر دهید یا یک پرامت جدید بسازید.',
    showAllPrompts: 'نمایش همه پرامت‌ها',
    addFirstPrompt: 'افزودن پرامت جدید',
    offlineBanner: 'حالت آفلاین فعال — دیتابیس محلی سیستم',
    lightMode: 'حالت روز',
    darkMode: 'حالت شب',
    switchToEn: 'EN',
    switchToFa: 'فا',
    guestUserName: 'کاربر مهمان',
    guestUserSub: 'دسترسی عمومی بدون رمز',
    loginTitle: 'انتخاب پروفایل کاربری',
    loginSubtitle: 'حساب خود را انتخاب کنید یا به صورت مهمان وارد شوید.',
    continueAsGuest: 'ورود به عنوان مهمان',
    createUserBtn: 'ساخت کاربر جدید',
    enterPasswordPrompt: (name) => `رمز عبور برای ${name}`,
    passwordPlaceholder: 'رمز عبور را وارد کنید...',
    unlockBtn: 'ورود به گالری',
    backToUsers: 'بازگشت به لیست کاربران',
    wrongPassword: 'رمز عبور اشتباه است.',
    passwordProtectedLabel: 'دارای رمز عبور',
    noPasswordLabel: 'بدون رمز',
    usersModalTitle: 'مدیریت کاربران و رمز عبور',
    usersModalSubtitle:
      'ساخت کاربر کاملاً اختیاری است. با ساخت پروفایل، هر کاربر فضای پرامت مجزای خودش را دارد.',
    newUserNameLabel: 'نام کاربر *',
    newUserNamePlaceholder: 'مثلاً: علی یا استودیو طراحی',
    newUserPasswordLabel: 'رمز عبور (اختیاری)',
    newUserPasswordPlaceholder: 'اگر رمز نمی‌خواهید خالی بگذارید',
    newUserColorLabel: 'رنگ پروفایل',
    transferGuestLabel: (c) => `انتقال ${c} پرامت فعلی مهمان به این کاربر`,
    createProfileSubmit: 'ساخت پروفایل',
    userNameRequired: 'لطفاً نام کاربر را وارد کنید.',
    editUserPasswordPlaceholder: 'رمز جدید (خالی = بدون تغییر)',
    saveChanges: 'ذخیره',
    removePasswordBtn: 'حذف رمز',
    deleteUserBtn: 'حذف کاربر',
    activeNowLabel: 'کاربر فعلی',
    switchToUserBtn: 'ورود به این حساب',
    adminBadge: 'ادمین',
    adminPasswordImmutableHint: 'فقط خود ادمین امکان تغییر رمز عبور ادمین را دارد.',
    firstUserAdminHint:
      'هشدار مهم: شما در حال ساخت اکانت ادمین هستید! رمز عبور را با دقت انتخاب کنید؛ فقط خود ادمین می‌تواند بعداً این رمز را تغییر دهد و سایر کاربران دسترسی تغییر آن را ندارند.',
    onlySelfManageHint:
      'اولین کاربر ساخته شده «ادمین» است و می‌تواند سایر کاربران را مدیریت کند. سایر کاربران و کاربر مهمان امکان تغییر رمز یا حذف بقیه کاربران را ندارند (هر کاربر فقط حساب خودش را مدیریت می‌کند).',
    confirmSelfDeleteQuestion: 'حساب شما و تمام پرامت‌هایش حذف شوند؟',
    confirmDeleteUserQuestion: (name) => `حساب «${name}» و تمام پرامت‌هایش حذف شوند؟`,
    restoreUsersNotice: (u) => ` (${u} پروفایل کاربری نیز بازیابی شد)`,
    noPreviewImage: 'بدون تصویر پیش‌نمایش',
    variationsCount: (c) => `${c} حالت`,
    variationDefaultLabel: (i) => `حالت ${i}`,
    noPromptText: 'متن پرامت ثبت نشده است.',
    copyPrompt: 'کپی پرامت',
    copied: 'کپی شد',
    viewDetails: 'مشاهده',
    editPrompt: 'ویرایش پرامت',
    favoriteAdd: 'افزودن به علاقه‌مندی‌ها',
    favoriteRemove: 'حذف از علاقه‌مندی‌ها',
    copyCountTitle: 'تعداد کپی / استفاده',
    copyCountLabel: (c) => `${c} بار کپی شده`,
    editorTitleNew: 'افزودن پرامت جدید',
    editorTitleEdit: 'ویرایش پرامت و حالت‌ها',
    editorSubtitle: 'فقط نام پرامت، متن و عکس‌ها با کیفیت اصلی و کاملاً آفلاین روی سیستم ذخیره می‌شوند.',
    close: 'بستن',
    promptNameLabel: 'نام پرامت *',
    promptNamePlaceholder: 'مثلاً: آتریوم بتنی در نور غروب',
    variationsHeading: (c) => `حالت‌های مختلف (${c})`,
    variationsSubheading: 'هر حالت می‌تواند متن پرامت و ۵ تصویر اصلی مخصوص به خود داشته باشد.',
    duplicateVariation: 'کپی این حالت',
    addVariation: 'افزودن حالت جدید',
    variationNameLabel: 'نام این حالت',
    variationNamePlaceholder: 'مثلاً: حالت ۱ یا نور طلایی',
    promptTextLabel: 'متن پرامت',
    promptTextPlaceholder: 'متن پرامت خود را اینجا وارد کنید...',
    imagesHeading: '۵ تصویر پیش‌نمایش با کیفیت اصلی (ترتیب از چپ به راست: ۱ تا ۵)',
    imagesHint: 'می‌توانید تا ۵ عکس را همزمان بکشید و رها کنید یا با Ctrl+V بچسبانید.',
    imagesAspectRatioTip:
      'بهترین نسبت تصویر (Aspect Ratio): ۴:۳ افقی (مثل ۱۶۰۰×۱۲۰۰ یا ۱۲۰۰×۹۰۰ پیکسل) — کاملاً متناسب با کادر کارت‌ها بدون برش.',
    slotImageLabel: (n) => `عکس ${n}`,
    removeImage: 'حذف عکس',
    moveLeft: 'انتقال به چپ',
    moveRight: 'انتقال به راست',
    changeImage: 'تغییر',
    pickMultipleImages: 'انتخاب چندتایی عکس از سیستم',
    cancel: 'انصراف',
    saveOffline: 'ذخیره در دیتابیس محلی',
    saving: 'در حال ذخیره...',
    errTitleRequired: 'لطفاً یک نام برای پرامت وارد کنید.',
    errSaveImage: 'ذخیره یکی از تصاویر با خطا مواجه شد.',
    errSavePrompt: 'ذخیره اطلاعات در دیتابیس محلی با خطا مواجه شد.',
    imageCounter: (curr, tot) => `تصویر ${curr} از ${tot}`,
    emptySlot: 'این اسلات تصویر ندارد',
    prevImage: 'تصویر قبلی',
    nextImage: 'تصویر بعدی',
    savedVariations: (c) => `حالت‌های ثبت‌شده (${c})`,
    copyFull: 'کپی متن پرامت',
    edit: 'ویرایش',
    duplicateCard: 'کپی کارت',
    deletePrompt: 'حذف پرامت',
    confirmDeleteQuestion: 'این پرامت و عکس‌هایش حذف شود؟',
    confirmDeleteYes: 'حذف قطعی',
    storageTitle: 'تنظیمات',
    storageSubtitle:
      'تنظیم ظاهر و زبان برنامه، مدیریت دیتابیس آفلاین و بکاپ‌گیری پوشه‌ای با کیفیت اصلی عکس‌ها.',
    settingsAppearanceTitle: 'ظاهر و زبان برنامه',
    settingsAppearanceDesc: 'حالت نمایش (روز یا شب) و زبان رابط کاربری را انتخاب کنید.',
    settingsThemeLabel: 'حالت نمایش',
    settingsLanguageLabel: 'زبان برنامه',
    langPersian: 'فارسی',
    langEnglish: 'English',
    statPrompts: 'تعداد پرامت‌ها',
    statVariations: 'کل حالت‌ها',
    statImages: 'عکس‌های اصلی ذخیره‌شده',
    statSize: 'حجم دیتابیس عکس‌ها',
    windowsStorageStatus: 'وضعیت حافظه سیستم',
    persistedLabel: 'محافظت‌شده (دائمی)',
    normalStorageLabel: 'حالت عادی',
    quotaEstimate: (f) => `فضای مجاز در اختیار دیتابیس: حدود ${f}`,
    quotaFallback: 'ظرفیت بالا متناسب با فضای خالی درایو سیستم',
    lockPersistent: 'قفل کردن حافظه دائمی',
    persistEnabledMsg: 'ذخیره‌سازی دائمی فعال شد؛ سیستم این دیتابیس را خودکار پاک نمی‌کند.',
    persistWarnMsg: 'مرورگر به‌صورت خودکار از فضای ذخیره‌سازی محلی در برابر پاکسازی محافظت می‌کند.',
    folderBackupTitle: 'بکاپ پوشه‌ای (متن + عکس‌های اصلی)',
    folderBackupDesc:
      'یک فولدر اصلی می‌سازد که داخل آن برای هر پرامت یک فولدر جدا، فایل متنی و عکس‌های اصلی ذخیره می‌شود.',
    backupScopeAdminNote: 'دسترسی ادمین: بکاپ کامل شامل همه کاربران و تمام پرامت‌های آن‌ها است.',
    backupScopePersonalNote: (ownerLabel) =>
      `بکاپ اختصاصی (${ownerLabel}): فقط پرامت‌ها و اطلاعات همین حساب خروجی گرفته می‌شود.`,
    btnDirectFolderBackup: 'ذخیره مستقیم در فولدر سیستم',
    btnZipFolderBackup: 'دانلود فولدر بکاپ (ZIP)',
    folderBackupSuccess: (folders, files) =>
      `بکاپ پوشه‌ای شامل ${folders} فولدر پرامت و ${files} فایل با موفقیت روی سیستم ذخیره شد.`,
    zipBackupSuccess: (prompts, images) =>
      `فایل ZIP بکاپ شامل ${prompts} فولدر پرامت و ${images} عکس اصلی آماده و دانلود شد.`,
    restoreTitle: 'بازیابی بکاپ',
    restoreDesc:
      'دقیقاً همان فایل ZIP که بکاپ گرفته‌اید (یا فولدر بکاپ و فایل JSON) را انتخاب کنید تا عیناً با کاربران و ترتیب قبلی برگردد.',
    mergeMode: 'اضافه شدن به فعلی‌ها',
    replaceMode: 'جایگزینی کامل (دقیق)',
    replaceModeAdminOnly: 'جایگزینی کامل فقط برای ادمین فعال است.',
    btnSelectZipOrJsonBackup: 'انتخاب فایل بکاپ (.zip / .json)',
    btnSelectBackupFolder: 'انتخاب فولدر بکاپ از سیستم',
    btnDownloadJsonBackup: 'خروجی تک‌فایل آرشیو (.json)',
    restoreSuccess: (p, i) => `${p} پرامت و ${i} تصویر با موفقیت و ترتیب دقیق بازیابی شد.`,
    resetCountersTitle: 'ریست کردن شمارنده کپی پرامت‌ها',
    resetCountersDesc:
      'تمام شمارنده‌های استفاده و کپی (آیکون چشم) روی همه پرامت‌ها به صفر برگردانده می‌شوند.',
    btnResetCounters: 'صفر کردن کل شمارنده‌ها',
    confirmResetCounters: 'تایید صفر کردن کل شمارنده‌ها',
    resetCountersSuccess: (c) => `شمارنده کپی برای ${c} پرامت با موفقیت صفر شد.`,
    adminOnlyLockBadge: 'قفل‌شده · فقط ادمین',
    adminOnlyFeatureHint: 'این قابلیت قفل است و فقط با ورود به اکانت ادمین قابل استفاده خواهد بود.',
    dangerTitle: 'پاکسازی کامل دیتابیس محلی',
    dangerDesc: 'تمام پرامت‌ها، کاربران و عکس‌های ذخیره‌شده از حافظه این برنامه پاک می‌شوند.',
    btnClearAll: 'حذف کل دیتابیس',
    confirmClearAll: 'تایید حذف همه اطلاعات',
    clearSuccess: 'تمام پرامت‌ها، کاربران و تصاویر دیتابیس محلی پاکسازی شدند.',
    reviewPageTitle: 'پرامت‌های در حال بررسی',
    reviewPageSubtitle:
      'پرامت‌هایی که می‌خواهید بعداً با عکس به گالری اضافه کنید را اینجا بنویسید. این بخش فقط شامل نام پرامت و حالت‌های مختلف است.',
    reviewNewBtn: 'افزودن پرامت برای بررسی',
    reviewSearchPlaceholder: 'جستجو در پرامت‌های در حال بررسی...',
    reviewEmptyTitle: 'لیست پرامت‌های در حال بررسی خالی است',
    reviewEmptyDesc:
      'ایده‌ها و متن پرامت‌ها را همراه با حالت‌های مختلف بدون نیاز به عکس اینجا ذخیره کنید تا هر زمان آماده شد با افزودن عکس به گالری منتقل شوند.',
    reviewEditorTitleNew: 'افزودن پرامت در حال بررسی',
    reviewEditorTitleEdit: 'ویرایش پرامت در حال بررسی',
    reviewEditorSubtitle: 'فقط نام پرامت و حالت‌های مختلف ثبت می‌شود (بدون بخش عکس).',
    reviewPromoteBtn: 'افزودن عکس و انتقال به گالری',
    reviewPromoteSubtitle: 'عکس‌ها را اضافه و ذخیره کنید تا این پرامت وارد گالری اصلی شود.',
    reviewCountLabel: (c) => `${c} پرامت در حال بررسی`,
    inspPageTitle: 'مرکز الهام',
    inspPageSubtitle:
      'فضایی مستقل برای ذخیره تصاویر الهام‌بخش، توضیح کوتاه، ایده خام و منبع یا لینک قبل از ساخت پرامت کامل.',
    inspNewBtn: 'افزودن الهام جدید',
    inspSearchPlaceholder: 'جستجو در توضیح، ایده خام یا منبع...',
    inspFilterAll: 'همه الهام‌ها',
    inspFilterWithImage: 'دارای تصویر',
    inspFilterTextOnly: 'فقط ایده خام',
    inspCountLabel: (c) => `${c} مورد ذخیره شده`,
    inspEmptyTitle: 'هنوز هیچ الهامی ذخیره نکرده‌اید',
    inspEmptyDesc:
      'تصاویری که دوست دارید، ایده‌های خام و لینک منبع‌شان را اینجا نگه دارید تا هر زمان خواستید بر اساس آن‌ها پرامت بسازید.',
    inspEditorTitleNew: 'افزودن به مرکز الهام',
    inspEditorTitleEdit: 'ویرایش آیتم الهام',
    inspEditorSubtitle:
      'می‌توانید تصویر، توضیح کوتاه، ایده خام یا لینک منبع را به صورت کاملاً آفلاین ذخیره کنید.',
    inspImageLabel: 'تصویر الهام (اختیاری)',
    inspImageDropHint: 'تصویر را اینجا بکشید و رها کنید، با Ctrl+V بچسبانید یا از سیستم انتخاب کنید.',
    inspSelectImageBtn: 'انتخاب تصویر از سیستم',
    inspCaptionLabel: 'توضیح کوتاه کنار تصویر',
    inspCaptionPlaceholder: 'مثلاً: نورپردازی نئون صورتی روی بافت بتنی و انعکاس باران...',
    inspRawIdeaLabel: 'ایده خام',
    inspRawIdeaPlaceholder:
      'ایده اولیه، حس‌وحال، ترکیب‌بندی یا کلمات کلیدی که به ذهنتان رسیده را بنویسید...',
    inspSourceLabel: 'منبع تصویر یا لینک',
    inspSourcePlaceholder: 'https://... یا نام طراح / سایت منبع (مثلاً Pinterest / Behance)',
    inspErrEmptyItem: 'حداقل یک تصویر، توضیح کوتاه یا ایده خام وارد کنید.',
    inspCopyIdea: 'کپی ایده',
    inspOpenSource: 'باز کردن لینک منبع',
    inspCopySource: 'کپی منبع',
    inspSendToReview: 'ساخت پرامت در بررسی',
    inspConfirmDeleteQuestion: 'این آیتم از مرکز الهام حذف شود؟',
    inspRawIdeaBadge: 'ایده خام',
    inspSourceTitle: 'منبع:',
    analyticsPageTitle: 'آمار آرشیو',
    analyticsPageSubtitle:
      'تحلیل کامل نحوه استفاده از آرشیو پرامت‌ها، رشد ماهانه، کپی‌ها و فعالیت هفتگی — کاملاً محلی و بدون ارسال داده به سرور.',
    analyticsOfflineBadge: 'محاسبه ۱۰۰٪ آفلاین و محلی',
    analyticsTotalPrompts: 'کل پرامت‌ها',
    analyticsTotalVariations: 'تعداد Variationها',
    analyticsTotalImages: 'تعداد تصاویر',
    analyticsTotalFavorites: 'علاقه‌مندی‌ها (Favorites)',
    analyticsReviewCount: 'پرامت‌های Review',
    analyticsInspCount: 'آیتم‌های مرکز الهام',
    analyticsMostCopied: 'بیشترین کپی',
    analyticsMostVariations: 'بیشترین Variation',
    analyticsMostImages: 'بیشترین تصاویر',
    analyticsAddedThisMonth: 'افزوده‌شده در این ماه',
    analyticsEditedPrompts: 'پرامت‌های ویرایش‌شده',
    analyticsComponentsTitle: 'اجزا و ساختار استفاده‌شده',
    analyticsComponentsSub: 'پوشش قابلیت‌های آرشیو در پرامت‌های شما',
    analyticsCompMultiVar: 'چندحالتی (Multi-Variation)',
    analyticsCompWithImages: 'دارای تصویر مرجع',
    analyticsCompTextWords: 'مجموع کلمات پرامت‌ها',
    analyticsChartGrowthTitle: 'رشد آرشیو در طول زمان',
    analyticsChartGrowthSub: 'روند تجمعی و ماهانه اضافه‌شدن پرامت‌ها در ۶ ماه اخیر',
    analyticsChartTopUsedTitle: 'پرامت‌های پرکاربرد',
    analyticsChartTopUsedSub: 'برترین پرامت‌ها بر اساس تعداد دفعات کپی',
    analyticsChartTagsTitle: 'پرامت‌ها بر اساس کلیدواژه / Tag',
    analyticsChartTagsSub: 'تگ‌ها و کلیدواژه‌های تکرارشونده استخراج‌شده از متن پرامت‌های شما',
    analyticsChartVarMonthTitle: 'تعداد Variation در هر ماه',
    analyticsChartVarMonthSub: 'تعداد حالت‌های ثبت‌شده در ۶ ماه اخیر',
    analyticsChartCollectionsTitle: 'توزیع بخش‌های آرشیو (محبوب‌ترین بخش)',
    analyticsChartCollectionsSub: 'مقایسه گالری اصلی، علاقه‌مندی‌ها، در حال بررسی و مرکز الهام',
    analyticsChartWeeklyTitle: 'فعالیت هفتگی (۷ روز اخیر)',
    analyticsChartWeeklySub: 'ثبت، ویرایش، کپی پرامت و الهام در ۷ روز گذشته',
    analyticsLegendPublished: 'گالری اصلی',
    analyticsLegendFavorites: 'علاقه‌مندی‌ها',
    analyticsLegendReview: 'در حال بررسی',
    analyticsLegendInspiration: 'مرکز الهام',
    analyticsWeeklyCreates: 'ساخت جدید',
    analyticsWeeklyEdits: 'ویرایش',
    analyticsWeeklyCopies: 'کپی',
    analyticsWeeklyTotal: 'مجموع فعالیت',
    analyticsNoDataYet: 'هنوز داده‌ای برای نمایش در این نمودار ثبت نشده است.',
    analyticsNoCopiesYet: 'هنوز هیچ پرامتی کپی نشده است؛ با کپی کردن پرامت‌ها اینجا پر می‌شود.',
    analyticsNoTagsYet: 'با افزودن متن پرامت یا #تگ، کلیدواژه‌های پرتکرار اینجا نمایش داده می‌شوند.',
    analyticsCumulativeLabel: 'کل تجمعی',
    analyticsMonthlyAddedLabel: 'اضافه‌شده در ماه',
    analyticsCopiesUnit: (n) => `${n} کپی`,
    analyticsVarsUnit: (n) => `${n} حالت`,
    analyticsImgsUnit: (n) => `${n} تصویر`,
    analyticsPromptsUnit: (n) => `${n} پرامت`,
  },
  en: {
    appName: 'Prompt Gallery',
    appTitleTag: 'گالری پرامت Prompt Gallery',
    menuLabel: 'Menu',
    navGallery: 'Gallery',
    navReview: 'Under Review',
    navInspiration: 'Inspiration Hub',
    navAnalytics: 'Prompt Analytics',
    navBackup: 'Settings',
    navUsers: 'Users & Profiles',
    switchUserLock: 'Switch User / Lock',
    newPrompt: 'New Prompt',
    searchPlaceholder: 'Search by prompt name or text...',
    clearSearch: 'Clear search',
    slideshowLabel: 'Auto Slideshow',
    slideshowSpeedFast: 'Fast (1.2s)',
    slideshowSpeedBalanced: 'Balanced (2.2s)',
    slideshowSpeedSlow: 'Slow (3.8s)',
    grid2: 'Large Grid (2 columns)',
    grid3: 'Medium Grid (3 columns)',
    grid4: 'Compact Grid (4 columns)',
    allPrompts: 'All Prompts',
    favoritesOnly: 'Favorites',
    sortLabel: 'Sort by',
    sortNewest: 'Newest',
    sortOldest: 'Oldest',
    sortMostUsed: 'Most Used',
    sortAZ: 'A–Z',
    countPrompts: (p, i) => `${p} prompts · ${i} local images`,
    emptyNoPromptsTitle: 'No prompts saved yet',
    emptyNoPromptsDesc:
      'Save your first prompt with multiple variations and 5 original preview images—stored 100% offline on your computer.',
    emptyFilteredTitle: 'No matching prompts found',
    emptyFilteredDesc: 'Try clearing your search or create a new prompt.',
    showAllPrompts: 'Show All Prompts',
    addFirstPrompt: 'Add New Prompt',
    offlineBanner: 'Offline Mode — Running from Local Database',
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    switchToEn: 'EN',
    switchToFa: 'FA',
    guestUserName: 'Guest',
    guestUserSub: 'Open workspace without password',
    loginTitle: 'Select Your Profile',
    loginSubtitle: 'Choose a profile to continue or enter as Guest.',
    continueAsGuest: 'Continue as Guest',
    createUserBtn: 'Create New Profile',
    enterPasswordPrompt: (name) => `Password for ${name}`,
    passwordPlaceholder: 'Enter password...',
    unlockBtn: 'Unlock Workspace',
    backToUsers: 'Back to Profiles',
    wrongPassword: 'Incorrect password.',
    passwordProtectedLabel: 'Password Protected',
    noPasswordLabel: 'No Password',
    usersModalTitle: 'Users & Passwords',
    usersModalSubtitle:
      'Profiles are completely optional. Each profile keeps its own prompts and optional password.',
    newUserNameLabel: 'Profile Name *',
    newUserNamePlaceholder: 'e.g. Alex or Studio',
    newUserPasswordLabel: 'Password (Optional)',
    newUserPasswordPlaceholder: 'Leave blank for no password',
    newUserColorLabel: 'Profile Color',
    transferGuestLabel: (c) => `Move ${c} existing Guest prompts to this profile`,
    createProfileSubmit: 'Create Profile',
    userNameRequired: 'Please enter a profile name.',
    editUserPasswordPlaceholder: 'New password (blank = keep current)',
    saveChanges: 'Save',
    removePasswordBtn: 'Remove Password',
    deleteUserBtn: 'Delete User',
    activeNowLabel: 'Active',
    switchToUserBtn: 'Switch Here',
    adminBadge: 'Admin',
    adminPasswordImmutableHint: 'Only the Admin themselves can change the Admin password.',
    firstUserAdminHint:
      'Important Warning: You are creating the Admin account! Choose your password carefully—only the Admin themselves can change this password later, and other users cannot modify it.',
    onlySelfManageHint:
      'The first created user is Admin and can manage all users. Guest and regular users cannot change passwords or delete other profiles (each user can only manage their own account).',
    confirmSelfDeleteQuestion: 'Delete your account and its prompts?',
    confirmDeleteUserQuestion: (name) => `Delete "${name}" and all of their prompts?`,
    restoreUsersNotice: (u) => ` (${u} user profiles restored)`,
    noPreviewImage: 'No preview image',
    variationsCount: (c) => `${c} ${c === 1 ? 'variation' : 'variations'}`,
    variationDefaultLabel: (i) => `Variation ${i}`,
    noPromptText: 'No prompt text added.',
    copyPrompt: 'Copy Prompt',
    copied: 'Copied',
    viewDetails: 'View',
    editPrompt: 'Edit prompt',
    favoriteAdd: 'Add to favorites',
    favoriteRemove: 'Remove from favorites',
    copyCountTitle: 'Copy / usage count',
    copyCountLabel: (c) => `${c} ${c === 1 ? 'use' : 'uses'}`,
    editorTitleNew: 'New Prompt',
    editorTitleEdit: 'Edit Prompt & Variations',
    editorSubtitle:
      'Only the prompt name, text, and original-quality images are stored locally offline.',
    close: 'Close',
    promptNameLabel: 'Prompt Name *',
    promptNamePlaceholder: 'e.g. Brutalist Concrete Atrium at Sunset',
    variationsHeading: (c) => `Variations (${c})`,
    variationsSubheading: 'Each variation holds its own prompt text and up to 5 original preview images.',
    duplicateVariation: 'Duplicate Variation',
    addVariation: 'Add Variation',
    variationNameLabel: 'Variation Name',
    variationNamePlaceholder: 'e.g. Variation 1 or Golden Light',
    promptTextLabel: 'Prompt Text',
    promptTextPlaceholder: 'Enter your prompt text here...',
    imagesHeading: '5 Original Preview Images (Left to Right: 1 to 5)',
    imagesHint: 'Drag & drop up to 5 images at once, or press Ctrl+V to paste.',
    imagesAspectRatioTip:
      'Recommended aspect ratio: 4:3 landscape (e.g., 1600×1200 or 1200×900 px) — fits card frames cleanly with zero cropping.',
    slotImageLabel: (n) => `Image ${n}`,
    removeImage: 'Remove image',
    moveLeft: 'Move left',
    moveRight: 'Move right',
    changeImage: 'Replace',
    pickMultipleImages: 'Select multiple images from disk',
    cancel: 'Cancel',
    saveOffline: 'Save to Local DB',
    saving: 'Saving...',
    errTitleRequired: 'Please enter a prompt name.',
    errSaveImage: 'Failed to save one of the images.',
    errSavePrompt: 'Failed to save prompt to local database.',
    imageCounter: (curr, tot) => `Image ${curr} of ${tot}`,
    emptySlot: 'Empty image slot',
    prevImage: 'Previous image',
    nextImage: 'Next image',
    savedVariations: (c) => `Saved Variations (${c})`,
    copyFull: 'Copy Prompt',
    edit: 'Edit',
    duplicateCard: 'Duplicate',
    deletePrompt: 'Delete',
    confirmDeleteQuestion: 'Delete this prompt and its images?',
    confirmDeleteYes: 'Delete Forever',
    storageTitle: 'Settings',
    storageSubtitle:
      'Customize appearance and language, manage local offline storage, and back up your archive at original quality.',
    settingsAppearanceTitle: 'Appearance & Language',
    settingsAppearanceDesc: 'Choose light or dark mode and switch the interface language.',
    settingsThemeLabel: 'Theme Mode',
    settingsLanguageLabel: 'Interface Language',
    langPersian: 'فارسی (Persian)',
    langEnglish: 'English',
    statPrompts: 'Prompts',
    statVariations: 'Variations',
    statImages: 'Original Images',
    statSize: 'Image Storage Used',
    windowsStorageStatus: 'Local Disk Persistence',
    persistedLabel: 'Protected (Persistent)',
    normalStorageLabel: 'Standard Mode',
    quotaEstimate: (f) => `Available local storage quota: ~${f}`,
    quotaFallback: 'High-capacity offline storage backed by your system drive',
    lockPersistent: 'Lock Persistent Storage',
    persistEnabledMsg: 'Persistent storage enabled; your OS will not auto-evict this database.',
    persistWarnMsg: 'Persistent storage helps protect local offline data against automatic cleanup.',
    folderBackupTitle: 'Folder Backup (Notes + Original Images)',
    folderBackupDesc:
      'Creates one main backup folder containing a dedicated subfolder per prompt, prompt.txt notes, and original images.',
    backupScopeAdminNote: 'Admin Access: Full backup includes all user profiles and all prompts.',
    backupScopePersonalNote: (ownerLabel) =>
      `Scoped Backup (${ownerLabel}): Exports only prompts and data belonging to this account.`,
    btnDirectFolderBackup: 'Save Folder Directly to Disk',
    btnZipFolderBackup: 'Download Backup Folder (.zip)',
    folderBackupSuccess: (folders, files) =>
      `Saved folder backup with ${folders} prompt folders and ${files} files.`,
    zipBackupSuccess: (prompts, images) =>
      `Downloaded ZIP folder backup containing ${prompts} prompt folders and ${images} original images.`,
    restoreTitle: 'Restore Backup',
    restoreDesc:
      'Select the exact .zip backup you downloaded (or backup folder / .json) to restore your library, users, passwords, and exact ordering.',
    mergeMode: 'Merge with existing',
    replaceMode: 'Replace all (exact)',
    replaceModeAdminOnly: 'Full replace is restricted to Admin.',
    btnSelectZipOrJsonBackup: 'Restore Backup (.zip / .json)',
    btnSelectBackupFolder: 'Restore from Backup Folder',
    btnDownloadJsonBackup: 'Export Single Archive (.json)',
    restoreSuccess: (p, i) => `Successfully restored ${p} prompts and ${i} images in exact order.`,
    resetCountersTitle: 'Reset Prompt Copy Counters',
    resetCountersDesc:
      'Resets all prompt copy/usage counters (eye icon counts) back to zero across the archive.',
    btnResetCounters: 'Reset All Counters',
    confirmResetCounters: 'Confirm Reset All Counters',
    resetCountersSuccess: (c) => `Reset copy counters to zero for ${c} prompts.`,
    adminOnlyLockBadge: 'Locked · Admin Only',
    adminOnlyFeatureHint: 'This action is locked and only available when signed in as Admin.',
    dangerTitle: 'Clear Local Database',
    dangerDesc: 'Permanently removes all saved prompts, users, and images from this app.',
    btnClearAll: 'Clear Database',
    confirmClearAll: 'Confirm Delete All',
    clearSuccess: 'All local prompts, users, and images have been cleared.',
    reviewPageTitle: 'Prompts Under Review',
    reviewPageSubtitle:
      'Stage prompt ideas and variations you plan to render later. Only prompt names and variations are stored here—no images required yet.',
    reviewNewBtn: 'Add Review Prompt',
    reviewSearchPlaceholder: 'Search prompts under review...',
    reviewEmptyTitle: 'No prompts under review yet',
    reviewEmptyDesc:
      'Save prompt ideas and variations here first without images, then attach preview images whenever ready to move them to the main gallery.',
    reviewEditorTitleNew: 'New Prompt Under Review',
    reviewEditorTitleEdit: 'Edit Prompt Under Review',
    reviewEditorSubtitle: 'Stores only the prompt name and variations (no image upload section).',
    reviewPromoteBtn: 'Add Images & Move to Gallery',
    reviewPromoteSubtitle: 'Attach preview images and save to move this prompt into the main gallery.',
    reviewCountLabel: (c) => `${c} under review`,
    inspPageTitle: 'Inspiration Hub',
    inspPageSubtitle:
      'A standalone space to save reference images, short captions, raw unfinished ideas, and image sources or links before crafting full prompts.',
    inspNewBtn: 'Add Inspiration',
    inspSearchPlaceholder: 'Search captions, raw ideas, or sources...',
    inspFilterAll: 'All Items',
    inspFilterWithImage: 'With Image',
    inspFilterTextOnly: 'Raw Ideas Only',
    inspCountLabel: (c) => `${c} ${c === 1 ? 'item' : 'items'}`,
    inspEmptyTitle: 'Your Inspiration Hub is empty',
    inspEmptyDesc:
      'Save intriguing visuals, quick notes, unfinished ideas, and source URLs here offline so you can turn them into full prompts later.',
    inspEditorTitleNew: 'Add Inspiration',
    inspEditorTitleEdit: 'Edit Inspiration',
    inspEditorSubtitle:
      'Store a reference image, short caption, raw idea, and source link 100% offline.',
    inspImageLabel: 'Reference Image (Optional)',
    inspImageDropHint: 'Drag & drop an image, press Ctrl+V to paste, or pick from disk.',
    inspSelectImageBtn: 'Select Image from Disk',
    inspCaptionLabel: 'Short Caption / Note',
    inspCaptionPlaceholder: 'e.g. Moody cyan rim lighting on wet brutalist concrete...',
    inspRawIdeaLabel: 'Raw Idea',
    inspRawIdeaPlaceholder:
      'Jot down rough thoughts, mood, framing, or visual ingredients you want to explore later...',
    inspSourceLabel: 'Source or Reference Link',
    inspSourcePlaceholder: 'https://... or source name (e.g. Pinterest, Behance, ArtStation)',
    inspErrEmptyItem: 'Please provide at least an image, a short caption, or a raw idea.',
    inspCopyIdea: 'Copy Idea',
    inspOpenSource: 'Open Source Link',
    inspCopySource: 'Copy Source',
    inspSendToReview: 'Draft Prompt',
    inspConfirmDeleteQuestion: 'Delete this inspiration item?',
    inspRawIdeaBadge: 'Raw Idea',
    inspSourceTitle: 'Source:',
    analyticsPageTitle: 'Prompt Analytics',
    analyticsPageSubtitle:
      'Insights into how you build and use your prompt archive, monthly growth, copies, and weekly activity — computed 100% locally offline.',
    analyticsOfflineBadge: '100% Local Offline Analytics',
    analyticsTotalPrompts: 'Total Prompts',
    analyticsTotalVariations: 'Total Variations',
    analyticsTotalImages: 'Total Images',
    analyticsTotalFavorites: 'Favorites',
    analyticsReviewCount: 'Review Prompts',
    analyticsInspCount: 'Inspiration Items',
    analyticsMostCopied: 'Most Copied',
    analyticsMostVariations: 'Most Variations',
    analyticsMostImages: 'Most Images',
    analyticsAddedThisMonth: 'Added This Month',
    analyticsEditedPrompts: 'Edited Prompts',
    analyticsComponentsTitle: 'Archive Structure & Usage',
    analyticsComponentsSub: 'Coverage of variations, media, and prompt volume',
    analyticsCompMultiVar: 'Multi-Variation Prompts',
    analyticsCompWithImages: 'Prompts with Images',
    analyticsCompTextWords: 'Total Prompt Words',
    analyticsChartGrowthTitle: 'Archive Growth Over Time',
    analyticsChartGrowthSub: 'Cumulative archive size and monthly additions over the last 6 months',
    analyticsChartTopUsedTitle: 'Most Used Prompts',
    analyticsChartTopUsedSub: 'Top prompts ranked by local copy count',
    analyticsChartTagsTitle: 'Prompts per Tag / Keyword',
    analyticsChartTagsSub: 'Hashtags & recurring visual keywords extracted from your prompts',
    analyticsChartVarMonthTitle: 'Variations per Month',
    analyticsChartVarMonthSub: 'Total variations added across the last 6 months',
    analyticsChartCollectionsTitle: 'Most Popular Section / Collection',
    analyticsChartCollectionsSub: 'Distribution across Gallery, Favorites, Under Review & Inspiration Hub',
    analyticsChartWeeklyTitle: 'Weekly Activity (Last 7 Days)',
    analyticsChartWeeklySub: 'Creations, edits, copies, and inspirations over the past 7 days',
    analyticsLegendPublished: 'Published Gallery',
    analyticsLegendFavorites: 'Favorites',
    analyticsLegendReview: 'Under Review',
    analyticsLegendInspiration: 'Inspiration Hub',
    analyticsWeeklyCreates: 'Created',
    analyticsWeeklyEdits: 'Edited',
    analyticsWeeklyCopies: 'Copied',
    analyticsWeeklyTotal: 'Total actions',
    analyticsNoDataYet: 'No data recorded for this chart yet.',
    analyticsNoCopiesYet: 'No prompts copied yet — copy prompts from the gallery to populate rankings.',
    analyticsNoTagsYet: 'Add prompt texts or #tags to see top keywords here.',
    analyticsCumulativeLabel: 'Cumulative Total',
    analyticsMonthlyAddedLabel: 'Added in Month',
    analyticsCopiesUnit: (n) => `${n} ${n === 1 ? 'copy' : 'copies'}`,
    analyticsVarsUnit: (n) => `${n} ${n === 1 ? 'var' : 'vars'}`,
    analyticsImgsUnit: (n) => `${n} ${n === 1 ? 'img' : 'imgs'}`,
    analyticsPromptsUnit: (n) => `${n} ${n === 1 ? 'prompt' : 'prompts'}`,
  },
};
