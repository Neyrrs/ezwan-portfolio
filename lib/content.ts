/**
 * Everything the site says, in both languages. Edit this file to update the site.
 */
export type Lang = "en" | "id";
type T = Record<Lang, string>;

/** The address search engines and link previews should use. */
export const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ezwan-porto.web.id";

export const person = {
  name: "Ezwan Ibnu Yassar",
  short: "Ezwan",
  handle: "Neyrrs",
  photo: "/ezwan-ibnu-yassar.webp",
  email: "neyrworks@gmail.com",
  github: "https://github.com/Neyrrs",
  linkedin: "https://www.linkedin.com/in/ezwan-ibnu-yassar-80792b340/",
  instagram: "https://www.instagram.com/dwonvy/",
  cv: "/docs/CV-Ezwan-Ibnu-Yassar.pdf",
};

export const ui = {
  title: { en: "Ezwan Ibnu Yassar | System Engineer Portfolio", id: "Ezwan Ibnu Yassar | Portofolio System Engineer" },
  description: {
    en: "Portfolio of Ezwan Ibnu Yassar, system engineer at Virtus Technology Indonesia in Jakarta. Linux, Ansible, Redis, and web apps such as Solera and Solearn.",
    id: "Portofolio Ezwan Ibnu Yassar, system engineer di Virtus Technology Indonesia, Jakarta. Linux, Ansible, Redis, dan aplikasi web seperti Solera dan Solearn.",
  },
  photoAlt: { en: "Ezwan Ibnu Yassar, system engineer", id: "Ezwan Ibnu Yassar, system engineer" },
  skip: { en: "Skip to work", id: "Langsung ke proyek" },
  work: { en: "Work", id: "Proyek" },
  journey: { en: "Journey", id: "Perjalanan" },
  contact: { en: "Contact", id: "Kontak" },
  music: { en: "Music", id: "Musik" },
  musicPlay: { en: "Play music", id: "Putar musik" },
  musicStop: { en: "Stop music", id: "Hentikan musik" },
  otherLang: { en: "Bahasa Indonesia", id: "English" },
  visit: { en: "Visit", id: "Buka" },
  close: { en: "Close", id: "Tutup" },
  view: { en: "View certificate", id: "Lihat sertifikat" },
} satisfies Record<string, T>;

export const hero = {
  lead: {
    en: "I'm a system engineer at Virtus Technology Indonesia. I keep servers running, and I build the web apps on top of them.",
    id: "Aku system engineer di Virtus Technology Indonesia. Aku menjaga server tetap jalan, dan membangun aplikasi web di atasnya.",
  },
} satisfies Record<string, T>;

/** What the music button announces. The file itself is public/music.mp3 or public/music.m4a. */
export const music = { title: "Is It the Answer", artist: "Reality Club" };

export const bassline: { at: number; text: T }[] = [
  { at: 0, text: { en: "Good infrastructure", id: "Infrastruktur yang baik" } },
  { at: 0.24, text: { en: "is like a good bassline.", id: "itu seperti bassline." } },
  { at: 0.62, text: { en: "You notice when it stops.", id: "Baru terasa saat berhenti." } },
];

