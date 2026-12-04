export interface DiagnosisCatalogEntry {
  code: string;
  name: string;
  keywords: string[];
}

export const diagnosisCatalog: DiagnosisCatalogEntry[] = [
  {
    code: "N70",
    name: "Сальпингит ба оофорит",
    keywords: ["үр дамжуулах хоолой", "өндгөвч", "сальпингит", "оофорит", "salpingitis", "oophoritis"],
  },
  {
    code: "N71",
    name: "Умайн хүзүүг хамраагүй умайн үрэвсэлт өвчнүүд",
    keywords: ["умай", "үрэвсэл", "uterus", "inflammatory disease"],
  },
  {
    code: "N72",
    name: "Умайн хүзүүний үрэвсэлт өвчин",
    keywords: ["умайн хүзүү", "үрэвсэл", "cervicitis", "inflammatory disease"],
  },
  {
    code: "N73",
    name: "Эмэгтэйн аарцгийн эрхтэний бусад үрэвсэлт өвчин",
    keywords: ["аарцаг", "үрэвсэл", "pelvic inflammatory disease"],
  },
  {
    code: "N74",
    name: "Өөр бүлэгт ангилсан өвчний үеийн эмэгтэйн аарцгийн эрхтэний үрэвсэлт өвчнүүд",
    keywords: ["аарцаг", "үрэвсэл", "pelvic inflammatory disorders"],
  },
  {
    code: "N75",
    name: "Бартолины булчирхайн өвчнүүд",
    keywords: ["бартолины булчирхай", "уйланхай", "буглаа", "bartholin gland"],
  },
  {
    code: "N76",
    name: "Үтрээ ба оодойн бусад үрэвсэлт өвчин",
    keywords: ["үтрээ", "оодой", "үрэвсэл", "vaginitis", "vulvitis"],
  },
  {
    code: "N77",
    name: "Өөр бүлэгт ангилсан өвчний үеийн үтрээ ба оодойн яршил ба үрэвсэл",
    keywords: ["үтрээ", "оодой", "яршил", "үрэвсэл", "vulvovaginal inflammation"],
  },
  {
    code: "N80",
    name: "Эндометриоз",
    keywords: ["эндометриоз", "endometriosis"],
  },
  {
    code: "N81",
    name: "Эм бэлэг эрхтэн унжих",
    keywords: ["унжилт", "эм бэлэг эрхтэн", "female genital prolapse"],
  },
  {
    code: "N83",
    name: "Өндгөвч, үр дамжуулах хоолой ба өргөн холбоосны үрэвсэлт бус эмгэг",
    keywords: ["өндгөвч", "үр дамжуулах хоолой", "уйланхай", "өндгөвчний мушгиралт", "ovary", "fallopian tube"],
  },
  {
    code: "N84",
    name: "Эм бэлэг эрхтэний ур",
    keywords: ["ур", "полип", "умайн полип", "polyp", "female genital tract"],
  },
  {
    code: "N85",
    name: "Умайн хүзүүнээс бусад хэсгийн умайн үрэвсэлт бус өвчин",
    keywords: ["умай", "үрэвсэлт бус", "uterus", "noninflammatory"],
  },
  {
    code: "N86",
    name: "Умайн хүзүүний шархлаа ба шамраас",
    keywords: ["умайн хүзүү", "шархлаа", "элэгдэл", "erosion", "ectropion"],
  },
  {
    code: "N87",
    name: "Умайн хүзүүний дисплази",
    keywords: ["умайн хүзүү", "дисплази", "dysplasia"],
  },
  {
    code: "N88",
    name: "Умайн хүзүүний бусад үрэвсэлт бус өвчин",
    keywords: ["умайн хүзүү", "үрэвсэлт бус", "cervix"],
  },
  {
    code: "N89",
    name: "Үтрээний бусад үрэвсэлт бус өвчин",
    keywords: ["үтрээ", "үрэвсэлт бус", "vagina"],
  },
  {
    code: "N90",
    name: "Хярзан ба оодойн бусад үрэвсэлт бус өвчин",
    keywords: ["хярзан", "оодой", "үрэвсэлт бус", "vulva", "perineum"],
  },
  {
    code: "N91",
    name: "Биений юмгүйдэх, биений юм бага хэмжээтэй ба ховор үзэгдэх",
    keywords: ["биений юм", "сарын тэмдэг", "цус бага", "amenorrhoea", "menstruation"],
  },
  {
    code: "N92",
    name: "Биений юм их хэмжээтэй, ойрхон ба тогтворгүй мөчлөгтэй үзэгдэх",
    keywords: ["биений юм", "сарын тэмдэг", "их хэмжээтэй", "тогтворгүй мөчлөг", "menstruation"],
  },
  {
    code: "N93",
    name: "Умай ба үтрээнээс цус алдах бусад хямрал",
    keywords: ["умай", "үтрээ", "цус алдалт", "bleeding"],
  },
  {
    code: "N94",
    name: "Эм бэлэг эрхтэн ба биеийн юмны мөчлөгтэй холбоотой өвдөлтийн ба бусад байдал",
    keywords: ["өвдөлт", "сарын тэмдэг", "мөчлөг", "pain", "menstrual"],
  },
  {
    code: "N95",
    name: "Цэвэршилт ба цэвэршилт тойрны бусад хямрал",
    keywords: ["цэвэршилт", "цэвэршилтийн үе", "menopause", "perimenopause"],
  },
  {
    code: "N97",
    name: "Эмэгтэйн үргүйдэл",
    keywords: ["үргүйдэл", "эмэгтэй", "female infertility"],
  },
  {
    code: "Z30.0",
    name: "Жирэмслэхээс хамгаалах тухай ерөнхий зөвлөгөө, зөвлөмж",
    keywords: ["жирэмслэлтээс хамгаалах", "зөвлөгөө", "contraception", "counselling"],
  },
  {
    code: "Z30.1",
    name: "Ерөндөг тавих",
    keywords: ["ерөндөг", "умайн хэрэгсэл", "intrauterine contraceptive device"],
  },
  {
    code: "Z30.2",
    name: "Үргүйтгэл",
    keywords: ["үргүйтгэл", "sterilization"],
  },
  {
    code: "Z30.3",
    name: "Сарын тэмдэг зориудаар сэдээх",
    keywords: ["сарын тэмдэг", "menstrual extraction"],
  },
  {
    code: "Z30.4",
    name: "Жирэмслэхээс хамгаалах эмийн хэрэглээний тандалт",
    keywords: ["эмийн хэрэглээ", "жирэмслэлтээс хамгаалах", "contraceptive drugs"],
  },
  {
    code: "Z30.5",
    name: "Умайн ерөндөгний хэрэглээний тандалт",
    keywords: ["ерөндөг", "умайн хэрэгсэл", "contraceptive device"],
  },
  {
    code: "Z30.8",
    name: "Жирэмслэхээс хамгаалах бусад зохицуулга",
    keywords: ["жирэмслэлтээс хамгаалах", "contraceptive management"],
  },
  {
    code: "Z30.9",
    name: "Жирэмслэхээс хамгаалах зохицуулга, тодорхойгүй",
    keywords: ["жирэмслэлтээс хамгаалах", "тодорхойгүй", "contraceptive management"],
  },
  {
    code: "Z01.4",
    name: "Эмэгтэйчүүдийн ерөнхий үзлэг",
    keywords: ["үзлэг", "эмэгтэйчүүд", "гинекологийн", "gynecological", "examination"],
  },
];
