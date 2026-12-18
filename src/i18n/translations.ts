import { ConfidenceLevel, InputMethod, UILanguage } from '../types';

export interface TranslationDictionary {
  brandName: string;
  nav: {
    finder: string;
    translate: string;
    history: string;
    favorites: string;
    newSearch: string;
  };
  hero: {
    headline: string;
    subtitle: string;
    readyState: string;
    listeningState: string;
    analyzingState: string;
  };
  controls: {
    languageLabel: string;
    themeToDark: string;
    themeToLight: string;
  };
  onboarding: {
    title: string;
    dismiss: string;
    steps: Array<{ title: string; description: string }>;
  };
  tabs: {
    youtube: string;
    file: string;
    mic: string;
    text: string;
    social: string;
  };
  youtubeTab: {
    label: string;
    placeholder: string;
    startTimeLabel: string;
    startTimePlaceholder: string;
    startTimeHint: string;
    submit: string;
    socialWarningTitle: string;
    socialWarningBody: string;
    goToSocialHelp: string;
    goToFileUpload: string;
  };
  fileTab: {
    dropTitle: string;
    dropSubtitle: string;
    formatsHint: string;
    chooseFile: string;
    removeFile: string;
    uploading: string;
    submit: string;
    previewLabel: string;
    fileSizeUnit: string;
  };
  micTab: {
    idleTitle: string;
    idleSubtitle: string;
    durationLabel: string;
    secondsSuffix: string;
    unlimitedLabel: string;
    startRecord: string;
    stopEarly: string;
    recordingTitle: string;
    analyzingRecording: string;
    permissionDenied: string;
    unsupportedBrowser: string;
    tooShort: string;
  };
  textTab: {
    label: string;
    placeholder: string;
    hint: string;
    submit: string;
  };
  socialTab: {
    title: string;
    subtitle: string;
    inputLabel: string;
    inputPlaceholder: string;
    detectedNotice: string;
    steps: Array<{ title: string; description: string }>;
    switchToUpload: string;
  };
  loading: {
    messages: [string, string, string];
    cancel: string;
  };
  result: {
    foundHeading: string;
    notFoundHeading: string;
    notFoundSubtitle: string;
    confidenceLabel: string;
    confidence: Record<ConfidenceLevel, string>;
    albumUnknown: string;
    yearUnknown: string;
    howIdentified: string;
    openYoutube: string;
    searchYoutube: string;
    searchSpotify: string;
    searchApple: string;
    copy: string;
    copied: string;
    share: string;
    addFavorite: string;
    removeFavorite: string;
    lyricsThemeTitle: string;
    similarSongsTitle: string;
    alternativesTitle: string;
    tryAgainBtn: string;
    refineTitle: string;
    refineStartTime: string;
    refineLyrics: string;
    refineGenre: string;
    refineLanguage: string;
    refineSubmit: string;
    refineCancel: string;
    groundingSourcesTitle: string;
    inputMethodNames: Record<InputMethod, string>;
  };
  history: {
    title: string;
    favoritesTitle: string;
    searchPlaceholder: string;
    dateFilters: {
      all: string;
      today: string;
      week: string;
      month: string;
    };
    emptyHistory: string;
    emptyFavorites: string;
    exportCsv: string;
    clearHistory: string;
    deleteItem: string;
    openResult: string;
    confirmClearTitle: string;
    confirmClearBody: string;
    confirmClearYes: string;
    confirmClearNo: string;
    csvHeaders: {
      title: string;
      artist: string;
      album: string;
      year: string;
      youtubeUrl: string;
      date: string;
      inputMethod: string;
    };
  };
  liveTranslate: {
    title: string;
    subtitle: string;
    targetLangLabel: string;
    voiceLabel: string;
    voiceMirror: string;
    startBtn: string;
    stopBtn: string;
    connecting: string;
    connected: string;
    disconnected: string;
    inputTranscriptTitle: string;
    outputTranscriptTitle: string;
    emptyInput: string;
    emptyOutput: string;
    clearTranscripts: string;
    micHint: string;
    errorConnection: string;
    errorMic: string;
  };
  errors: {
    invalidYoutubeUrl: string;
    emptyTextQuery: string;
    fileTooLarge: string;
    unsupportedFileType: string;
    noFileSelected: string;
    networkError: string;
    serverError: string;
    parseError: string;
    apiKeyError: string;
    quotaError: string;
    telegramNotSubscribed: string;
    telegramBotNotConfigured: string;
  };
  telegramGate: {
    title: string;
    subtitle: string;
    channelHandle: string;
    subscribeBtn: string;
    confirmBtn: string;
    checking: string;
    cancelBtn: string;
    userIdLabel: string;
    userIdPlaceholder: string;
    userIdHint: string;
    notSubscribedError: string;
    missingUserIdError: string;
    invalidUserIdError: string;
    botNotConfiguredError: string;
    botAdminRequiredError: string;
    bannerText: string;
    subscribedBadge: string;
  };
  footer: {
    note: string;
  };
}