export interface Tool {
  scene: "hosts" | "slots" | "layers";
  title: T;
  body: T;
}
export const tools: Tool[] = [
  {
    scene: "hosts",
    title: { en: "Change one file, update every server", id: "Ubah satu file, semua server ikut" },
    body: {
      en: "With Red Hat Ansible Automation Platform, a change is written once and applied to every host in the same way. No one has to log in to each machine at midnight.",
      id: "Dengan Red Hat Ansible Automation Platform, perubahan ditulis sekali lalu diterapkan ke semua host dengan cara yang sama. Tak ada yang harus login ke mesin satu per satu tengah malam.",
    },
  },
  {
    scene: "slots",
    title: { en: "16,384 places to keep a key", id: "16.384 tempat menyimpan key" },
    body: {
      en: "Redis Cluster spreads its data over 16,384 hash slots. This disc has exactly that many dots, split into three shards. I design and set up Redis Enterprise for teams whose database can't keep up alone.",
      id: "Redis Cluster membagi datanya ke 16.384 hash slot. Piringan ini punya titik persis sebanyak itu, terbagi dalam tiga shard. Aku merancang dan memasang Redis Enterprise untuk tim yang databasenya sudah kewalahan.",
    },
  },
  {
    scene: "layers",
    title: { en: "Someone has to look after the lower floors", id: "Harus ada yang menjaga lantai bawah" },
    body: {
      en: "Red Hat Enterprise Linux at the bottom, containers above it, your application on top. The lower floors are my job. The top one used to be, and I still build there.",
      id: "Red Hat Enterprise Linux di dasar, container di atasnya, aplikasimu di puncak. Lantai bawah adalah pekerjaanku. Lantai atas dulu juga, dan aku masih membangun di sana.",
    },
  },
];

export interface Project {
  id: string;
  name: string;
  what: T;
  body: T;
  role: T;
  stack: string;
  shot: string;
  alt: T;
  /** Leave empty while a site is offline, so visitors never land on an error page. */
  url: string;
}
export const projects: Project[] = [
  {
    id: "solera",
    name: "Solera",
    what: { en: "Canteen orders without the queue", id: "Pesan kantin tanpa antre" },
    body: {
      en: "Students and teachers order school canteen food from their own phones. I turned the design team's files into the interface, reworked the ordering flow and its validation, and added role management for schools and organisations.",
      id: "Siswa dan guru memesan makanan kantin sekolah dari ponsel masing-masing. Aku menerjemahkan desain tim UI/UX menjadi antarmuka, merapikan alur pesan dan validasinya, serta menambah pengelolaan peran untuk sekolah dan organisasi.",
    },
    role: { en: "Freelance frontend developer, September 2025 to May 2026", id: "Freelance frontend developer, September 2025 sampai Mei 2026" },
    stack: "Next.js, shadcn/ui, Tailwind, TanStack Query",
    shot: "/projects/solera.webp",
    alt: { en: "Solera home screen with wallet balance, transfer and donation buttons", id: "Layar utama Solera dengan saldo, tombol transfer, dan donasi" },
    url: "",
  },
  {
    id: "solearn",
    name: "Solearn",
    what: { en: "The front door of an AI study app", id: "Pintu depan aplikasi belajar AI" },
    body: {
      en: "The website for Solearn, an AI learning app for students. I built the responsive pages, connected the API, added Google and Apple sign-in, and made both ends load faster.",
      id: "Situs untuk Solearn, aplikasi belajar berbasis AI untuk pelajar. Aku membangun halaman responsifnya, menyambungkan API, menambah login Google dan Apple, serta mempercepat sisi depan dan belakangnya.",
    },
    role: { en: "Freelance frontend developer, November to December 2025", id: "Freelance frontend developer, November sampai Desember 2025" },
    stack: "Next.js, shadcn/ui, Motion, Axios",
    shot: "/projects/solearn.webp",
    alt: { en: "Solearn landing page showing the mobile app and its dolphin mascot", id: "Halaman depan Solearn dengan aplikasi mobile dan maskot lumba-lumba" },
    url: "",
  },
  {
    id: "giunco",
    name: "Giunco",
    what: { en: "A perfume you can almost smell", id: "Parfum yang nyaris tercium" },
    body: {
      en: "A product catalogue for Giunco, a local perfume brand. It opens on the bottle, up close in green mist, then goes straight to the range. I led the intern team at Alus Technology that designed and shipped it.",
      id: "Katalog produk untuk Giunco, merek parfum lokal. Halamannya dibuka dengan botol dari dekat dalam kabut hijau, lalu langsung ke daftar produknya. Aku memimpin tim magang di Alus Technology yang merancang dan merilisnya.",
    },
    role: { en: "Fullstack intern and team lead, October 2025 to February 2026", id: "Magang fullstack dan team lead, Oktober 2025 sampai Februari 2026" },
    stack: "Laravel, Tailwind, GSAP",
    shot: "/projects/giunco.webp",
    alt: { en: "Giunco home page, a black perfume bottle over repeated green lettering", id: "Halaman utama Giunco, botol parfum hitam di atas tulisan berulang berlatar hijau" },
    url: "https://giunco.id",
  },
  {
    id: "astrocheck",
    name: "Astrocheck",
    what: { en: "The library guest book, minus the book", id: "Buku tamu perpustakaan, tanpa bukunya" },
    body: {
      en: "Students at SMKN 1 Cibinong sign in to the school library with their student number. Librarians see who came and when on a dashboard instead of in a paper book.",
      id: "Siswa SMKN 1 Cibinong masuk ke perpustakaan sekolah dengan NISN mereka. Petugas melihat siapa yang datang dan kapan lewat dashboard, bukan lagi buku tulis.",
    },
    role: { en: "Built for SMKN 1 Cibinong", id: "Dibuat untuk SMKN 1 Cibinong" },
    stack: "Next.js, Tailwind, Recharts, React Hook Form",
    shot: "/projects/astrocheck.webp",
    alt: { en: "Astrocheck sign-in form over a blue wave background", id: "Form login Astrocheck di atas latar gelombang biru" },
    url: "",
  },
];

