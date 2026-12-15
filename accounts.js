// Local L004 public observations. Roles are seller hypotheses, never reviewer labels or employment data.
const observed = '14 Dec 2026'
const roles = {
  warehouse: ['Warehouse Manager', 'مدير المخازن', 'warehousing distribution center مدير المستودعات مدير المخزن مدير مخازن', 'Can test aisle access, lift heights and pallet flow during a shift.'],
  plant: ['Plant Manager', 'مدير المصنع', 'factory manager مدير مصانع مدير مصنع', 'Can choose a pilot line and agree on a throughput target.'],
  maintenance: ['Maintenance Manager', 'مدير الصيانة', 'صيانة المعدات مدير صيانة', 'Can compare downtime, service response and spare parts availability.'],
  procurement: ['Procurement Manager', 'مدير المشتريات', 'purchasing sourcing مدير مشتريات التوريدات', 'Can explain supplier registration, tender timing and purchase terms.'],
  supply: ['Supply Chain Manager', 'مدير سلسلة الإمداد', 'مدير سلاسل الإمداد سلسلة التوريد سلاسل التوريد', 'Can compare dispatch delays across sites and quantify the value of faster handling.'],
  fleet: ['Fleet Manager', 'مدير الأسطول', 'مدير الحركة مدير المعدات مدير أسطول', 'Can confirm who operates the lift trucks and compare utilization by shift.']
}
const accounts = [
  { name: 'Juhayna Food Industries', domain: 'juhayna.com', sector: 'Food & beverage', area: '6th of October',
    aliases: 'جهينة جهينه ألبان عصائر أغذية مشروبات السادس من أكتوبر 6 أكتوبر', equipment: 'Electric',
    focus: 'Chilled dispatch', question: 'Which loading window would be the best test for an electric pallet jack in cold storage?',
    roles: ['warehouse','supply','plant','maintenance','procurement'], emails: ['contactus@juhayna.com'], purpose: 'General enquiries',
    source: 'https://www.juhayna.com/app/uploads/2026/01/1767615090_885_54824106_juhsr2024.pdf#page=92' },
  { name: 'Edita Food Industries', domain: 'edita.com.eg', sector: 'Packaged food', area: '10th of Ramadan · 6th of October',
    aliases: 'إيديتا اديتا إديتا أغذية العاشر من رمضان 10 رمضان السادس من أكتوبر 6 أكتوبر FMCG', equipment: 'Electric',
    focus: 'Production line supply', question: 'Which shift loses the most time moving packaging to the line or finished cartons into storage?',
    roles: ['plant','warehouse','supply','procurement','maintenance'], emails: ['Info@edita.com.eg'], purpose: 'General enquiries', source: 'https://edita.com.eg/contact/' },
  { name: 'EVA Pharma', domain: 'evapharma.com', sector: 'Pharmaceuticals', area: '6th of October',
    aliases: 'إيفا فارما أدوية السادس من أكتوبر 6 أكتوبر', equipment: 'Electric',
    focus: 'Indoor racking', question: 'What clearances and maintenance records would you require for an electric reach truck trial?',
    roles: ['warehouse','supply','plant','maintenance','procurement'], emails: ['info@evapharma.com'], purpose: 'General enquiries', source: 'https://evapharma.com/contactus' },
  { name: 'B.TECH', domain: 'btech.com', sector: 'Retail distribution', area: 'Egypt · Site unknown',
    aliases: 'بي تك بيتك أجهزة منزلية توزيع تجزئة', equipment: 'Electric',
    focus: 'Appliance distribution', question: 'Who manages pallet movements for large appliances at peak dispatch times?',
    roles: ['supply','warehouse','procurement'], emails: ['Seller.support@btech.com'], purpose: 'Marketplace seller support', limited: true,
    source: 'https://blog.btech.com/en/seller-hub/seller-faq/' },
  { name: 'Ezz Steel', domain: 'ezzsteel.com', sector: 'Steel manufacturing', area: '10th of Ramadan',
    aliases: 'حديد عز العز حديد صلب العاشر من رمضان 10 رمضان', equipment: 'Diesel',
    focus: 'Heavy yard loads', question: 'Which yard loads are suitable for a diesel forklift, and how much time is lost when a truck is down?',
    roles: ['plant','fleet','maintenance','procurement'], emails: ['info@ezzsteel.com'], purpose: 'Head office', source: 'https://www.ezzsteel.com/contact' },
  { name: 'Elsewedy Electric', domain: 'elsewedyelectric.com', sector: 'Wires & cables', area: '10th of Ramadan',
    aliases: 'السويدي اليكتريك السويدى كابلات العاشر من رمضان 10 رمضان Egytech elsewedy.com manufacturing', equipment: 'Electric + diesel',
    focus: 'Cable drums and indoor pallets', question: 'How do the load weights and handling routes differ between the drum yard and the indoor stores?',
    roles: ['plant','fleet','warehouse','procurement'], emails: ['info-egytech@elsewedy.com','info-scegypt@elsewedy.com','info@elsewedy.com'], purpose: 'Egytech, Elsewedy Cables Egypt & HQ',
    source: 'https://www.elsewedyelectric.com/facility?id=2' },
  { name: 'Fresh Electric', domain: 'fresh.com.eg', sector: 'Appliance manufacturing', area: '10th of Ramadan',
    aliases: 'فريش أجهزة منزلية العاشر من رمضان 10 رمضان', equipment: 'Electric + diesel',
    focus: 'Service and spares', question: 'Which equipment failures cause the longest interruptions between the production lines and outdoor staging?',
    roles: ['maintenance','plant','warehouse','procurement'], emails: ['B2B@fresh.com.eg'], purpose: 'Commercial appliance sales', limited: true,
    source: 'https://business.fresh.com.eg/', locationSource: 'https://fresh.com.eg/en/about' },
  { name: 'Lecico Egypt', domain: 'lecico.com', sector: 'Ceramics', area: 'Borg El Arab',
    aliases: 'ليسيكو ليسيكو مصر سيراميك برج العرب الإسكندرية Alexandria manufacturing', equipment: 'Diesel',
    focus: 'Ceramic pallet handling', question: 'Where does breakage occur when ceramic pallets move from storage to the loading yard?',
    roles: ['plant','supply','warehouse','procurement','maintenance'], emails: ['lecicomarketing@lecico.com'], purpose: 'Marketing in Alexandria', limited: true,
    source: 'https://lecico.com/en/contact' },
  { name: 'Egytrans', domain: 'egytrans.com', sector: 'Logistics & transport', area: 'Cairo · Alexandria',
    aliases: 'إيجيترانس ايجي ترانس نقل لوجستيات القاهرة الإسكندرية NOSCO', equipment: 'Electric + diesel',
    focus: 'Project cargo', question: 'Who assigns yard equipment during project peaks, and when would a rental reduce delays?',
    roles: ['fleet','maintenance','warehouse','procurement'], emails: ['info@egytrans.com'], purpose: 'General enquiries', source: 'https://www.egytrans.com/en' },
  { name: 'Agility Egypt', domain: 'agilitylogisticsparks.com', sector: 'Logistics real estate', area: 'East Cairo',
    aliases: 'أجيليتي أجيليتى ينمو شرق القاهرة YANMU', equipment: 'Electric + diesel',
    focus: 'Confirm equipment ownership', question: 'Agility offers space for lease. Does the park or each tenant supply the forklifts at YANMU East?',
    roles: ['warehouse','fleet'], emails: [], purpose: 'Warehouse leasing form. Agility Logistics Parks does not provide 3PL services.', limited: true,
    source: 'https://agilitylogisticsparks.com/contact-us/', locationSource: 'https://agilitylogisticsparks.com/yanmu-logistics-parks/' }
]

