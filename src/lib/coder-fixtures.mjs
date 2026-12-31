const contact = { kind: "contact", title: "Contact us" };
const catalog = (title, rows) => ({
  kind: "catalog",
  title,
  items: rows.map(([title, tag, price, detail]) => ({ title, tag, price, detail })),
});
export const sites = {
  academy: {
    prompt:
      "أكاديمية برمجة بالعربية مع ٦ كورسات مفصلة والأسعار والمدرسين والأسئلة الشائعة وتسجيل واتصل بنا",
    spec: {
      name: "أكاديمية مسار",
      lang: "ar",
      headline: "ابدأ بسطر كود. اصنع أول تطبيق لك.",
      intro:
        "ستة مسارات عملية، من أول صفحة ويب حتى بناء التطبيقات. في كل أسبوع تحدٍ جديد ومشروع تضيفه لملف أعمالك.",
      layout: "split",
      palette: "indigo",
      art: "code",
      currency: "جنيه",
      features: [],
      sections: [
        catalog("الكورسات", [
          [
            "أساسيات بايثون",
            "مبتدئ",
            1200,
            "٤ أسابيع لفهم المتغيرات والدوال والحلقات وتصميم برنامج لإدارة المصروفات.",
          ],
          [
            "واجهات الويب",
            "مبتدئ",
            1500,
            "٦ أسابيع مع HTML وCSS. صمّم معرض أعمال متجاوبًا يدعم قارئات الشاشة.",
          ],
          [
            "جافاسكربت التفاعلية",
            "متوسط",
            1900,
            "٥ أسابيع لبناء تطبيق مهام يحفظ البيانات محليًا ويتيح البحث والفرز.",
          ],
          [
            "تطبيقات React",
            "متقدم",
            2500,
            "٨ أسابيع لبناء لوحة تحكم، من إدارة الحالة إلى اختبار المكونات.",
          ],
          [
            "تحليل البيانات",
            "متوسط",
            2300,
            "٦ أسابيع تشمل تنظيف البيانات وتمثيلها بصريًا باستخدام مشروع مبيعات.",
          ],
          [
            "برمجة الألعاب",
            "مبتدئ",
            1700,
            "٥ أسابيع مع Canvas. طوّر لعبة ألغاز مع مراحل ومؤثرات صوتية.",
          ],
        ]),
        {
          kind: "team",
          title: "المدرسون",
          items: [
            { title: "منى حسان", detail: "تدرّس بايثون وتحليل البيانات وتراجع مشاريع الأتمتة." },
            { title: "كريم عادل", detail: "متخصص في بناء واجهات الويب واختبارات سهولة الاستخدام." },
          ],
        },
        {
          kind: "faq",
          title: "الأسئلة الشائعة",
          items: [
            {
              title: "هل أحتاج خبرة سابقة؟",
              detail: "يمكنك البدء ببايثون أو واجهات الويب دون خبرة.",
            },
            {
              title: "كيف أختار المسار؟",
              detail: "اختر مسارًا حسب المشروع الذي تريد تنفيذه ومستواك الحالي.",
            },
          ],
        },
        { kind: "register", title: "التسجيل" },
        { kind: "contact", title: "اتصل بنا" },
      ],
    },
  },
  cars: {
    prompt: "معرض سيارات مع فلترة حسب السعر والنوع وحجز واتصل بنا",
    spec: {
      name: "رواق للسيارات",
      lang: "ar",
      headline: "رحلتك تبدأ باختيارك",
      intro: "قارن الفئات والأسعار واختر سيارة مناسبة ليومك ورحلاتك الطويلة.",
      palette: "graphite",
      layout: "poster",
      art: "car",
      currency: "ريال",
      features: ["filter"],
      sections: [
        catalog("السيارات", [
          ["أفق ٢", "سيدان", 82000, "محرك اقتصادي مع ناقل أوتوماتيكي ومساحة لأمتعة عائلة صغيرة."],
          [
            "وادي ٤",
            "دفع رباعي",
            143000,
            "خمسة مقاعد ونظام دفع رباعي قابل للتبديل للرحلات الطويلة.",
          ],
          ["مدار", "سيدان", 119000, "فتحة سقف ومثبت سرعة وكاميرا خلفية لتسهيل الوقوف."],
        ]),
        { kind: "booking", title: "حجز تجربة" },
        { kind: "contact", title: "اتصل بنا" },
      ],
    },
  },
  shop: {
    prompt:
      "A clothing store with products, price and category filters, cart, about us and contact",
    spec: {
      name: "Plainform",
      lang: "en",
      headline: "A quieter wardrobe.",
      intro:
        "A collection of relaxed layers, natural textures and everyday staples. Find a fit for the season.",
      palette: "clay",
      layout: "poster",
      art: "fashion",
      currency: "USD",
      features: ["filter", "cart"],
      sections: [
        catalog("Collection", [
          [
            "Sunday linen",
            "Shirts",
            48,
            "Breathable flax linen with a relaxed collar and deep side vents.",
          ],
          ["Studio crew", "Knits", 68, "Soft cotton knit with a cropped hem and ribbed cuffs."],
          [
            "Oxford stripe",
            "Shirts",
            59,
            "A boxy silhouette with a curved hem and fine woven stripes.",
          ],
        ]),
        {
          kind: "about",
          title: "Our approach",
          text: "We design around a small set of cuts that layer well and work across seasons.",
        },
        contact,
      ],
    },
  },
  studio: {
    prompt: "Architect portfolio, selected projects, about me and contact",
    spec: {
      name: "Studio North",
      lang: "en",
      headline: "Space for everyday life.",
      intro:
        "An independent architecture practice exploring light, landscape and the way we live together.",
      layout: "editorial",
      palette: "pine",
      art: "architecture",
      features: [],
      sections: [
        {
          kind: "work",
          title: "Selected projects",
          items: [
            {
              title: "Courtyard House",
              detail:
                "A garden at the center of a narrow urban site brings daylight into every room.",
            },
            {
              title: "Reading Room",
              detail: "A neighborhood library with open shelves under a timber roof.",
            },
          ],
        },
        {
          kind: "about",
          title: "About me",
          text: "I work with small sites and existing structures, from the first sketch through construction.",
        },
        contact,
      ],
    },
  },
};