/* ---------- Journey ---------- */

/** Months since January 2020 to track units. Busy months get more room than quiet ones. */
export function track(month: number) {
  const seg: [number, number][] = [[42, 0.35], [66, 1.1], [78, 3.4], [84, 2.2]];
  let from = 0;
  let u = 0;
  for (const [to, rate] of seg) {
    const m = Math.min(month, to);
    if (m > from) u += (m - from) * rate;
    from = to;
  }
  return u;
}
export const TRACK_END = track(84);

export interface Note {
  id: string;
  lane: 0 | 1 | 2 | 3;
  from: number;
  to: number;
  fret: number;
  label: string;
  title: T;
  dates: T;
  body: T;
  /** Start or end known only to the year: drawn with a soft edge. */
  softStart?: boolean;
  open?: boolean;
  raised?: boolean;
}
export const lanes: T[] = [
  { en: "Training and internship", id: "Pelatihan dan magang" },
  { en: "Freelance", id: "Freelance" },
  { en: "Student council", id: "OSIS" },
  { en: "School, then full time", id: "Sekolah, lalu kerja penuh" },
];
export const notes: Note[] = [
  {
    id: "smp1", lane: 3, from: 6, to: 30, fret: 0, label: "SMPN 1 Ciawi",
    title: { en: "SMPN 1 Ciawi", id: "SMPN 1 Ciawi" },
    dates: { en: "2020 to 2022", id: "2020 sampai 2022" },
    body: { en: "Junior high school in Bogor.", id: "SMP di Bogor." },
  },
  {
    id: "smp3", lane: 3, from: 30.4, to: 41.6, fret: 3, label: "SMPN 3",
    title: { en: "SMPN 3 Cibinong", id: "SMPN 3 Cibinong" },
    dates: { en: "2022 to 2023", id: "2022 sampai 2023" },
    body: { en: "Finished junior high after moving schools.", id: "Menyelesaikan SMP setelah pindah sekolah." },
  },
  {
    id: "smk", lane: 3, from: 42, to: 77, fret: 0, label: "SMKN 1 Cibinong",
    title: { en: "SMKN 1 Cibinong", id: "SMKN 1 Cibinong" },
    dates: { en: "July 2023 to May 2026", id: "Juli 2023 sampai Mei 2026" },
    body: { en: "Vocational high school, software and game development. This is where the web work started.", id: "SMK jurusan Pengembangan Perangkat Lunak dan Gim. Di sinilah aku mulai membuat web." },
  },
  {
    id: "idn", lane: 0, from: 46, to: 47.4, fret: 2, label: "IDN",
    title: { en: "Programmer class, IDN Mengajar", id: "Kelas Programmer, IDN Mengajar" },
    dates: { en: "November 2023", id: "November 2023" },
    body: { en: "First websites, in HTML, CSS and Bootstrap, taught by students of Politeknik IDN.", id: "Situs-situs pertama dengan HTML, CSS, dan Bootstrap, diajar mahasiswa Politeknik IDN." },
  },
  {
    id: "digiup", lane: 0, from: 53, to: 55.4, fret: 4, label: "DigiUp",
    title: { en: "Telkom DigiUp, UI/UX", id: "Telkom DigiUp, UI/UX" },
    dates: { en: "2024", id: "2024" },
    body: { en: "One project from start to finish in Figma: client research, wireframes, prototype.", id: "Satu proyek dari awal sampai akhir di Figma: riset klien, wireframe, prototipe." },
  },
  {
    id: "bnsp", lane: 0, from: 60.5, to: 61.5, fret: 5, label: "BNSP",
    title: { en: "BNSP certified, junior multimedia designer", id: "Sertifikasi BNSP, Desainer Multimedia Muda" },
    dates: { en: "January 2025", id: "Januari 2025" },
    body: { en: "National competency certificate, valid for three years.", id: "Sertifikat kompetensi nasional, berlaku tiga tahun." },
  },
  {
    id: "clevio", lane: 0, from: 63.6, to: 65, fret: 2, label: "Clevio",
    title: { en: "Game development, Clevio", id: "Pengembangan gim, Clevio" },
    dates: { en: "2025", id: "2025" },
    body: { en: "Built games with AI for children with special needs.", id: "Membuat gim dengan bantuan AI untuk anak berkebutuhan khusus." },
  },
  {
    id: "osis", lane: 2, from: 66, to: 75.9, fret: 5, label: "Student council president", softStart: true,
    title: { en: "Student council president", id: "Ketua Umum OSIS" },
    dates: { en: "2025 to April 2026", id: "2025 sampai April 2026" },
    body: { en: "Led the council at SMKN 1 Cibinong, planning school events and speaking for students to the school's management. Also vice president of the English Club.", id: "Memimpin OSIS SMKN 1 Cibinong, merancang kegiatan sekolah dan menyampaikan suara siswa ke pihak sekolah. Juga wakil ketua English Club." },
  },
  {
    id: "solera", lane: 1, from: 68, to: 77, fret: 2, label: "Solera",
    title: { en: "Solera, freelance frontend developer", id: "Solera, freelance frontend developer" },
    dates: { en: "September 2025 to May 2026", id: "September 2025 sampai Mei 2026" },
    body: { en: "Interface, ordering flow and role management for the school canteen platform.", id: "Antarmuka, alur pesan, dan pengelolaan peran untuk platform kantin sekolah." },
  },
  {
    id: "alus", lane: 0, from: 69, to: 73.9, fret: 4, label: "Alus Technology",
    title: { en: "Alus Technology, intern and team lead", id: "Alus Technology, magang dan team lead" },
    dates: { en: "October 2025 to February 2026", id: "Oktober 2025 sampai Februari 2026" },
    body: { en: "Led the intern developers. We shipped the Giunco catalogue and a multi-level sales system in Laravel, Inertia and React.", id: "Memimpin para developer magang. Kami merilis katalog Giunco dan sistem penjualan berjenjang dengan Laravel, Inertia, dan React." },
  },
  {
    id: "solearn", lane: 1, from: 70, to: 71.9, fret: 7, label: "Solearn", raised: true,
    title: { en: "Solearn, freelance frontend developer", id: "Solearn, freelance frontend developer" },
    dates: { en: "November to December 2025", id: "November sampai Desember 2025" },
    body: { en: "A second client. For two months every string was ringing: school, council, internship and two freelance jobs.", id: "Klien kedua. Selama dua bulan semua senar berbunyi: sekolah, OSIS, magang, dan dua pekerjaan freelance." },
  },
  {
    id: "virtus", lane: 3, from: 77.6, to: 84, fret: 5, label: "Virtus Technology Indonesia", open: true,
    title: { en: "Virtus Technology Indonesia, system engineer", id: "Virtus Technology Indonesia, system engineer" },
    dates: { en: "2026 to now", id: "2026 sampai sekarang" },
    body: { en: "Designing and implementing Red Hat Enterprise Linux, Ansible Automation Platform and Redis Enterprise for clients, from South Jakarta.", id: "Merancang dan mengimplementasikan Red Hat Enterprise Linux, Ansible Automation Platform, dan Redis Enterprise untuk klien, dari Jakarta Selatan." },
  },
];
export const journeyTitle: T = { en: "Six years on four strings", id: "Enam tahun di empat senar" };