// Public titles point to the publisher. The role key is a suggested route for the seller.
const leadership = {
  'juhayna.com': 'https://www.juhayna.com/about-us/executive-leadership-directors/',
  'edita.com.eg': 'https://edita.com.eg/leadership/',
  'evapharma.com': 'https://evapharma.com/our-company',
  'lecico.com': 'https://lecico.com/en/investor-relations/executive-management'
}
const annualReport = 'https://www.ir.egytrans.com/User/assets/img/Investors/Reportes%20Content/Annual%20Reports/Allanualimgsandpdf/WEB-Annual-2025.pdf?dummy=832#page=43'
const research = {
  'juhayna.com': [
    ['warehouse', 'Director-Logistics & Customer Service', 'Ask which cold store has the longest truck turnaround and who supervises its loading bays.'],
    ['supply', 'Director-Supply Chain', 'Ask for the dispatch cost per pallet to estimate savings from electric pallet jacks.'],
    ['plant', 'Director-Manufacturing Operations -Dairy', 'Ask which dairy line could trial an electric forklift without disrupting production.']
  ],
  'edita.com.eg': [
    ['plant', 'Group Chief Industrial Operations Officer', 'Ask which Egyptian plant could measure lost production time while waiting for packaging.'],
    ['supply', 'Group Chief Supply Chain Officer', 'Compare pallet demand at October and Ramadan sites before proposing a fleet size.']
  ],
  'evapharma.com': [
    ['supply', 'Chief Supply Chain Officer', 'Ask who sets aisle and lift-height requirements for reach trucks in Egypt.'],
    ['plant', 'Senior Sites Director', 'Ask which site engineer can review service access and maintenance records.'],
    ['warehouse', 'Egypt Cluster Head', 'Request an introduction to the local warehouse team. Equipment responsibility is unknown.', 'referral']
  ],
  'btech.com': [
    [null, 'Deputy CEO · Consumer finance announcement', 'A 2024 announcement covers consumer finance. Recheck the role and find the current distribution lead.', 'historical', 'https://www.almezan.news/238395']
  ],
  'ezzsteel.com': [
    ['plant', 'Plant director · Sadat City', 'A 2023 summit article identifies a director in Sadat City. Check the 10th of Ramadan plant separately.', 'historical', 'https://gate.ahram.org.eg/News/4598215.aspx']
  ],
  'lecico.com': [
    ['plant', 'Group Manufacturing Director', 'Ask for the Borg El Arab production lead to review pallet breakage on the route to the yard.'],
    ['supply', 'Supply Chain Director', 'Ask how often heavy pallets are handled twice before dispatch and what that costs.']
  ],
  'egytrans.com': [
    ['warehouse', 'General Manager, Egytrans Logistics Solutions', 'The 2025 report lists this role. The executive bio says Director of Operations. Confirm the current remit and who handles warehouse equipment.', 'listed', annualReport, 'https://www.ir.egytrans.com/ExecutiveTeam/TeamMember?parKey=f7611ce9-d6a3-482a-a846-3c360bb9c2e9'],
    ['fleet', 'Managing Director, NOSCO', 'The 2025 report lists a January 2026 appointment at NOSCO. Ask who coordinates heavy equipment rentals for project peaks.', 'referral', annualReport]
  ]
}
// Open-ended WUZZUF experience entries. Keep profile identifiers out of the snapshot.
const profiles = {
  'juhayna.com': [
    ['procurement', 'Team Leader - Procurement', 'Juhayna Food Industries', 'Jan 2026', 'The buying category is unclear. Ask who registers suppliers for cold-store equipment and parts.']
  ],
  'edita.com.eg': [
    ['maintenance', 'Maintenance team leader', 'Edita Food Industries', 'Jun 2019', 'The role is in Giza. Check which October facility it covers and who services electric pallet trucks.']
  ],
  'evapharma.com': [
    ['procurement', 'Procurement Manager', 'Eva Pharma', 'Nov 2024', 'The experience section covers indirect spending at four Egyptian sites. The headline says Section Head. Confirm the title and whether reach trucks fall under engineering purchases.']
  ],
  'btech.com': [
    // Seller preferences break ties. Neither profile establishes forklift buying responsibility.
    ['procurement', 'Procurement Supervisor – Indirect Procurement', 'B.Tech for Trade and Distribution', 'Apr 2020', 'The profile mentions fleet parts and service contracts. Ask whether this includes warehouse trucks or only road vehicles.', { preferredOffers: ['parts', 'service'] }],
    ['procurement', 'Procurement Section Head', 'B.Tech', 'Feb 2025', 'The profile covers indirect sourcing and supplier selection. Ask when the warehouse team reviews bids for handling equipment.', { preferredOffers: ['mixed', 'electric', 'diesel', 'pallet'] }]
  ],
  'ezzsteel.com': [
    ['maintenance', 'Mechanical Maintenance Manager', 'Ezz Steel', 'Oct 2019', 'The profile lists Alexandria. Ask for an introduction to the person handling yard equipment in 10th of Ramadan.', { checkSite: 'The profile points to a different site. Start by checking the local contact.' }]
  ],
  'elsewedyelectric.com': [
    ['fleet', 'Senior Fleet Maintenance Engineer', 'Elsewedy Electric', 'Aug 2022', 'The profile covers 3–45 tonne forklifts, parts requests and technical approval of quotes. Confirm whether the Cairo team covers the cable plant in 10th of Ramadan.']
  ],
  'fresh.com.eg': [
    ['maintenance', 'Senior Maintenance Engineer', 'Fresh Electric For Home Appliances', 'Jun 2023', 'The profile describes buying production equipment and a crane. Ask who reviews lift truck downtime at the target factory.']
  ],
  'lecico.com': [
    ['maintenance', 'Electromechanical Engineer', 'Lecico Egypt', 'Apr 2025', 'The work covers conveyors and production lines. Ask for the mobile equipment supervisor at Borg El Arab.']
  ],
  'egytrans.com': [
    ['fleet', 'Logistics Project Manager', 'Nosco (Egytrans / Nosco)', 'Jul 2025', 'NOSCO allocates heavy transport and staging yards. Check who rents forklifts for peak project loads at this subsidiary.', { checkSite: 'The profile mentions a subsidiary. Check whether it buys separately from the parent.' }],
    ['maintenance', 'Supervisor mechanical maintenance & operation engineer', 'Egytrans', 'Sep 2021', 'The role is in Alexandria. Confirm who manages forklift servicing and parts availability at the yard.']
  ]
}
const gaps = {
  'elsewedyelectric.com': 'Confirm that the person works at the Egyptian cable plant handling drums. Other divisions may have separate buyers.',
  'fresh.com.eg': 'Check for factory equipment maintenance in 10th of Ramadan. Consumer appliance repairs are a separate function.',
  'agilitylogisticsparks.com': 'Identify the tenant operating the warehouse before looking for a forklift buyer.'
}
for (const account of accounts) {
  account.gap = gaps[account.domain]
  account.peopleSources = (research[account.domain] || []).map(([role, title, note, kind = 'listed', url, alternate]) => ({
    role, title, note, kind, alternate, url: url || leadership[account.domain] + '#:~:text=' + encodeURIComponent(title)
  }))
  for (const [role, title, employer, start, note, hints] of profiles[account.domain] || []) {
    account.peopleSources.push({ role, title, employer, start, note, kind: 'profile', ...hints })
  }
}
const reviewedPages = [
  { name: 'Domty', aliases: ['دومتي', 'Arabian Food Industries Company'], url: 'https://domty.org/about-us/',
    facts: 'Giza. Factory, central warehouse and distribution fleet. info@domty.org',
    note: 'Giza is the contact address. Confirm the warehouse location and ask who manages pallet movement there.' },
  { name: 'EIPICO', aliases: ['إيبيكو', 'ايبكو'], url: 'https://www.eipico.com.eg/',
    facts: 'Tenth of Ramadan City. Manufacturing lines. eipico@eipico.com.eg',
    note: 'Ask which site manages material handling equipment and how suppliers register.' },
  { name: 'Borg Pharma', aliases: ['Borg Pharmaceutical Industries', 'برج للأدوية', 'برج فارما'],
    url: 'https://www.borg-pharma.com/contact-us/', facts: 'Manufacturing site in Borg El Arab, Alexandria.',
    note: 'The contact page has an inquiry form. Check the department choices for a supplier route.' }
]
const situations = {
  'juhayna.com': 'cold-store dispatch',
  'edita.com.eg': 'moving packaging to production lines',
  'evapharma.com': 'pharmaceutical warehouse operations',
  'btech.com': 'large appliance distribution',
  'ezzsteel.com': 'steel yard operations in 10th of Ramadan',
  'elsewedyelectric.com': 'handling cable drums and pallets in 10th of Ramadan',
  'fresh.com.eg': 'moving appliances from production to dispatch',
  'lecico.com': 'ceramic pallet handling at Borg El Arab',
  'egytrans.com': 'project cargo staging in Egypt',
  'agilitylogisticsparks.com': 'warehouse operations at YANMU East'
}
// Only use reviewed directory paths. Never guess a slug from a company name.
const signalPages = new Map([
  ['juhayna.com', 'juhayna-food-industries'], ['edita.com.eg', 'edita-food-industries'],
  ['evapharma.com', 'eva-pharma'], ['btech.com', 'b-tech'], ['ezzsteel.com', 'ezzsteel'],
  ['elsewedyelectric.com', 'elsewedy-electric'], ['fresh.com.eg', 'fresh-electric-for-home-appliances'],
  ['lecico.com', 'lecico-egypt'], ['egytrans.com', 'egytrans'],
  ['agilitylogisticsparks.com', 'agility-egypt']
])
const finderData = {
  reviewedPages, situations, signalPages,
  reviewedInbox: 'eipico@eipico.com.eg',
  rocketCompany: { domain:'edita.com.eg', id:'624226:Edita Food Industries',
    aliases:['edita food industries', 'edita', 'ايديتا', 'اديتا'] }
}
if (typeof module !== 'undefined') module.exports = { accounts, roles, finderData }
