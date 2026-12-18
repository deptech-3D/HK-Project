import { HousekeepingProject, ProjectCategory, ProjectPriority, UserAccount } from '../types';

export const INITIAL_USERS: UserAccount[] = [
  {
    id: 'usr-hk-1',
    username: 'admin',
    fullName: 'Executive Housekeeper (Admin)',
    email: 'hk.admin@midtownhotel.co.id',
    role: 'Admin',
    password: 'admin',
    active: true,
    lastLogin: '-'
  },
  {
    id: 'usr-hk-2',
    username: 'supervisor',
    fullName: 'Floor Supervisor Housekeeping',
    email: 'hk.spv@midtownhotel.co.id',
    role: 'Staff',
    password: 'staff',
    active: true,
    lastLogin: '-'
  }
];

export interface HousekeepingTemplate {
  id: string;
  title: string;
  category: ProjectCategory;
  defaultArea: string;
  defaultTeam: string;
  priority: ProjectPriority;
  recommendedCycle: string;
  description: string;
  checklistLabels: string[];
}

export const HOUSEKEEPING_PROJECT_TEMPLATES: HousekeepingTemplate[] = [
  {
    id: 'tpl-deep-clean',
    title: 'Deep Cleaning Kamar Berkala',
    category: 'Deep Cleaning Kamar',
    defaultArea: 'Lantai 3 (Kamar 301–315)',
    defaultTeam: 'Tim Room Attendant & Houseman',
    priority: 'Tinggi',
    recommendedCycle: 'Per 3 Bulan',
    description: 'Pembersihan menyeluruh area kamar, kamar mandi, kerak kaca shower, exhaust fan, dan kolong furnitur.',
    checklistLabels: [
      'Stripping linen & vakum matras serta headboard',
      'Descaling kerak kaca shower, keran & nat keramik kamar mandi',
      'Pembersihan grill AC, exhaust fan & lampu plafon',
      'Polishing furnitur kayu, meja kerja & pintu kamar',
      'Inspeksi QC Supervisor & dokumentasi foto Before/After'
    ]
  },
  {
    id: 'tpl-marble',
    title: 'Kristalisasi & Buffing Lantai Marmer',
    category: 'Public Area & Marble',
    defaultArea: 'Lobby Utama & Lift Foyer Lt. 1',
    defaultTeam: 'Public Area Team / Vendor Poles',
    priority: 'Tinggi',
    recommendedCycle: 'Per 4 Bulan',
    description: 'Mengembalikan kilap alami lantai marmer area publik sekaligus menutup pori batu dari goresan.',
    checklistLabels: [
      'Sterilisasi area & pemasangan wet floor / barrier sign',
      'Stripping lapisan wax lama dan scrub lantai marmer',
      'Aplikasi powder crystallizer & buffing low-speed machine',
      'Netralisasi, dry buffing high-gloss & inspeksi pantulan cahaya'
    ]
  },
  {
    id: 'tpl-carpet',
    title: 'Shampooing & Ekstraksi Karpet',
    category: 'Carpet & Upholstery',
    defaultArea: 'Grand Ballroom & Koridor Lt. 2–5',
    defaultTeam: 'Tim Houseman & Upholstery',
    priority: 'Sedang',
    recommendedCycle: 'Per 3–6 Bulan',
    description: 'Pembersihan mendalam noda membandel, debu tungau, dan bau apek pada karpet koridor maupun ballroom.',
    checklistLabels: [
      'Dry vacuum menyeluruh seluruh permukaan karpet',
      'Spotting treatment untuk noda kopi, tinta, atau minyak',
      'Rotary shampooing & hot-water extraction',
      'Pengeringan menggunakan air mover / blower & deodorizing'
    ]
  },
  {
    id: 'tpl-curtain',
    title: 'Laundering Gordyn, Vitrase & Cushion',
    category: 'Linen & Curtain',
    defaultArea: 'Kamar Suite & Deluxe Lt. 2',
    defaultTeam: 'Tim Laundry & Seamstress',
    priority: 'Sedang',
    recommendedCycle: 'Per 6 Bulan',
    description: 'Pencucian berkala tirai blackout, vitrase, bed runner, dan sarung bantal sofa agar tetap higienis dan bebas debu.',
    checklistLabels: [
      'Pelepasan gordyn & vitrase beserta pelabelan nomor kamar',
      'Pengecekan hook, rel tirai & perbaikan jahitan yang lepas',
      'Washing / dry cleaning sesuai standar jenis kain',
      'Steaming, pemasangan kembali & pemeriksaan jatuh lipatan'
    ]
  },
  {
    id: 'tpl-mattress',
    title: 'Mattress Flipping & UV Sanitizing',
    category: 'Linen & Curtain',
    defaultArea: 'Seluruh Kamar Lantai 5',
    defaultTeam: 'Tim Room Attendant',
    priority: 'Sedang',
    recommendedCycle: 'Per 3 Bulan',
    description: 'Rotasi matras 180 derajat untuk menjaga keawetan pegas, diikuti vakum HEPA dan sanitasi UV-C.',
    checklistLabels: [
      'Pelepasan mattress protector & penggantian pelindung baru',
      'HEPA vacuum tungau di kedua sisi matras & divan',
      'Rotasi / flipping matras sesuai label kuartal',
      'Sanitasi UV-C / anti-dustmite spray & pencatatan tag matras'
    ]
  },
  {
    id: 'tpl-pest',
    title: 'Pest Control, Fogging & Sanitasi Area',
    category: 'Pest Control & Sanitasi',
    defaultArea: 'Pantry HK, Linen Chute & Corridor',
    defaultTeam: 'Vendor Pest Control + Public Area',
    priority: 'Tinggi',
    recommendedCycle: 'Bulanan',
    description: 'Pencegahan hama kecoa, semut, nyamuk, dan tikus di area operasional housekeeping dan gudang linen.',
    checklistLabels: [
      'Inspeksi titik rawan (drainase, pantry, shaft linen, gudang chemical)',
      'Aplikasi gel baiting kecoa & semut di celah kabinet',
      'Cold fogging / misting disinfektan area tertutup',
      'Pengecekan glue trap rodent & laporan berita acara vendor'
    ]
  },
  {
    id: 'tpl-silicone',
    title: 'Recaulking Silicone & Grout Kamar Mandi',
    category: 'Renovasi & FF&E',
    defaultArea: 'Kamar Mandi Lantai 4 (401–412)',
    defaultTeam: 'Housekeeping + Engineering Support',
    priority: 'Tinggi',
    recommendedCycle: 'Per 6 Bulan',
    description: 'Mengganti sealant silikon wastafel/bathtub yang menghitam berjamur dan menyikat nat keramik.',
    checklistLabels: [
      'Pengerokan silicone lama yang berjamur di wastafel & shower box',
      'Deep scrubbing nat keramik dengan chemical pembersih jamur',
      'Pengeringan area sebelum aplikasi sealant anti-fungus baru',
      'Curing time minimal 6 jam & uji kebocoran sebelum kamar dijual'
    ]
  },
  {
    id: 'tpl-highglass',
    title: 'High-Dusting Atrium & Kaca Eksterior',
    category: 'Public Area & Marble',
    defaultArea: 'Atrium Lobby, Chandelier & Kaca Fasad',
    defaultTeam: 'Public Area Special Team',
    priority: 'Rendah',
    recommendedCycle: 'Per 6 Bulan',
    description: 'Pembersihan area ketinggian yang tidak terjangkau daily cleaning menggunakan scaffolding atau teleskopik.',
    checklistLabels: [
      'Pemasangan scaffolding / alat pengaman kerja ketinggian (APD)',
      'High-dusting plafon, lampu gantung & kisi-kisi ventilasi tinggi',
      'Squeegee pembersihan kaca jendela tinggi bagian dalam & luar',
      'Pembersihan area kerja & serah terima ke Duty Manager'
    ]
  }
];