export const kit: {
  title: T;
  rows: string[][];
  groups: T[];
  jobsLabel: T;
  hint: T;
  usedOn: T;
  notes: Record<string, T>;
} = {
  title: { en: "Tools, from the heaviest string to the lightest", id: "Alat kerja, dari senar paling tebal ke paling tipis" },
  rows: [
    ["Red Hat Enterprise Linux", "Ansible", "Redis Enterprise", "Podman", "Docker"],
    ["TypeScript", "Next.js", "NestJS", "Laravel", "TanStack Query"],
    ["PostgreSQL", "MySQL", "MongoDB", "Git", "Figma"],
    ["PHP", "Java", "C#", "Dart", "GDScript"],
  ],
  groups: [
    { en: "Servers", id: "Server" },
    { en: "Web", id: "Web" },
    { en: "Data and design", id: "Data dan desain" },
    { en: "Also written in", id: "Bahasa lain" },
  ],
  jobsLabel: { en: "Show the tools a job used", id: "Tampilkan alat yang dipakai di sebuah pekerjaan" },
  hint: {
    en: "Pick a job to see which strings it played, or a tool to see what it does.",
    id: "Pilih pekerjaan untuk lihat senar mana yang dipakai, atau alat untuk lihat fungsinya.",
  },
  usedOn: { en: "Used on", id: "Dipakai di" },
  notes: {
    "Red Hat Enterprise Linux": { en: "The operating system the servers run on.", id: "Sistem operasi tempat server berjalan." },
    Ansible: { en: "A change is written once and applied to every server.", id: "Perubahan ditulis sekali, diterapkan ke semua server." },
    "Redis Enterprise": { en: "An in-memory database spread across several servers.", id: "Database di memori yang dibagi ke beberapa server." },
    Podman: { en: "Runs containers without a background service.", id: "Menjalankan container tanpa layanan latar belakang." },
    Docker: { en: "Packs an app and everything it needs into a container.", id: "Membungkus aplikasi dan semua kebutuhannya dalam container." },
    TypeScript: { en: "JavaScript with types, so mistakes show up early.", id: "JavaScript bertipe, jadi salah ketahuan lebih awal." },
    "Next.js": { en: "A React framework for fast websites.", id: "Framework React untuk situs yang cepat." },
    NestJS: { en: "A structured framework for Node.js back ends.", id: "Framework Node.js untuk backend yang rapi." },
    Laravel: { en: "A PHP framework for whole web applications.", id: "Framework PHP untuk aplikasi web utuh." },
    "TanStack Query": { en: "Fetches server data and keeps it fresh on screen.", id: "Mengambil data server dan menjaganya tetap segar di layar." },
    PostgreSQL: { en: "A relational database that is strict about data.", id: "Database relasional yang ketat soal data." },
    MySQL: { en: "A relational database behind much of the web.", id: "Database relasional yang dipakai banyak situs." },
    MongoDB: { en: "Stores data as documents instead of tables.", id: "Menyimpan data sebagai dokumen, bukan tabel." },
    Git: { en: "Keeps every version of the code.", id: "Menyimpan setiap versi kode." },
    Figma: { en: "Where screens are designed before they are built.", id: "Tempat layar dirancang sebelum dibuat." },
    PHP: { en: "The server language under Laravel.", id: "Bahasa server di balik Laravel." },
    Java: { en: "A typed language that runs on the Java virtual machine.", id: "Bahasa bertipe yang berjalan di Java virtual machine." },
    "C#": { en: "Microsoft's typed language, also used in Unity games.", id: "Bahasa bertipe dari Microsoft, juga dipakai di gim Unity." },
    Dart: { en: "The language Flutter apps are written in.", id: "Bahasa untuk menulis aplikasi Flutter." },
    GDScript: { en: "The scripting language of the Godot game engine.", id: "Bahasa skrip engine gim Godot." },
  },
};