export const TRANSLATIONS: Record<UILanguage, TranslationDictionary> = {
  uz: {
    brandName: "QO'SHIQ IZLOVCHI",
    nav: {
      finder: "Qo'shiq izlash",
      translate: "Jonli tarjima",
      history: "Tarix",
      favorites: "Sevimlilar",
      newSearch: "Yangi qidiruv",
    },
    hero: {
      headline: "Videodagi qo'shiqni 10 soniyada toping",
      subtitle:
        "YouTube havolasi, audio yoki video fayl, mikrofon yozuvi yoxud eslab qolgan so'zlaringiz orqali qo'shiq nomi, ijrochisi va haqiqiy YouTube havolasini aniqlang.",
      readyState: "Tahlilga tayyor",
      listeningState: "Mikrofon tinglamoqda",
      analyzingState: "Musiqa tahlil qilinmoqda",
    },
    controls: {
      languageLabel: "Interfeys tili",
      themeToDark: "Tungi rejimga o'tish",
      themeToLight: "Kunduzgi rejimga o'tish",
    },
    onboarding: {
      title: "Qanday ishlaydi?",
      dismiss: "Tushunarli",
      steps: [
        {
          title: "1. Manbani tanlang",
          description:
            "YouTube havolasini joylang, istalgan hajmdagi fayl yuklang, mikrofonga qo'shiqni eshittiring yoki so'zlarini yozing.",
        },
        {
          title: "2. Qidiruvga asoslangan tahlil",
          description:
            "Sun'iy intellekt audio va videoni Google Qidiruv natijalari bilan solishtirib, aniq nom va ijrochini tekshiradi.",
        },
        {
          title: "3. Haqiqiy havola va tarix",
          description:
            "Tasdiqlangan YouTube havolasini oching, o'xshash qo'shiqlarni ko'ring va sevimlilarni CSV formatida saqlang.",
        },
      ],
    },
    tabs: {
      youtube: "YouTube havola",
      file: "Fayl yuklash",
      mic: "Mikrofon",
      text: "So'z yoki tavsif bilan",
      social: "Instagram / Facebook / TikTok",
    },
    youtubeTab: {
      label: "Ommaviy YouTube video havolasi",
      placeholder: "https://www.youtube.com/watch?v=... yoki youtu.be/...",
      startTimeLabel: "Qo'shiq boshlanadigan soniya (ixtiyoriy)",
      startTimePlaceholder: "Masalan: 45",
      startTimeHint:
        "Agar qo'shiq videoning ma'lum daqiqasida yangrasa, soniyasini kiriting.",
      submit: "Qo'shiqni topish",
      socialWarningTitle: "Bu ijtimoiy tarmoq havolasi",
      socialWarningBody:
        "Brauzer cheklovlari sababli Instagram, Facebook va TikTok havolalaridan audioni to'g'ridan-to'g'ri yuklab olib bo'lmaydi. Videoni qurilmangizga saqlab, fayl ko'rinishida yuklang.",
      goToSocialHelp: "Batafsil yo'riqnoma",
      goToFileUpload: "Fayl yuklashga o'tish",
    },
    fileTab: {
      dropTitle: "Audio yoki video faylni shu yerga tashlang",
      dropSubtitle: "yoki qurilmadan tanlash uchun bosing",
      formatsHint: "Qo'llab-quvvatlanadi: MP3, WAV, M4A, MP4, MOV, WEBM (hajmi cheklanmagan)",
      chooseFile: "Fayl tanlash",
      removeFile: "Olib tashlash",
      uploading: "Yuklanmoqda va tahlilga yuborilmoqda...",
      submit: "Faylni tahlil qilish",
      previewLabel: "Tanlangan fayl",
      fileSizeUnit: "MB",
    },
    micTab: {
      idleTitle: "Qo'shiqni mikrofonga yaqinlashtiring",
      idleSubtitle:
        "Cheksiz yoki belgilangan vaqt davomida yozib oling. Yozuv tugashi bilan tahlil boshlanadi.",
      durationLabel: "Yozish davomiyligi",
      secondsSuffix: "soniya",
      unlimitedLabel: "Cheksiz",
      startRecord: "Tinglashni boshlash",
      stopEarly: "To'xtatish va tahlil qilish",
      recordingTitle: "Musiqa yozib olinmoqda...",
      analyzingRecording: "Yozib olingan audio tahlil qilinmoqda...",
      permissionDenied:
        "Mikrofonga ruxsat berilmadi. Brauzer manzil satri yonidagi qulf belgisidan mikrofon ruxsatini yoqing va qayta urinib ko'ring.",
      unsupportedBrowser:
        "Ushbu brauzer mikrofon orqali audio yozishni qo'llab-quvvatlamaydi. Iltimos, 'Fayl yuklash' bo'limidan foydalaning.",
      tooShort: "Yozuv juda qisqa bo'ldi. Iltimos, kamida 3–5 soniya yozib oling.",
    },
    textTab: {
      label: "Qo'shiq so'zlari yoki tavsifi",
      placeholder:
        "Masalan: eslab qolgan satrlar (o'zbek, rus, ingliz, turk, hind, koreys tilida) yoki tavsif: 'sekin ritmdagi, ayol ovozida, pianino bilan kuylangan qo'shiq...'",
      hint: "Qancha ko'p detal (til, janr, klipdagi sahna, kayfiyat) yozsangiz, natija shuncha aniq bo'ladi.",
      submit: "Matn bo'yicha izlash",
    },
    socialTab: {
      title: "Instagram, Facebook va TikTok videolari uchun yo'riqnoma",
      subtitle:
        "Ilova to'liq brauzerda ishlaydi va ushbu platformalar tashqi yuklab olishni cheklaydi. Shu bois havoladan to'g'ridan-to'g'ri audio olinmaydi — ammo videoni fayl sifatida yuklab 10 soniyada topishingiz mumkin.",
      inputLabel: "Havolani tekshirish (ixtiyoriy)",
      inputPlaceholder: "https://www.instagram.com/reel/... yoki tiktok.com/...",
      detectedNotice:
        "Ha, bu platforma havolasi to'g'ridan-to'g'ri o'qilmaydi. Quyidagi 3 oddiy qadamni bajaring:",
      steps: [
        {
          title: "1-qadam: Videoni saqlang",
          description:
            "Instagram, TikTok yoki Facebook'da videoni telefoningiz yoki kompyuteringizga saqlab oling.",
        },
        {
          title: "2-qadam: 'Fayl yuklash' bo'limini oching",
          description:
            "Pastdagi tugmani bosib fayl yuklash oynasiga o'ting.",
        },
        {
          title: "3-qadam: Videoni yuklang",
          description:
            "Saqlangan MP4 yoki MOV faylni yuklang — sun'iy intellekt undagi fon musiqasini aniqlab beradi.",
        },
      ],
      switchToUpload: "'Fayl yuklash' bo'limiga o'tish",
    },
    loading: {
      messages: [
        "Audio tahlil qilinmoqda...",
        "Qidiruv natijalari tekshirilmoqda...",
        "Havola tayyorlanmoqda...",
      ],
      cancel: "Bekor qilish",
    },
    result: {
      foundHeading: "Topilgan qo'shiq",
      notFoundHeading: "Aniq topilmadi",
      notFoundSubtitle:
        "Qo'shiqni yuz foiz ishonch bilan tasdiqlash imkoni bo'lmadi. Quyida eng yaqin 3 ta taxmin keltirilgan.",
      confidenceLabel: "Ishonch darajasi",
      confidence: {
        high: "Yuqori",
        medium: "O'rta",
        low: "Past",
      },
      albumUnknown: "Albom ma'lumoti topilmadi",
      yearUnknown: "Yil noma'lum",
      howIdentified: "Qanday aniqlandi",
      openYoutube: "▶ YouTube'da ochish",
      searchYoutube: "▶ YouTube'da qidirish",
      searchSpotify: "Spotify'da qidirish",
      searchApple: "Apple Music'da qidirish",
      copy: "Nusxalash",
      copied: "Nusxalandi",
      share: "Ulashish",
      addFavorite: "Sevimlilarga qo'shish",
      removeFavorite: "Sevimlilardan olish",
      lyricsThemeTitle: "Qo'shiq so'zlari haqida",
      similarSongsTitle: "O'xshash qo'shiqlar",
      alternativesTitle: "Boshqa variantlar",
      tryAgainBtn: "Yana urinish",
      refineTitle: "Qidiruvni aniqlashtirish",
      refineStartTime: "Qo'shiq boshlanadigan soniya",
      refineLyrics: "Eslab qolingan so'z parchasi",
      refineGenre: "Janr (masalan: pop, rep, milliy, rok)",
      refineLanguage: "Qo'shiq tili",
      refineSubmit: "Qayta tekshirish",
      refineCancel: "Yopish",
      groundingSourcesTitle: "Tekshirilgan manbalar",
      inputMethodNames: {
        youtube: "YouTube havola",
        file: "Fayl yuklash",
        mic: "Mikrofon",
        text: "So'z yoki tavsif",
        social: "Ijtimoiy tarmoq",
      },
    },
    history: {
      title: "Qidiruv tarixi",
      favoritesTitle: "Sevimli qo'shiqlar",
      searchPlaceholder: "Qo'shiq nomi yoki ijrochi bo'yicha qidirish...",
      dateFilters: {
        all: "Barchasi",
        today: "Bugun",
        week: "So'nggi 7 kun",
        month: "So'nggi 30 kun",
      },
      emptyHistory: "Hozircha qidiruv tarixi bo'sh. Birinchi qo'shiqni izlab ko'ring.",
      emptyFavorites:
        "Sevimlilar ro'yxati bo'sh. Yoqqan qo'shiq kartochkasidagi yurakcha tugmasini bosing.",
      exportCsv: "CSV yuklab olish",
      clearHistory: "Tarixni tozalash",
      deleteItem: "O'chirish",
      openResult: "Ko'rish",
      confirmClearTitle: "Tarixni tozalashni tasdiqlaysizmi?",
      confirmClearBody:
        "Sevimlilarga qo'shilmagan barcha qidiruv natijalari tarixdan o'chiriladi. Bu amalni ortga qaytarib bo'lmaydi.",
      confirmClearYes: "Ha, tozalash",
      confirmClearNo: "Bekor qilish",
      csvHeaders: {
        title: "Qo'shiq nomi",
        artist: "Ijrochi",
        album: "Albom",
        year: "Yil",
        youtubeUrl: "YouTube havola",
        date: "Sana",
        inputMethod: "Usul",
      },
    },
    liveTranslate: {
      title: "Jonli nutq tarjimoni",
      subtitle:
        "Videodagi suhbat, intervyu yoki xorijiy tildagi nutqni real vaqtda ovozli va matnli tarjima qiling.",
      targetLangLabel: "Tarjima tili",
      voiceLabel: "Tarjimon ovozi",
      voiceMirror: "Asl ovozni aks ettirish (tavsiya etiladi)",
      startBtn: "Jonli tarjimani boshlash",
      stopBtn: "Tarjimani to'xtatish",
      connecting: "Ulanmoqda...",
      connected: "Jonli tarjima faol",
      disconnected: "Ulanmagan",
      inputTranscriptTitle: "Eshitilgan nutq",
      outputTranscriptTitle: "Ovozli tarjima",
      emptyInput: "Gapiring yoki audio qo'ying — matn shu yerda paydo bo'ladi.",
      emptyOutput: "Tarjima qilingan matn va ovoz real vaqtda shu yerda chiqadi.",
      clearTranscripts: "Matnni tozalash",
      micHint: "Mikrofon 16 kHz PCM formatda uzatiladi va 24 kHz ovozda qayta ijro etiladi.",
      errorConnection: "Jonli tarjima serveriga ulanishda xatolik yuz berdi.",
      errorMic: "Mikrofonga ruxsat olinmadi. Brauzer sozlamalarini tekshiring.",
    },
    errors: {
      invalidYoutubeUrl:
        "Iltimos, to'g'ri YouTube havolasini kiriting (masalan: youtube.com/watch?v=... yoki youtu.be/...).",
      emptyTextQuery:
        "Iltimos, qo'shiq so'zlarini yoki kamida bir nechta tavsiflovchi so'zni kiriting.",
      fileTooLarge: "Fayl hajmi 20 MB dan oshmasligi kerak.",
      unsupportedFileType:
        "Faqat MP3, WAV, M4A, MP4, MOV yoki WEBM formatidagi fayllar qabul qilinadi.",
      noFileSelected: "Iltimos, avval audio yoki video fayl tanlang.",
      networkError: "Tarmoq bilan bog'lanishda xatolik yuz berdi. Qaytadan urinib ko'ring.",
      serverError: "Tahlil vaqtida kutilmagan xatolik yuz berdi. Iltimos, qayta urinib ko'ring.",
      parseError: "Natijani qayta ishlashda xatolik yuz berdi. Qayta urinib ko'ring.",
      apiKeyError:
        "API kalit sozlanmagan yoki yaroqsiz. Settings > Secrets bo'limini tekshiring.",
      quotaError:
        "So'rovlar limiti vaqtincha tugadi. Biroz kutib, qayta urinib ko'ring.",
      telegramNotSubscribed:
        "Qo'shiq qidirish uchun avval @humoyun1blog kanaliga obuna bo'ling va tasdiqlang.",
      telegramBotNotConfigured:
        "Telegram obunasini tekshirish uchun serverda TELEGRAM_BOT_TOKEN sozlanmagan.",
    },
    telegramGate: {
      title: "Davom etish uchun Telegram kanalga obuna bo'ling",
      subtitle:
        "Qo'shiq qidirishdan oldin @humoyun1blog Telegram kanaliga obuna bo'ling va obunangizni tekshiring.",
      channelHandle: "@humoyun1blog",
      subscribeBtn: "@humoyun1blog kanaliga obuna bo'lish",
      confirmBtn: "Obunani tekshirish va davom etish",
      checking: "Tekshirilmoqda...",
      cancelBtn: "Bekor qilish",
      userIdLabel: "Telegram ID raqamingiz",
      userIdPlaceholder: "Masalan: 123456789",
      userIdHint: "Raqamli ID ni Telegram'dagi @userinfobot orqali bilib olishingiz mumkin.",
      notSubscribedError:
        "Siz hali @humoyun1blog kanaliga obuna bo'lmagansiz. Iltimos, avval kanalga obuna bo'ling va qayta tekshiring.",
      missingUserIdError: "Iltimos, tekshirish uchun raqamli Telegram ID raqamingizni kiriting.",
      invalidUserIdError: "Telegram ID faqat raqamlardan iborat bo'lishi kerak (masalan: 123456789).",
      botNotConfiguredError:
        "Haqiqiy obunani tekshirish uchun serverda TELEGRAM_BOT_TOKEN sozlanmagan (Settings > Secrets bo'limiga bot tokenini kiriting va botni @humoyun1blog kanaliga admin qiling). Token bo'lmasa obuna soxta tasdiqlanmaydi.",
      botAdminRequiredError:
        "Tekshiruvchi bot @humoyun1blog kanalida admin emas. Kanal egasi botni @humoyun1blog kanaliga administrator qilib qo'shishi kerak.",
      bannerText: "Qo'shiq izlashdan oldin @humoyun1blog Telegram kanaliga obuna bo'ling.",
      subscribedBadge: "@humoyun1blog obunasi tasdiqlangan",
    },
    footer: {
      note: "QO'SHIQ IZLOVCHI — Google Qidiruv ma'lumotlariga asoslangan musiqa aniqlash xizmati.",
    },
  },

  ru: {
    brandName: "QO'SHIQ IZLOVCHI",
    nav: {
      finder: "Поиск песен",
      translate: "Живой перевод",
      history: "История",
      favorites: "Избранное",
      newSearch: "Новый поиск",
    },
    hero: {
      headline: "Найдите песню из видео за 10 секунд",
      subtitle:
        "Определите название трека, исполнителя и проверенную ссылку на YouTube по ссылке на видео, аудиофайлу, записи с микрофона или тексту.",
      readyState: "Готов к анализу",
      listeningState: "Слушаю микрофон",
      analyzingState: "Анализирую музыку",
    },
    controls: {
      languageLabel: "Язык интерфейса",
      themeToDark: "Включить тёмную тему",
      themeToLight: "Включить светлую тему",
    },
    onboarding: {
      title: "Как это работает?",
      dismiss: "Понятно",
      steps: [
        {
          title: "1. Выберите источник",
          description:
            "Вставьте ссылку на YouTube, загрузите файл любого размера, запишите звук с микрофона или введите слова песни.",
        },
        {
          title: "2. Поиск с проверкой",
          description:
            "ИИ сопоставляет аудио и видео с результатами Google Поиска, чтобы не выдумывать названия и ссылки.",
        },
        {
          title: "3. Ссылки и история",
          description:
            "Откройте проверенную ссылку на YouTube, посмотрите похожие треки и сохраните избранное в CSV.",
        },
      ],
    },
    tabs: {
      youtube: "Ссылка на YouTube",
      file: "Загрузить файл",
      mic: "Микрофон",
      text: "По словам или описанию",
      social: "Instagram / Facebook / TikTok",
    },
    youtubeTab: {
      label: "Публичная ссылка на видео YouTube",
      placeholder: "https://www.youtube.com/watch?v=... или youtu.be/...",
      startTimeLabel: "Секунда начала песни (необязательно)",
      startTimePlaceholder: "Например: 45",
      startTimeHint:
        "Укажите секунду, если нужная музыка звучит в конкретном фрагменте видео.",
      submit: "Найти песню",
      socialWarningTitle: "Это ссылка на соцсеть",
      socialWarningBody:
        "Из-за ограничений браузера нельзя напрямую скачать аудио из Instagram, Facebook или TikTok. Сохраните видео на устройство и загрузите его во вкладке загрузки файлов.",
      goToSocialHelp: "Подробная инструкция",
      goToFileUpload: "Перейти к загрузке файла",
    },
    fileTab: {
      dropTitle: "Перетащите аудио- или видеофайл сюда",
      dropSubtitle: "или нажмите, чтобы выбрать на устройстве",
      formatsHint: "Поддерживаются: MP3, WAV, M4A, MP4, MOV, WEBM (без ограничения размера)",
      chooseFile: "Выбрать файл",
      removeFile: "Удалить",
      uploading: "Загрузка и отправка на анализ...",
      submit: "Анализировать файл",
      previewLabel: "Выбранный файл",
      fileSizeUnit: "МБ",
    },
    micTab: {
      idleTitle: "Поднесите источник звука к микрофону",
      idleSubtitle:
        "Записывайте без ограничения времени или выберите длительность. Анализ начнётся после остановки.",
      durationLabel: "Длительность записи",
      secondsSuffix: "сек",
      unlimitedLabel: "Без лимита",
      startRecord: "Начать запись",
      stopEarly: "Остановить и найти",
      recordingTitle: "Идёт запись звука...",
      analyzingRecording: "Анализируем записанный фрагмент...",
      permissionDenied:
        "Доступ к микрофону отклонён. Разрешите использование микрофона в настройках браузера рядом с адресной строкой и повторите попытку.",
      unsupportedBrowser:
        "Ваш браузер не поддерживает запись с микрофона. Воспользуйтесь вкладкой загрузки файла.",
      tooShort: "Запись слишком короткая. Пожалуйста, запишите хотя бы 3–5 секунд.",
    },
    textTab: {
      label: "Слова песни или описание",
      placeholder:
        "Например: строки из песни (на любом языке) или описание: «медленный ритм, женский вокал, звучит пианино...»",
      hint: "Чем больше деталей (язык, жанр, настроение, сюжет клипа), тем точнее результат.",
      submit: "Искать по описанию",
    },
    socialTab: {
      title: "Инструкция для видео из Instagram, Facebook и TikTok",
      subtitle:
        "Приложение работает полностью в браузере, а эти платформы не отдают аудиопоток напрямую. Сохраните видео на устройство и загрузите его за 10 секунд:",
      inputLabel: "Проверить ссылку (необязательно)",
      inputPlaceholder: "https://www.instagram.com/reel/... или tiktok.com/...",
      detectedNotice:
        "Ссылки этих платформ нельзя прочитать напрямую. Выполните 3 простых шага:",
      steps: [
        {
          title: "Шаг 1: Сохраните видео",
          description:
            "Скачайте ролик из Instagram, TikTok или Facebook на телефон или компьютер.",
        },
        {
          title: "Шаг 2: Откройте «Загрузить файл»",
          description:
            "Нажмите кнопку ниже, чтобы перейти к окну загрузки.",
        },
        {
          title: "Шаг 3: Загрузите файл",
          description:
            "Выберите сохранённый MP4 или MOV — приложение определит фоновую композицию.",
        },
      ],
      switchToUpload: "Перейти в «Загрузить файл»",
    },
    loading: {
      messages: [
        "Анализируем аудио...",
        "Проверяем результаты поиска...",
        "Подготавливаем ссылку...",
      ],
      cancel: "Отмена",
    },
    result: {
      foundHeading: "Найденная песня",
      notFoundHeading: "Точное совпадение не найдено",
      notFoundSubtitle:
        "Не удалось подтвердить трек со стопроцентной уверенностью. Ниже показаны 3 ближайших варианта.",
      confidenceLabel: "Уверенность",
      confidence: {
        high: "Высокая",
        medium: "Средняя",
        low: "Низкая",
      },
      albumUnknown: "Альбом не указан",
      yearUnknown: "Год неизвестен",
      howIdentified: "Как определено",
      openYoutube: "▶ Открыть на YouTube",
      searchYoutube: "▶ Найти на YouTube",
      searchSpotify: "Искать в Spotify",
      searchApple: "Искать в Apple Music",
      copy: "Копировать",
      copied: "Скопировано",
      share: "Поделиться",
      addFavorite: "В избранное",
      removeFavorite: "Убрать из избранного",
      lyricsThemeTitle: "О смысле песни",
      similarSongsTitle: "Похожие песни",
      alternativesTitle: "Другие варианты",
      tryAgainBtn: "Уточнить поиск",
      refineTitle: "Уточнить параметры поиска",
      refineStartTime: "Секунда начала песни",
      refineLyrics: "Фрагмент текста",
      refineGenre: "Жанр (например: поп, рэп, фолк, рок)",
      refineLanguage: "Язык песни",
      refineSubmit: "Проверить снова",
      refineCancel: "Закрыть",
      groundingSourcesTitle: "Проверенные источники",
      inputMethodNames: {
        youtube: "Ссылка на YouTube",
        file: "Файл",
        mic: "Микрофон",
        text: "Текст или описание",
        social: "Соцсеть",
      },
    },
    history: {
      title: "История поиска",
      favoritesTitle: "Избранные песни",
      searchPlaceholder: "Поиск по названию или исполнителю...",
      dateFilters: {
        all: "Все",
        today: "Сегодня",
        week: "За 7 дней",
        month: "За 30 дней",
      },
      emptyHistory: "История пока пуста. Попробуйте найти первую песню.",
      emptyFavorites:
        "Список избранного пуст. Нажмите на сердечко в карточке результата.",
      exportCsv: "Скачать CSV",
      clearHistory: "Очистить историю",
      deleteItem: "Удалить",
      openResult: "Открыть",
      confirmClearTitle: "Очистить историю поиска?",
      confirmClearBody:
        "Все записи, не добавленные в избранное, будут удалены без возможности восстановления.",
      confirmClearYes: "Да, очистить",
      confirmClearNo: "Отмена",
      csvHeaders: {
        title: "Название",
        artist: "Исполнитель",
        album: "Альбом",
        year: "Год",
        youtubeUrl: "Ссылка YouTube",
        date: "Дата",
        inputMethod: "Способ",
      },
    },
    liveTranslate: {
      title: "Живой перевод речи",
      subtitle:
        "Переводите речь из видео, интервью или живой разговор в реальном времени голосом и текстом.",
      targetLangLabel: "Язык перевода",
      voiceLabel: "Голос переводчика",
      voiceMirror: "Повторять тембр говорящего (рекомендуется)",
      startBtn: "Начать перевод",
      stopBtn: "Остановить перевод",
      connecting: "Подключение...",
      connected: "Перевод активен",
      disconnected: "Отключено",
      inputTranscriptTitle: "Распознанная речь",
      outputTranscriptTitle: "Перевод",
      emptyInput: "Говорите или включите звук — текст появится здесь.",
      emptyOutput: "Переведённый текст и озвучка появятся здесь в реальном времени.",
      clearTranscripts: "Очистить текст",
      micHint: "Микрофон передаётся в формате 16 кГц PCM, воспроизведение — 24 кГц PCM.",
      errorConnection: "Не удалось подключиться к серверу живого перевода.",
      errorMic: "Нет доступа к микрофону. Проверьте разрешения браузера.",
    },
    errors: {
      invalidYoutubeUrl:
        "Введите корректную ссылку на YouTube (например: youtube.com/watch?v=... или youtu.be/...).",
      emptyTextQuery: "Введите строки из песни или хотя бы краткое описание.",
      fileTooLarge: "Размер файла не должен превышать 20 МБ.",
      unsupportedFileType:
        "Допускаются только файлы MP3, WAV, M4A, MP4, MOV или WEBM.",
      noFileSelected: "Сначала выберите аудио- или видеофайл.",
      networkError: "Ошибка сети. Проверьте подключение и попробуйте снова.",
      serverError: "Произошла ошибка при анализе. Попробуйте ещё раз.",
      parseError: "Не удалось обработать ответ. Попробуйте повторить запрос.",
      apiKeyError:
        "API-ключ не задан или недействителен. Проверьте раздел Settings > Secrets.",
      quotaError: "Лимит запросов временно исчерпан. Подождите немного и повторите.",
      telegramNotSubscribed:
        "Для поиска песни сначала подпишитесь на канал @humoyun1blog и подтвердите подписку.",
      telegramBotNotConfigured:
        "На сервере не настроен TELEGRAM_BOT_TOKEN для реальной проверки подписки.",
    },
    telegramGate: {
      title: "Подпишитесь на Telegram-канал",
      subtitle:
        "Перед поиском песни подпишитесь на Telegram-канал @humoyun1blog и пройдите проверку подписки.",
      channelHandle: "@humoyun1blog",
      subscribeBtn: "Подписаться на @humoyun1blog",
      confirmBtn: "Проверить подписку и продолжить",
      checking: "Проверка...",
      cancelBtn: "Отмена",
      userIdLabel: "Ваш Telegram ID",
      userIdPlaceholder: "Например: 123456789",
      userIdHint: "Узнать свой цифровой ID можно через бота @userinfobot в Telegram.",
      notSubscribedError:
        "Подписка на канал @humoyun1blog не найдена. Пожалуйста, подпишитесь и повторите попытку.",
      missingUserIdError: "Введите ваш цифровой Telegram ID для проверки подписки.",
      invalidUserIdError: "Telegram ID должен состоять только из цифр (например: 123456789).",
      botNotConfiguredError:
        "Для реальной проверки подписки на сервере не задан TELEGRAM_BOT_TOKEN (добавьте токен бота в Settings > Secrets и назначьте бота администратором канала @humoyun1blog). Без токена подписка не подтверждается.",
      botAdminRequiredError:
        "Бот проверки не является администратором канала @humoyun1blog. Владелец канала должен добавить бота в администраторы.",
      bannerText: "Перед поиском песни подпишитесь на Telegram-канал @humoyun1blog.",
      subscribedBadge: "Подписка на @humoyun1blog подтверждена",
    },
    footer: {
      note: "QO'SHIQ IZLOVCHI — распознавание музыки с проверкой через Google Поиск.",
    },
  },

  en: {
    brandName: "QO'SHIQ IZLOVCHI",
    nav: {
      finder: "Song Finder",
      translate: "Live Translate",
      history: "History",
      favorites: "Favorites",
      newSearch: "New Search",
    },
    hero: {
      headline: "Find any song in a video in 10 seconds",
      subtitle:
        "Identify the song title, artist, and a verified YouTube link from a YouTube URL, audio or video file, live microphone recording, or remembered lyrics.",
      readyState: "Ready to analyze",
      listeningState: "Microphone listening",
      analyzingState: "Analyzing audio",
    },
    controls: {
      languageLabel: "Interface language",
      themeToDark: "Switch to dark mode",
      themeToLight: "Switch to light mode",
    },
    onboarding: {
      title: "How it works",
      dismiss: "Got it",
      steps: [
        {
          title: "1. Choose an input",
          description:
            "Paste a YouTube link, upload an audio/video file of any size, record via microphone, or describe the track.",
        },
        {
          title: "2. Grounded verification",
          description:
            "Multimodal AI cross-checks audio and visual clues against real Google Search results—never guessing silently.",
        },
        {
          title: "3. Real links & library",
          description:
            "Open the verified YouTube link, explore similar songs, and export your favorites to CSV anytime.",
        },
      ],
    },
    tabs: {
      youtube: "YouTube link",
      file: "Upload file",
      mic: "Microphone",
      text: "Lyrics or description",
      social: "Instagram / Facebook / TikTok",
    },
    youtubeTab: {
      label: "Public YouTube video URL",
      placeholder: "https://www.youtube.com/watch?v=... or youtu.be/...",
      startTimeLabel: "Song start time in seconds (optional)",
      startTimePlaceholder: "Example: 45",
      startTimeHint:
        "Specify the timestamp in seconds if the song appears at a specific part of the video.",
      submit: "Identify song",
      socialWarningTitle: "Social platform link detected",
      socialWarningBody:
        "Because this app runs directly in your browser, Instagram, Facebook, and TikTok audio cannot be downloaded from a link. Save the video to your device and upload it instead.",
      goToSocialHelp: "View 3-step guide",
      goToFileUpload: "Switch to File Upload",
    },
    fileTab: {
      dropTitle: "Drop an audio or video file here",
      dropSubtitle: "or click to browse from your device",
      formatsHint: "Supported: MP3, WAV, M4A, MP4, MOV, WEBM (unlimited size)",
      chooseFile: "Choose file",
      removeFile: "Remove",
      uploading: "Uploading and preparing analysis...",
      submit: "Analyze file",
      previewLabel: "Selected file",
      fileSizeUnit: "MB",
    },
    micTab: {
      idleTitle: "Hold your microphone near the music",
      idleSubtitle:
        "Record without a time limit or choose a preset duration. Analysis starts when recording stops.",
      durationLabel: "Recording duration",
      secondsSuffix: "sec",
      unlimitedLabel: "Unlimited",
      startRecord: "Start listening",
      stopEarly: "Stop & identify",
      recordingTitle: "Listening to audio...",
      analyzingRecording: "Analyzing captured audio...",
      permissionDenied:
        "Microphone permission was denied. Enable microphone access from your browser's address bar settings and try again.",
      unsupportedBrowser:
        "Your browser does not support microphone recording. Please use the File Upload tab instead.",
      tooShort: "Recording was too short. Please capture at least 3–5 seconds.",
    },
    textTab: {
      label: "Remembered lyrics or song description",
      placeholder:
        "Example: lyrics in any language, or a description like 'slow tempo, female vocal, emotional piano ballad in a car commercial...'",
      hint: "Adding language, genre, instruments, or scene context improves search accuracy.",
      submit: "Search by text",
    },
    socialTab: {
      title: "How to identify songs from Instagram, Facebook & TikTok",
      subtitle:
        "This app runs fully in your browser and cannot download audio directly from those platforms. You can still find the song in 3 quick steps:",
      inputLabel: "Check a link (optional)",
      inputPlaceholder: "https://www.instagram.com/reel/... or tiktok.com/...",
      detectedNotice:
        "Social links cannot be read directly. Follow these 3 quick steps:",
      steps: [
        {
          title: "Step 1: Save the video",
          description:
            "Save the Reel, TikTok, or Facebook clip to your phone or computer.",
        },
        {
          title: "Step 2: Open 'Upload file'",
          description:
            "Click the button below to switch to the file upload tab.",
        },
        {
          title: "Step 3: Upload the clip",
          description:
            "Drop your MP4 or MOV file and the AI will identify the background track.",
        },
      ],
      switchToUpload: "Go to Upload File",
    },
    loading: {
      messages: [
        "Analyzing audio...",
        "Checking search results...",
        "Preparing link...",
      ],
      cancel: "Cancel",
    },
    result: {
      foundHeading: "Identified song",
      notFoundHeading: "Exact match not found",
      notFoundSubtitle:
        "We could not confirm a single exact track with certainty. Here are the 3 closest candidates.",
      confidenceLabel: "Confidence",
      confidence: {
        high: "High",
        medium: "Medium",
        low: "Low",
      },
      albumUnknown: "Album unknown",
      yearUnknown: "Year unknown",
      howIdentified: "How it was identified",
      openYoutube: "▶ Open on YouTube",
      searchYoutube: "▶ Search on YouTube",
      searchSpotify: "Search on Spotify",
      searchApple: "Search on Apple Music",
      copy: "Copy",
      copied: "Copied",
      share: "Share",
      addFavorite: "Add to Favorites",
      removeFavorite: "Remove from Favorites",
      lyricsThemeTitle: "About the lyrics & theme",
      similarSongsTitle: "Similar songs",
      alternativesTitle: "Other candidates",
      tryAgainBtn: "Try again",
      refineTitle: "Refine your search",
      refineStartTime: "Start time (seconds)",
      refineLyrics: "Lyrics fragment",
      refineGenre: "Genre (e.g., pop, rap, folk, rock)",
      refineLanguage: "Song language",
      refineSubmit: "Re-analyze",
      refineCancel: "Close",
      groundingSourcesTitle: "Verified sources",
      inputMethodNames: {
        youtube: "YouTube link",
        file: "File upload",
        mic: "Microphone",
        text: "Lyrics / description",
        social: "Social media",
      },
    },
    history: {
      title: "Identification history",
      favoritesTitle: "Favorite songs",
      searchPlaceholder: "Search by song title or artist...",
      dateFilters: {
        all: "All time",
        today: "Today",
        week: "Last 7 days",
        month: "Last 30 days",
      },
      emptyHistory: "Your history is empty. Identify your first song to see it here.",
      emptyFavorites:
        "No favorite songs yet. Click the heart button on any result card to save it.",
      exportCsv: "Export CSV",
      clearHistory: "Clear history",
      deleteItem: "Delete",
      openResult: "View",
      confirmClearTitle: "Clear search history?",
      confirmClearBody:
        "All history entries not saved in Favorites will be permanently removed.",
      confirmClearYes: "Yes, clear",
      confirmClearNo: "Cancel",
      csvHeaders: {
        title: "Title",
        artist: "Artist",
        album: "Album",
        year: "Year",
        youtubeUrl: "YouTube URL",
        date: "Date",
        inputMethod: "Input Method",
      },
    },
    liveTranslate: {
      title: "Live Speech-to-Speech Translation",
      subtitle:
        "Translate spoken dialogue, interviews, or foreign lyrics in real time with live voice output and transcripts.",
      targetLangLabel: "Target language",
      voiceLabel: "Translator voice",
      voiceMirror: "Mirror speaker's voice (recommended)",
      startBtn: "Start live translation",
      stopBtn: "Stop translation",
      connecting: "Connecting...",
      connected: "Live translation active",
      disconnected: "Disconnected",
      inputTranscriptTitle: "Spoken input",
      outputTranscriptTitle: "Translated output",
      emptyInput: "Speak into your microphone — detected speech appears here.",
      emptyOutput: "Translated text and audio playback stream here in real time.",
      clearTranscripts: "Clear transcripts",
      micHint: "Captures 16 kHz PCM microphone input and plays back 24 kHz PCM audio.",
      errorConnection: "Failed to connect to the live translation service.",
      errorMic: "Microphone access denied. Check your browser permissions.",
    },
    errors: {
      invalidYoutubeUrl:
        "Please enter a valid public YouTube URL (e.g., youtube.com/watch?v=... or youtu.be/...).",
      emptyTextQuery: "Please enter some lyrics or a description of the song.",
      fileTooLarge: "File size must not exceed 20 MB.",
      unsupportedFileType:
        "Only MP3, WAV, M4A, MP4, MOV, or WEBM files are supported.",
      noFileSelected: "Please select an audio or video file first.",
      networkError: "Network error while contacting the server. Please try again.",
      serverError: "An unexpected error occurred during analysis. Please try again.",
      parseError: "Could not parse the identification response. Please try again.",
      apiKeyError:
        "API key is missing or invalid. Please check Settings > Secrets.",
      quotaError: "Rate limit reached temporarily. Please wait a moment and try again.",
      telegramNotSubscribed:
        "Please subscribe to @humoyun1blog and verify your membership before searching.",
      telegramBotNotConfigured:
        "TELEGRAM_BOT_TOKEN is not configured on the server for real Telegram verification.",
    },
    telegramGate: {
      title: "Subscribe to our Telegram channel",
      subtitle:
        "Before identifying a song, please subscribe to @humoyun1blog on Telegram and verify your subscription.",
      channelHandle: "@humoyun1blog",
      subscribeBtn: "Subscribe to @humoyun1blog",
      confirmBtn: "Verify subscription & continue",
      checking: "Checking...",
      cancelBtn: "Cancel",
      userIdLabel: "Your Telegram User ID",
      userIdPlaceholder: "Example: 123456789",
      userIdHint: "You can find your numeric ID using @userinfobot on Telegram.",
      notSubscribedError:
        "You are not subscribed to @humoyun1blog yet. Please subscribe first and try again.",
      missingUserIdError: "Please enter your numeric Telegram User ID to verify membership.",
      invalidUserIdError: "Telegram User ID must contain digits only (e.g. 123456789).",
      botNotConfiguredError:
        "Real subscription verification requires TELEGRAM_BOT_TOKEN in server Settings > Secrets (with the bot added as an admin of @humoyun1blog). Without it, subscriptions cannot be verified.",
      botAdminRequiredError:
        "The verification bot is not an administrator of @humoyun1blog yet. The channel owner must add it as an admin.",
      bannerText: "Subscribe to @humoyun1blog on Telegram before searching for a song.",
      subscribedBadge: "Subscribed to @humoyun1blog",
    },
    footer: {
      note: "QO'SHIQ IZLOVCHI — Song identification grounded with Google Search.",
    },
  },
};