export const INITIAL_PROJECTS: HousekeepingProject[] = [
  {
    id: 'HKP-2026-001',
    projectName: 'Deep Cleaning & Descaling Kamar Lantai 3 (301–310)',
    areaCode: 'Lt. 3 · Kamar 301–310',
    category: 'Deep Cleaning Kamar',
    teamOrVendor: 'Tim Room Attendant Shift Pagi',
    startDate: '2026-12-10',
    dueDate: '2026-12-26',
    priority: 'Tinggi',
    progressPercent: 60,
    checklist: [
      { id: 'c1', label: 'Stripping linen & vakum matras serta headboard', done: true },
      { id: 'c2', label: 'Descaling kerak kaca shower, keran & nat keramik', done: true },
      { id: 'c3', label: 'Pembersihan grill AC, exhaust fan & lampu plafon', done: true },
      { id: 'c4', label: 'Polishing furnitur kayu & pintu kamar', done: false },
      { id: 'c5', label: 'Inspeksi QC Supervisor & foto Before/After', done: false }
    ],
    picName: 'Rina Kusuma (Floor Supervisor)',
    picEmail: 'hk.spv@midtownhotel.co.id',
    fileUrl: '',
    status: 'Dalam Proses',
    notes: 'Kamar 301–306 sudah selesai & ready for sale. Sisa 4 kamar dikerjakan saat status Vacant Dirty.',
    lastNotifSent: '-'
  },
  {
    id: 'HKP-2026-002',
    projectName: 'Kristalisasi & Buffing Lantai Marmer Lobby Utama',
    areaCode: 'Lt. 1 · Lobby & Lift Foyer',
    category: 'Public Area & Marble',
    teamOrVendor: 'Public Area Team',
    startDate: '2026-12-15',
    dueDate: '2026-12-22',
    priority: 'Tinggi',
    progressPercent: 25,
    checklist: [
      { id: 'c1', label: 'Sterilisasi zona kerja malam (00.00–05.00 WITA)', done: true },
      { id: 'c2', label: 'Stripping wax lama & wet scrubbing marmer', done: false },
      { id: 'c3', label: 'Aplikasi powder crystallizer & buffing', done: false },
      { id: 'c4', label: 'Dry buffing high-gloss & inspeksi pagi', done: false }
    ],
    picName: 'Andi Pratama (Public Area Leader)',
    picEmail: 'hk.admin@midtownhotel.co.id',
    fileUrl: '',
    status: 'Dalam Proses',
    notes: 'Dikerjakan bertahap pada jam operasional malam agar tidak mengganggu tamu check-in.',
    lastNotifSent: '-'
  },
  {
    id: 'HKP-2026-003',
    projectName: 'Shampooing Karpet Grand Ballroom & Pre-Function',
    areaCode: 'Lt. 2 · Ballroom & Pre-Function',
    category: 'Carpet & Upholstery',
    teamOrVendor: 'Tim Houseman & Upholstery',
    startDate: '2026-12-01',
    dueDate: '2026-12-15',
    priority: 'Tinggi',
    progressPercent: 75,
    checklist: [
      { id: 'c1', label: 'Dry vacuum seluruh permukaan karpet', done: true },
      { id: 'c2', label: 'Spotting treatment noda makanan/minuman', done: true },
      { id: 'c3', label: 'Rotary shampooing & extraction', done: true },
      { id: 'c4', label: 'Pengeringan blower & QC akhir sebelum event', done: false }
    ],
    picName: 'Dedi Setiawan (Houseman Leader)',
    picEmail: 'hk.spv@midtownhotel.co.id',
    fileUrl: '',
    status: 'Menunggu QC',
    notes: 'Area utama sudah kering; tinggal pengecekan ulang area sudut pintu masuk oleh Executive Housekeeper.',
    lastNotifSent: '-'
  },
  {
    id: 'HKP-2026-004',
    projectName: 'Laundering Gordyn & Vitrase Kamar Suite Lt. 6',
    areaCode: 'Lt. 6 · Suite Rooms',
    category: 'Linen & Curtain',
    teamOrVendor: 'Tim Laundry & Seamstress',
    startDate: '2026-12-20',
    dueDate: '2027-01-12',
    priority: 'Sedang',
    progressPercent: 0,
    checklist: [
      { id: 'c1', label: 'Pelepasan gordyn & pelabelan nomor kamar', done: false },
      { id: 'c2', label: 'Cek rel, roda pengait & jahitan tepi', done: false },
      { id: 'c3', label: 'Pencucian & steaming standar fabric', done: false },
      { id: 'c4', label: 'Pemasangan ulang & cek kerapihan', done: false }
    ],
    picName: 'Siti Aminah (Laundry Supervisor)',
    picEmail: 'hk.admin@midtownhotel.co.id',
    fileUrl: '',
    status: 'Belum Dikerjakan',
    notes: 'Koordinasi dengan Front Office untuk block kamar Suite secara bergantian.',
    lastNotifSent: '-'
  },
  {
    id: 'HKP-2026-005',
    projectName: 'Mattress Flipping & UV Sanitizing Kuartal IV',
    areaCode: 'Lt. 5 · Kamar 501–520',
    category: 'Linen & Curtain',
    teamOrVendor: 'Tim Room Attendant Lt. 5',
    startDate: '2026-12-05',
    dueDate: '2027-01-20',
    priority: 'Sedang',
    progressPercent: 100,
    checklist: [
      { id: 'c1', label: 'Ganti mattress protector yang kusam', done: true },
      { id: 'c2', label: 'HEPA vacuum tungau & debu', done: true },
      { id: 'c3', label: 'Rotasi matras 180 derajat & tag tanggal', done: true },
      { id: 'c4', label: 'UV-C sanitizing selesai seluruh kamar', done: true }
    ],
    picName: 'Rina Kusuma (Floor Supervisor)',
    picEmail: 'hk.spv@midtownhotel.co.id',
    fileUrl: '',
    status: 'Selesai',
    notes: 'Seluruh 20 kamar lantai 5 telah selesai dan diverifikasi QC.',
    lastNotifSent: '-'
  },
  {
    id: 'HKP-2026-006',
    projectName: 'General Pest Control & Fogging Pantry HK',
    areaCode: 'Lt. 1–6 · Linen Chute & Pantry',
    category: 'Pest Control & Sanitasi',
    teamOrVendor: 'Vendor Pest Control & Public Area',
    startDate: '2026-12-18',
    dueDate: '2026-12-29',
    priority: 'Tinggi',
    progressPercent: 50,
    checklist: [
      { id: 'c1', label: 'Inspeksi titik drainase & gudang chemical', done: true },
      { id: 'c2', label: 'Aplikasi gel baiting kecoa di pantry lantai 1–3', done: true },
      { id: 'c3', label: 'Gel baiting pantry lantai 4–6 & fogging linen chute', done: false },
      { id: 'c4', label: 'Upload berita acara vendor', done: false }
    ],
    picName: 'Andi Pratama (Public Area Leader)',
    picEmail: 'hk.admin@midtownhotel.co.id',
    fileUrl: '',
    status: 'Dalam Proses',
    notes: 'Lantai 1–3 selesai; lantai 4–6 dijadwalkan besok siang.',
    lastNotifSent: '-'
  }
];