/** Only what the rest of this page, or the CV, says each job used. */
export const jobs: { name: string; what: T; tools: string[] }[] = [
  {
    name: "Virtus",
    what: { en: "System engineer, 2026 to now", id: "System engineer, 2026 sampai sekarang" },
    tools: ["Red Hat Enterprise Linux", "Ansible", "Redis Enterprise"],
  },
  { name: "Solera", what: { en: "Canteen orders without the queue", id: "Pesan kantin tanpa antre" }, tools: ["Next.js", "TanStack Query"] },
  { name: "Solearn", what: { en: "The front door of an AI study app", id: "Pintu depan aplikasi belajar AI" }, tools: ["Next.js"] },
  {
    name: "Alus Technology",
    what: { en: "Where I led the interns who built Giunco", id: "Tempat aku memimpin anak magang yang membangun Giunco" },
    tools: ["Laravel", "PHP"],
  },
  { name: "Astrocheck", what: { en: "The library guest book, minus the book", id: "Buku tamu perpustakaan, tanpa bukunya" }, tools: ["Next.js"] },
  { name: "DigiUp", what: { en: "UI/UX training at Telkom, 2024", id: "Pelatihan UI/UX di Telkom, 2024" }, tools: ["Figma"] },
];

/* ---------- Certificates ---------- */

