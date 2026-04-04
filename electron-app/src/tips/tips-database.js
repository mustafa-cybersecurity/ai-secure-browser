/**
 * tips-database.js
 * Complete bilingual security tips database (English & Arabic).
 * Each tip has an id, category, title, content, and icon.
 */

/** @typedef {{ id: string, category: string, title: {en: string, ar: string}, content: {en: string, ar: string}, icon: string }} Tip */

/** @type {Tip[]} */
const tipsDatabase = [
  // -------------------------------------------------------------------------
  // PHISHING
  // -------------------------------------------------------------------------
  {
    id: 'ph1', category: 'phishing', icon: '🎣',
    title: { en: 'Beware of Fake Emails', ar: 'احذر من رسائل البريد الإلكتروني المزيفة' },
    content: {
      en: 'Criminals send emails that look real but are not. They may pretend to be your bank, a store, or a government agency. Never click links in unexpected emails — go directly to the website instead by typing the address yourself.',
      ar: 'يرسل المحتالون رسائل بريد إلكتروني تبدو حقيقية لكنها مزيفة. قد يتظاهرون بأنهم بنكك أو متجرك أو جهة حكومية. لا تنقر أبدًا على الروابط في رسائل غير متوقعة — بدلًا من ذلك اكتب عنوان الموقع بنفسك في شريط العنوان.',
    },
  },
  {
    id: 'ph2', category: 'phishing', icon: '🔗',
    title: { en: 'Check the Web Address Carefully', ar: 'افحص عنوان الموقع بعناية' },
    content: {
      en: 'Before entering any personal information, look carefully at the web address in the address bar. Scammers use addresses that look almost right, like "paypa1.com" (with the number 1) instead of "paypal.com". When in doubt, do not proceed.',
      ar: 'قبل إدخال أي معلومات شخصية، انظر بعناية إلى عنوان الموقع في شريط العنوان. يستخدم المحتالون عناوين تبدو صحيحة تقريبًا مثل "paypa1.com" بدلًا من "paypal.com". إذا شككت، لا تتابع.',
    },
  },
  {
    id: 'ph3', category: 'phishing', icon: '🔒',
    title: { en: 'Look for the Padlock', ar: 'ابحث عن رمز القفل' },
    content: {
      en: 'A padlock icon (🔒) and "https://" at the start of the web address means the connection is secure. If you see a warning or the padlock is missing on a page that asks for your password, do not enter your details.',
      ar: 'رمز القفل (🔒) وكلمة "https://" في بداية عنوان الموقع تعنيان أن الاتصال آمن. إذا رأيت تحذيرًا أو غاب القفل في صفحة تطلب كلمة مرورك، لا تدخل بياناتك.',
    },
  },
  {
    id: 'ph4', category: 'phishing', icon: '📞',
    title: { en: 'Unexpected Calls or Messages', ar: 'المكالمات أو الرسائل غير المتوقعة' },
    content: {
      en: 'If you receive an unexpected phone call, text message, or email saying your account is in danger, do not panic. Hang up and call the company directly using the number on their official website. Legitimate companies never ask for your password this way.',
      ar: 'إذا تلقيت مكالمة هاتفية أو رسالة نصية أو بريدًا إلكترونيًا غير متوقع يفيد بأن حسابك في خطر، لا تتسرع. أغلق الهاتف واتصل بالشركة مباشرةً باستخدام الرقم الموجود على موقعها الرسمي.',
    },
  },
  {
    id: 'ph5', category: 'phishing', icon: '🏦',
    title: { en: 'Banks Never Ask for Your Password', ar: 'البنوك لا تطلب كلمة مرورك أبدًا' },
    content: {
      en: 'Your bank will never send you an email or text asking for your full password, PIN, or security code. If you receive such a message, it is a scam. Contact your bank directly if you are worried.',
      ar: 'لن يرسل بنكك أبدًا رسالة بريد إلكتروني أو نصية تطلب كلمة مرورك الكاملة أو رقم التعريف الشخصي أو رمز الأمان. إذا تلقيت رسالة كهذه، فهي عملية احتيال. اتصل ببنكك مباشرةً إذا كنت قلقًا.',
    },
  },
  // -------------------------------------------------------------------------
  // PASSWORD
  // -------------------------------------------------------------------------
  {
    id: 'pw1', category: 'password', icon: '🔑',
    title: { en: 'Use a Strong Password', ar: 'استخدم كلمة مرور قوية' },
    content: {
      en: 'A strong password is at least 12 characters long and mixes uppercase letters, lowercase letters, numbers, and symbols (like ! or @). Avoid using your name, birthday, or common words. Example: "Blue$Sky99!"',
      ar: 'كلمة المرور القوية تتكون من 12 حرفًا على الأقل وتمزج بين الأحرف الكبيرة والصغيرة والأرقام والرموز مثل ! أو @. تجنب استخدام اسمك أو تاريخ ميلادك أو الكلمات الشائعة.',
    },
  },
  {
    id: 'pw2', category: 'password', icon: '🚫',
    title: { en: 'Do Not Reuse Passwords', ar: 'لا تعيد استخدام كلمات المرور' },
    content: {
      en: 'Using the same password for multiple websites is risky. If one website is hacked, criminals can try your password on other sites. Use a different password for each important account.',
      ar: 'استخدام نفس كلمة المرور لمواقع متعددة أمر محفوف بالمخاطر. إذا تعرض موقع واحد للاختراق، يمكن للمجرمين تجربة كلمة مرورك على المواقع الأخرى. استخدم كلمة مرور مختلفة لكل حساب مهم.',
    },
  },
  {
    id: 'pw3', category: 'password', icon: '📝',
    title: { en: 'Write Passwords Safely', ar: 'دوّن كلمات مرورك بأمان' },
    content: {
      en: 'If you write down your passwords, keep the paper in a safe place like a locked drawer — never near your computer. Never share your passwords with anyone, even family members.',
      ar: 'إذا كتبت كلمات مرورك على ورق، احتفظ بالورقة في مكان آمن كدرج مقفل — ولا تتركها قرب جهاز الحاسوب. لا تشارك كلمات مرورك مع أحد حتى أفراد عائلتك.',
    },
  },
  {
    id: 'pw4', category: 'password', icon: '🔄',
    title: { en: 'Change Passwords After a Scare', ar: 'غيّر كلمات المرور بعد أي حادثة' },
    content: {
      en: 'If you think someone may have seen your password, or if a website tells you there was a security problem, change your password right away. Choose a completely new password, not just a small variation.',
      ar: 'إذا اعتقدت أن أحدًا ربما رأى كلمة مرورك، أو أخبرك موقع ما بوجود مشكلة أمنية، غيّر كلمة مرورك فورًا. اختر كلمة مرور جديدة كليًا وليس مجرد تعديل بسيط.',
    },
  },
  {
    id: 'pw5', category: 'password', icon: '📱',
    title: { en: 'Use Two-Step Verification', ar: 'استخدم التحقق بخطوتين' },
    content: {
      en: 'Two-step verification (also called two-factor authentication) adds a second layer of security. After entering your password, the website sends a code to your phone that you must also enter. This makes it much harder for criminals to get into your account.',
      ar: 'التحقق بخطوتين يضيف طبقة ثانية من الأمان. بعد إدخال كلمة مرورك، يرسل الموقع رمزًا إلى هاتفك يجب إدخاله أيضًا. هذا يجعل من الصعب جدًا على المجرمين الدخول إلى حسابك.',
    },
  },
  // -------------------------------------------------------------------------
  // SCAMS
  // -------------------------------------------------------------------------
  {
    id: 'sc1', category: 'scams', icon: '🎁',
    title: { en: 'Too Good to Be True', ar: 'إن بدا الأمر جيدًا أكثر مما ينبغي' },
    content: {
      en: 'If a prize, deal, or opportunity seems too good to be true, it almost certainly is a scam. No one is randomly chosen to win large amounts of money. Do not pay fees to claim a prize — real prizes never require payment.',
      ar: 'إذا بدا الفوز بجائزة أو صفقة أو فرصة جيدًا أكثر مما ينبغي، فهو على الأرجح احتيال. لا أحد يُختار عشوائيًا للفوز بمبالغ كبيرة. لا تدفع رسومًا للمطالبة بجائزة — الجوائز الحقيقية لا تستلزم دفعًا.',
    },
  },
  {
    id: 'sc2', category: 'scams', icon: '💻',
    title: { en: 'Tech Support Scams', ar: 'عمليات احتيال الدعم الفني' },
    content: {
      en: 'If a pop-up or caller claims your computer has a virus and asks you to call a number or give them remote access, it is a scam. Real tech companies like Microsoft or Apple never contact you this way. Close the window and do not call the number.',
      ar: 'إذا ادّعت نافذة منبثقة أو مَن اتصل بك أن حاسوبك مصاب بفيروس وطلب منك الاتصال برقم أو منحه وصولًا عن بُعد، فهذا احتيال. شركات التقنية الحقيقية كمايكروسوفت وآبل لا تتواصل معك بهذه الطريقة أبدًا.',
    },
  },
  {
    id: 'sc3', category: 'scams', icon: '❤️',
    title: { en: 'Romance Scams', ar: 'عمليات احتيال العلاقات العاطفية' },
    content: {
      en: 'Scammers create fake profiles on social media or dating sites. They build a relationship over weeks or months, then ask for money for an emergency. Never send money to someone you have only met online.',
      ar: 'يُنشئ المحتالون ملفات شخصية مزيفة على وسائل التواصل الاجتماعي أو مواقع المواعدة. يبنون علاقة على مدى أسابيع أو أشهر، ثم يطلبون المال لحالة طارئة. لا ترسل أبدًا أموالًا لشخص لم تقابله إلا عبر الإنترنت.',
    },
  },
  {
    id: 'sc4', category: 'scams', icon: '👴',
    title: { en: 'Grandparent Scams', ar: 'احتيال الأجداد' },
    content: {
      en: 'A scammer may call pretending to be your grandchild or a police officer, saying a family member is in trouble and needs money immediately. Always verify by calling your family member directly before doing anything.',
      ar: 'قد يتصل محتال متظاهرًا بأنه حفيدك أو ضابط شرطة، زاعمًا أن أحد أفراد عائلتك في ورطة ويحتاج مالًا فورًا. تحقق دائمًا بالاتصال بالفرد المعني مباشرةً قبل أي شيء.',
    },
  },
  {
    id: 'sc5', category: 'scams', icon: '💰',
    title: { en: 'Government Impersonation Scams', ar: 'عمليات انتحال صفة الجهات الحكومية' },
    content: {
      en: 'Scammers pretend to be from the IRS, Social Security, Medicare, or other government agencies. They may threaten you with arrest or claim you owe money. Real government agencies contact you by postal mail first, never by threatening phone calls.',
      ar: 'يتظاهر المحتالون بأنهم من مصلحة الضرائب أو الضمان الاجتماعي أو ميديكير أو جهات حكومية أخرى. قد يهددونك بالاعتقال أو يدّعون أنك مدين بأموال. الجهات الحكومية الحقيقية تتواصل معك بالبريد أولًا، وليس عبر مكالمات تهديدية.',
    },
  },
  // -------------------------------------------------------------------------
  // MALWARE
  // -------------------------------------------------------------------------
  {
    id: 'ml1', category: 'malware', icon: '🛡️',
    title: { en: 'Keep Your Device Updated', ar: 'حافظ على تحديث جهازك' },
    content: {
      en: 'Software updates fix security holes that criminals can use to break into your device. Enable automatic updates on your computer, phone, and browser so you are always protected without having to think about it.',
      ar: 'تُصلح تحديثات البرامج الثغرات الأمنية التي يمكن للمجرمين استخدامها لاختراق جهازك. فعّل التحديثات التلقائية على حاسوبك وهاتفك ومتصفحك حتى تكون محميًا دائمًا دون الحاجة للتفكير في ذلك.',
    },
  },
  {
    id: 'ml2', category: 'malware', icon: '⬇️',
    title: { en: 'Be Careful What You Download', ar: 'احذر مما تنزّله' },
    content: {
      en: 'Only download software from official websites or trusted app stores. Never download files attached to unexpected emails, even if they appear to come from someone you know. Malware can disguise itself as a normal file.',
      ar: 'نزّل البرامج فقط من المواقع الرسمية أو متاجر التطبيقات الموثوقة. لا تنزّل الملفات المرفقة برسائل بريد إلكتروني غير متوقعة حتى لو بدت صادرة من شخص تعرفه. يمكن للبرامج الضارة أن تتنكر على هيئة ملف عادي.',
    },
  },
  {
    id: 'ml3', category: 'malware', icon: '🦠',
    title: { en: 'Use Antivirus Software', ar: 'استخدم برنامج مكافحة الفيروسات' },
    content: {
      en: 'Antivirus software helps protect your device from malware. Windows comes with built-in protection called Windows Defender — make sure it is turned on. Keep it updated so it can recognize the latest threats.',
      ar: 'يساعد برنامج مكافحة الفيروسات على حماية جهازك من البرامج الضارة. يأتي ويندوز مع حماية مدمجة تُسمى Windows Defender — تأكد من تفعيلها. احرص على تحديثها لتتمكن من التعرف على أحدث التهديدات.',
    },
  },
  {
    id: 'ml4', category: 'malware', icon: '📎',
    title: { en: 'Think Before Clicking Links', ar: 'فكّر قبل النقر على الروابط' },
    content: {
      en: 'Hover your mouse over a link before clicking to see where it really goes. If the destination looks strange, do not click it. Be especially careful with links in emails, text messages, or social media posts.',
      ar: 'مرّر مؤشر الفأرة فوق الرابط قبل النقر لترى وجهته الحقيقية. إذا بدت الوجهة غريبة، لا تنقر. كن حذرًا بشكل خاص مع الروابط في رسائل البريد الإلكتروني والرسائل النصية ومنشورات وسائل التواصل الاجتماعي.',
    },
  },
  {
    id: 'ml5', category: 'malware', icon: '🖥️',
    title: { en: 'Signs Your Device May Be Infected', ar: 'علامات إصابة جهازك بالبرامج الضارة' },
    content: {
      en: 'Signs that your device may have malware include: it runs much slower than usual, pop-ups appear constantly, strange programs appear that you did not install, or your browser home page changed on its own. If this happens, contact a trusted family member or IT professional.',
      ar: 'علامات إصابة جهازك بالبرامج الضارة تشمل: أنه أصبح أبطأ بكثير من المعتاد، وظهور نوافذ منبثقة باستمرار، وظهور برامج غريبة لم تثبتها، أو تغيّرت الصفحة الرئيسية لمتصفحك من تلقاء نفسها. إذا حدث هذا، تواصل مع أحد أفراد العائلة الموثوق أو مختص تقني.',
    },
  },
  // -------------------------------------------------------------------------
  // LOGIN
  // -------------------------------------------------------------------------
  {
    id: 'lg1', category: 'login', icon: '👤',
    title: { en: 'Log Out When Finished', ar: 'سجّل خروجك عند الانتهاء' },
    content: {
      en: 'Always log out of your accounts when you have finished using them, especially on shared computers. Simply closing the browser window does not always log you out.',
      ar: 'سجّل دائمًا خروجك من حساباتك عند الانتهاء من استخدامها، خاصةً على أجهزة الحاسوب المشتركة. إغلاق نافذة المتصفح وحده لا يُسجّل خروجك في كل الأحيان.',
    },
  },
  {
    id: 'lg2', category: 'login', icon: '🔐',
    title: { en: 'Never Share Your Login Details', ar: 'لا تشارك بيانات تسجيل الدخول' },
    content: {
      en: 'Never share your username and password with anyone, including people who claim to be from technical support. No legitimate organisation ever needs your password to help you.',
      ar: 'لا تشارك اسم مستخدمك وكلمة مرورك مع أي شخص، بما في ذلك من يدّعون أنهم من فريق الدعم الفني. لا توجد مؤسسة شرعية تحتاج إلى كلمة مرورك لمساعدتك.',
    },
  },
  {
    id: 'lg3', category: 'login', icon: '🌐',
    title: { en: 'Use Trusted Networks to Log In', ar: 'استخدم شبكات موثوقة لتسجيل الدخول' },
    content: {
      en: 'Avoid logging into bank accounts or email on public Wi-Fi (in cafes, airports, libraries). These networks may not be secure. If you must use public Wi-Fi, avoid accessing sensitive accounts.',
      ar: 'تجنب تسجيل الدخول إلى حسابات بنكية أو بريد إلكتروني عبر شبكة Wi-Fi عامة في المقاهي أو المطارات أو المكتبات. قد لا تكون هذه الشبكات آمنة. إذا اضطررت لاستخدام Wi-Fi عامة، تجنب الوصول إلى الحسابات الحساسة.',
    },
  },
  {
    id: 'lg4', category: 'login', icon: '🔔',
    title: { en: 'Enable Login Alerts', ar: 'فعّل تنبيهات تسجيل الدخول' },
    content: {
      en: 'Many websites let you set up alerts that notify you by email or text whenever someone (including you) logs into your account from a new device. Enable this feature for your email and banking apps.',
      ar: 'تتيح لك كثير من المواقع إعداد تنبيهات تُخطرك بالبريد الإلكتروني أو الرسائل النصية في كل مرة يسجّل فيها أحد (بما فيهم أنت) الدخول إلى حسابك من جهاز جديد. فعّل هذه الميزة في تطبيقات البريد والمصرف.',
    },
  },
  {
    id: 'lg5', category: 'login', icon: '✅',
    title: { en: 'Verify the Website Before Logging In', ar: 'تحقق من الموقع قبل تسجيل الدخول' },
    content: {
      // Note: "bankofamerlca" (with 'l' replacing 'i') is an intentional
      // typosquatting example used to educate users about fake lookalike domains.
      en: 'Before typing your username and password, make sure the web address is correct and there is a padlock. Look for your bank\'s name exactly as you know it. A small spelling difference (like "bankofamerlca" vs "bankofamerica") means it is a fake site.',
      ar: 'قبل كتابة اسم المستخدم وكلمة المرور، تأكد من صحة عنوان الموقع ووجود رمز القفل. ابحث عن اسم بنكك بالضبط كما تعرفه. أي فرق صغير في الهجاء مثل "bankofamerlca" بدلًا من "bankofamerica" يعني أنه موقع مزيف.',
    },
  },
  // -------------------------------------------------------------------------
  // GENERAL
  // -------------------------------------------------------------------------
  {
    id: 'gn1', category: 'general', icon: '🤔',
    title: { en: 'When in Doubt, Ask for Help', ar: 'عند الشك، اطلب المساعدة' },
    content: {
      en: 'If you are unsure whether something online is safe, do not click or enter any information. Ask a trusted family member, friend, or neighbour before continuing. It is always better to wait than to make a mistake.',
      ar: 'إذا لم تكن متأكدًا من أمان شيء ما على الإنترنت، لا تنقر ولا تدخل أي معلومات. اسأل فردًا موثوقًا من العائلة أو صديقًا أو جارًا قبل المتابعة. الانتظار دائمًا أفضل من ارتكاب خطأ.',
    },
  },
  {
    id: 'gn2', category: 'general', icon: '🔒',
    title: { en: 'Your Personal Information Is Valuable', ar: 'معلوماتك الشخصية ثمينة' },
    content: {
      en: 'Your name, address, phone number, Social Security number, and bank details are very valuable to criminals. Only share them on official websites you trust and only when absolutely necessary.',
      ar: 'اسمك وعنوانك ورقم هاتفك ورقم الضمان الاجتماعي وبياناتك المصرفية ذات قيمة كبيرة للمجرمين. لا تشاركها إلا على المواقع الرسمية التي تثق بها وعند الضرورة القصوى فقط.',
    },
  },
  {
    id: 'gn3', category: 'general', icon: '🗑️',
    title: { en: 'Regularly Clear Your Browser History', ar: 'امسح سجل التصفح بانتظام' },
    content: {
      en: 'Clearing your browser history and cookies from time to time helps protect your privacy. It also removes stored passwords that could be seen if someone else uses your computer.',
      ar: 'مسح سجل التصفح وملفات تعريف الارتباط بين الحين والآخر يساعد على حماية خصوصيتك. كما يزيل كلمات المرور المحفوظة التي قد يراها شخص آخر يستخدم جهازك.',
    },
  },
  {
    id: 'gn4', category: 'general', icon: '👁️',
    title: { en: 'Review Your Privacy Settings', ar: 'راجع إعدادات الخصوصية' },
    content: {
      en: 'On social media sites, check your privacy settings to make sure only people you trust can see your personal information, photos, and posts. Setting your profile to "friends only" is much safer than "public".',
      ar: 'على مواقع التواصل الاجتماعي، راجع إعدادات الخصوصية للتأكد من أن فقط من تثق بهم يستطيعون رؤية معلوماتك الشخصية وصورك ومنشوراتك. ضبط الملف الشخصي على "الأصدقاء فقط" أكثر أمانًا بكثير من "عام".',
    },
  },
  {
    id: 'gn5', category: 'general', icon: '💳',
    title: { en: 'Check Your Bank Statements Regularly', ar: 'راجع كشوف حسابك المصرفي بانتظام' },
    content: {
      en: 'Look at your bank and credit card statements every month. If you see any charge you do not recognise, report it to your bank immediately. Catching fraud early limits the damage.',
      ar: 'اطّلع على كشوف حساباتك المصرفية وبطاقات الائتمان كل شهر. إذا رأيت أي رسوم لا تتعرف عليها، أبلغ بنكك فورًا. اكتشاف الاحتيال مبكرًا يُقلّل الضرر.',
    },
  },
];

export default tipsDatabase;