export interface Certificate {
  title: T;
  issuer: string;
  date: T;
  image: string;
  w: number;
  h: number;
}
export const certificatesTitle: T = { en: "Certificates", id: "Sertifikat" };
export const certificates: Certificate[] = [
  { title: { en: "Student council president, 2025/2026 term", id: "Ketua Umum OSIS, periode 2025/2026" }, issuer: "SMKN 1 Cibinong", date: { en: "April 2026", id: "April 2026" }, image: "/certificates/osis-president.webp", w: 1280, h: 824 },
  { title: { en: "Internship, October 2025 to February 2026", id: "Praktek Kerja Lapangan, Oktober 2025 sampai Februari 2026" }, issuer: "Alus Technology", date: { en: "February 2026", id: "Februari 2026" }, image: "/certificates/alus-internship.webp", w: 1125, h: 710 },
  { title: { en: "Junior multimedia designer, certificate of competence", id: "Desainer Multimedia Muda, sertifikat kompetensi" }, issuer: "BNSP", date: { en: "January 2025", id: "Januari 2025" }, image: "/certificates/bnsp-multimedia.webp", w: 571, h: 826 },
  { title: { en: "Programmer class participant", id: "Peserta kelas Programmer" }, issuer: "Politeknik IDN", date: { en: "November 2023", id: "November 2023" }, image: "/certificates/idn-programmer.webp", w: 842, h: 595 },
];

export const contact = {
  lead: { en: "Tell me what keeps going down, or what you want to put up.", id: "Ceritakan apa yang sering tumbang, atau apa yang mau dibangun." },
  cv: { en: "Download CV", id: "Unduh CV" },
} satisfies Record<string, T>;
