const directoryFold = typeof module === 'undefined' ? fold : require('./search.js').fold
const getPages = meta => (typeof module === 'undefined' ? companyPages : require('./search.js').companyPages)(meta)
const getDomain = value => (typeof module === 'undefined' ? companyDomain : require('./search.js').companyDomain)(value)
const sectors = {
  industry: ['Manufacturing & industry', 'factory factories industrial مصانع مصنع صناعات صناعة صناعي'],
  logistics: ['Logistics & storage', 'freight shipping transport شحن نقل تخزين مخازن مستودعات لوجستيات'],
  trade: ['Wholesale & distribution', 'توزيع جملة موردين'],
  business: ['Offices & B2B services', 'شركات مكاتب اعمال'],
  building: ['Construction & property', 'عقارات مقاولات بناء'],
  agriculture: ['Agriculture', 'زراعة مزارع'], medical: ['Healthcare', 'صحة طبي'],
  retail: ['Retail', 'محلات تجزئة'], food: ['Food & drink', 'مطاعم مشروبات'],
  travel: ['Travel & lodging', 'فنادق سياحة سفر'], services: ['Other services', 'خدمات']
}
const cityTerms = [
  'Safaga|سفاجا', 'Nuweiba|نويبع', 'Al Amreya|العامرية', 'Adabiya|الأدبية',
  '10th of Ramadan|10 Ramadan|Tenth of Ramadan|10th Ramadan|العاشر من رمضان|10 رمضان|10 من رمضان',
  '6th of October|6 October|Sixth of October|6th October|السادس من أكتوبر|6 أكتوبر|6 من أكتوبر',
  'Borg El Arab|Borg Al Arab|Burg El Arab|برج العرب', 'Sadat|السادات', 'Obour|العبور|عبور|Obur',
  'Cairo|القاهرة', 'Alexandria|الإسكندرية|اسكندرية', 'Giza|الجيزة', 'Suez|السويس', 'Badr|بدر',
  'Ismailia|الإسماعيلية', 'Damietta|دمياط', 'Port Said|بورسعيد|بور سعيد', 'Tanta|طنطا',
  'Mansoura|المنصورة', 'Zagazig|الزقازيق', 'Aswan|أسوان', 'Luxor|الأقصر', 'Assiut|Asyut|أسيوط',
  'Fayoum|Faiyum|الفيوم', 'Minya|Menia|المنيا', 'Sohag|سوهاج', 'Beni Suef|بني سويف',
  'Qena|قنا', 'Hurghada|الغردقة', 'Helwan|حلوان', 'Damanhour|دمنهور', 'Mahalla|المحلة'
].map(line => line.split('|').map(directoryFold))

function cityIndex(city) {
  const base = directoryFold(city).replace(/^th of ramadan\b/, '10th of ramadan').replace(/^(?:th of )?october\b/, '6th of october')
  const names = cityTerms.filter(group => group.some(term => (' ' + base + ' ').includes(' ' + term + ' ')))
  return [base, ...names.flat()].join(' ')
}
const evidenceLabels = { fleet:'Mentions forklifts', site:'Documented facility', activity:'Activity only', sector:'Broad sector only', limited:'Low confidence' }
const equipmentProfiles = new Map([
  ['lift', ['service','electric','port','rack','cold','yard','heavy','production','dispatch','hub']],
  ['reach', ['rack','cold']],
  ['handling', ['electric','port','rack','cold','yard','heavy','production','dispatch','hub']]
])
const forkliftProfiles = {
  hub: ['Loading and unloading equipment', 'Operations', 'Do you operate a cargo terminal or pallet warehouse in Egypt?'],
  service: ['Fleet service and parts', 'Maintenance', 'Which forklifts are still in service and when is the next maintenance review?'],
  electric: ['Electric fleet service', 'Maintenance', 'Which trucks lose the most hours waiting for service or parts?'],
  port: ['Heavy-duty fleet service', 'Fleet', 'Which forklift capacities and spare parts are hardest to keep available?'],
  rack: ['Reach trucks and pallet jacks', 'Warehouse', 'How high are the racks and how narrow is the tightest aisle?'],
  cold: ['Cold-store electric trucks', 'Warehouse', 'How many pallets move through cold storage per shift and at what temperature?'],
  yard: ['Outdoor diesel forklifts', 'Operations', 'Which loads arrive on pallets and who handles them in the yard?'],
  heavy: ['Heavy-duty forklifts', 'Plant', 'What are the heaviest loads moved by forklift at this site?'],
  production: ['Factory material handling', 'Plant', 'How do you move raw materials and finished pallets between production and dispatch?'],
  dispatch: ['Electric forklifts and pallet jacks', 'Warehouse', 'Do you handle full pallets at this location or outsource distribution?']
}
const forkliftCategories = new Map([
  ['cold', 'cold_storage'],
  ['production', 'packaging_manufacturer foam_manufacturer rubber_manufacturer'],
  ['rack', 'warehouse storage_facility'],
  ['heavy', 'metal_fabricator steel_fabricator iron_fabricator metal_supplier granite_supplier glass_manufacturer steel_mill'],
  ['yard', 'recycling_center'],
  ['production', 'chemical_plant paper_mill textile_manufacturer appliance_manufacturer plastic_manufacturer plastics_company auto_manufacturer vehicle_parts_manufacturer industrial_equipment_manufacturer mattress_manufacturing furniture_manufacturer manufacturer industrial_company'],
  ['dispatch', 'food_beverage_distributor bottled_water_company']
].flatMap(([profile, kinds]) => kinds.split(' ').map(kind => [kind, profile])))

function forkliftFit(kind, key, meta) {
  if (meta?.fact) return meta
  const profile = forkliftCategories.get(kind) || meta?.suggestion
  if (!profile || /fork ?lift|فورك ?لفت|فورك ?ليفت|كلارك|training|consultancy|تدريب|استشارات/.test(key)) return null
  if (!Object.hasOwn(forkliftProfiles, profile)) return null
  const broad = meta?.suggestion && ['hub','yard'].includes(profile)
  return { profile, tier:meta?.limited ? 'limited' : broad ? 'sector' : 'activity' }
}

function indexListings(rows, cities = new Map(), activities = new Map()) {
  return rows.map(([name, city, kind, group, meta]) => {
    if (!cities.has(city)) cities.set(city, cityIndex(city))
    const activityKey = group + ':' + kind
    if (!activities.has(activityKey)) activities.set(activityKey, directoryFold(kind + ' ' + sectors[group].join(' ')))
    const key = directoryFold(name), fit = forkliftFit(kind, key, meta)
    const domain = getDomain(meta?.domain)
    const aliasKeys = typeof meta?.aliases === 'string' ? meta.aliases.split('|').map(directoryFold).filter(Boolean) : []
    const identity = [key, ...aliasKeys, directoryFold(domain)].join(' ')
    const source = meta?.source || (meta?.companyOnly ? 'BigPicture' : 'Overture Maps')
    let activity = activities.get(activityKey)
    const validPages = getPages(meta)
    const pages = Object.keys(validPages).length ? validPages : null
    if (meta?.segment) activity += ' ' + directoryFold(meta.segment)
    if (meta?.fact) activity += ' ' + directoryFold(meta.aliases + ' ' + meta.fact)
    if (fit?.profile === 'cold' || kind === 'cold_storage') activity += ' cold storage frozen تبريد تجميد مجمدات مخازن'
    if (kind.includes('plastic')) activity += ' بلاستيك'
    if (kind.includes('textile')) activity += ' نسيج منسوجات'
    if (kind.includes('pharma')) activity += ' ادويه دواء'
    if (kind.includes('packaging')) activity += ' تعبئه تغليف'
    if (kind.includes('food')) activity += ' اغذيه غذائيه'
    if (kind.includes('metal') || kind.includes('steel')) activity += ' معادن حديد'
    return { name, city, kind, group, area:cities.get(city), activity, key, identity, aliasKeys, fit, pages, domain,
      companyOnly:!!meta?.companyOnly, scale:meta?.scale, limited:!!meta?.limited,
      source, sourceDate:meta?.sourceDate || (source === 'BigPicture' ? 'Q4 2023' : source === 'Overture Maps' ? '18 Nov 2026' : 'Unknown'),
      sourceId:meta?.sourceId || meta?.placeId || meta?.linkedin || '', note:meta?.note || '', missing:meta?.refreshMissing === true }
  })
}
function matchListings(index, query, city, group, filter = '', source = '', equipment = '') {
  const term = directoryFold(query), location = directoryFold(city)
  const words = term.split(' ').filter(Boolean), exact = [], prefix = [], rest = []
  for (const row of index) {
    if (source && !(source === 'any' ? row.pages : row.pages && Object.hasOwn(row.pages, source))) continue
    if (equipment && !equipmentProfiles.get(equipment)?.includes(row.fit?.profile)) continue
    if (filter === 'prospects' && (!row.fit || row.limited)) continue
    if (filter && filter !== 'prospects' && row.fit?.tier !== filter) continue
    if ((group && row.group !== group) || (location && !row.area.includes(location))) continue
    if (term && (row.key === term || row.aliasKeys.includes(term) || directoryFold(row.domain) === term)) exact.push(row)
    else if (term && row.key.startsWith(term)) prefix.push(row)
    else if (words.every(w => row.identity.includes(w) || row.activity.includes(w))) rest.push(row)
  }
  if (filter === 'prospects') {
    const priority = { fleet:0, site:1, activity:2, sector:3 }
    for (const bucket of [exact, prefix, rest]) bucket.sort((a, b) => priority[a.fit.tier] - priority[b.fit.tier] || Number(!!b.pages) - Number(!!a.pages))
  }
  return exact.concat(prefix, rest)
}

function listingPage(total, number) {
  const size = 20, pages = Math.ceil(total / size)
  if (!Number.isInteger(number) || number < 1 || number > Math.max(1, pages)) return null
  const start = (number - 1) * size
  return { start, end:Math.min(start + size, total), pages }
}

// A reversible display group, not a claim that namesakes share a legal identity.
// Call only AFTER filtering so evidence from one location cannot qualify another.
function groupListings(rows, totals = new Map()) {
  const groups = new Map()
  for (const row of rows) {
    if (!groups.has(row.key)) groups.set(row.key, { name:row.name, records:[], total:0 })
    groups.get(row.key).records.push(row)
  }
  for (const [key, group] of groups) {
    group.total = totals.get(key) ?? group.records.length
    // Remove identical display records only; keep differing sources and evidence.
    if (group.records.length > 1) {
      const seen = new Set()
      group.records = group.records.filter(row => {
        const signature = JSON.stringify(row, (_key, value) =>
          value && typeof value === 'object' && !Array.isArray(value)
            ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value)
        if (seen.has(signature)) return false
        seen.add(signature)
        return true
      })
    }
  }
  return [...groups.values()]
}

function mountDirectory() {
  const input = get('egyptQuery'), city = get('egyptCity'), group = get('egyptGroup')
  const rows = get('egyptRows'), count = get('egyptCount'), previous = get('egyptPrev'), next = get('egyptNext')
  const format = n => n.toLocaleString('en-US')
  const filter = get('forkliftFit'), jump = get('egyptPage')
  const sourceFilter = get('pageSource'), equipment = get('equipment')
  const first = get('egyptFirst'), last = get('egyptLast')
  let index, matches, current = 1, loading = false
  const totals = new Map()
  let active, origin = 'egypt', returnFocus
  const tabs = { egypt:get('browseEgypt'), forklifts:get('browseForklifts'), reviewed:get('home') }
  const directoryPage = () => filter.value ? 'forklifts' : 'egypt'
  function display(route) {
    const research = route === 'research', reviewed = route === 'reviewed'
    if (research && active !== route) {
      origin = active || directoryPage()
      returnFocus = document.activeElement
    }
    if (active !== route) resetPeopleSearches()
    if (active === 'research' && !research) {
      get('newCompany').value = ''
      get('newCompany').oninput()
      get('newOffer').value = 'mixed'
    }
    active = route
    get('egypt').hidden = reviewed || research
    get('sample').hidden = !reviewed
    get('research').hidden = !research
    for (const [key, button] of Object.entries(tabs)) {
      if (key === route) button.setAttribute('aria-current', 'page')
      else button.removeAttribute('aria-current')
    }
    get('researchToggle').setAttribute('aria-expanded', String(research))
    get('researchLabel').textContent = research ? 'Back to companies' : 'Research a company'
    get('pageTitle').textContent = research ? 'Company research' : reviewed ? 'Reviewed companies' :
      filter.value ? 'Forklift prospects' : 'All companies in Egypt'
    get('intro').textContent = research ? 'Check company details and choose a role to investigate.' :
      reviewed ? finderIntro : finderData.demo ? 'Fictional listings for testing search and filters.' :
      'Search saved listings by name, activity or city. Repeated names are grouped; open a result to choose a location. Company relationships need confirmation. Coverage is partial.'
  }
  function navigate(route, push = true) {
    const returning = active === 'research' && route === origin
    if (push && route !== active) history.pushState(null, '', '#' + route)
    if (route === 'research') {
      display(route)
      return
    }
    const changeFilter = route !== 'reviewed' && route !== directoryPage()
    if (changeFilter) filter.value = route === 'forklifts' ? 'prospects' : ''
    display(route)
    if (changeFilter) search()
    if (route !== 'reviewed') load()
    if (returning && returnFocus?.isConnected && returnFocus !== document.body) returnFocus.focus()
    else (route === 'reviewed' ? query : input).focus({preventScroll:true})
    if (!returning) window.scrollTo(0, 0)
  }
  function pageLinks(item) {
    const links = el('div', '', 'companyPages')
    if (finderData.demo) return links
    if (item.pages?.linkedin) {
      links.append(link('LinkedIn company page', item.pages.linkedin),
        el('small', 'BigPicture · ' + item.sourceDate + ' · Current page unverified'))
    }
    if (item.pages?.yellow) links.append(link('Yellow Pages listing', item.pages.yellow))
    if (item.pages?.wikidata) links.append(link('Wikidata company record', item.pages.wikidata))
    if (item.pages?.official) links.append(link('Company website reference', item.pages.official), el('small', 'Source-reported website · Confirm the current company'))
    links.append(link('Search Yellow Pages', 'https://yellowpages.com.eg/en/search/' + encodeURIComponent(item.name)),
      el('small', 'Manual search · Match unknown'))
    return links
  }
  function choose(name, hint = '', fit, item) {
    openResearch(name)
    const info = get('directoryHint')
    info.textContent = hint
    if (fit) {
      const [product, role, question] = forkliftProfiles[fit.profile]
      if (fit.fact) info.append(' ', fit.fact, ' ', finderData.demo ? 'Fictional example' : link('Source', fit.url))
      info.append(el('br'), product + ' · Ask ' + role + ' — ' + question)
    }
    if (item) info.append(pageLinks(item))
    if (item?.missing) info.append(el('p', 'Missing from the latest source check; retained pending review. Current status is unknown.'))
    if (item?.note) info.append(el('p', item.note))
  }
  function page(number) {
    const range = listingPage(matches.length, number)
    if (!range) return
    const { start, end, pages } = range
    current = number
    jump.max = String(pages)
    jump.value = String(number)
    get('egyptPages').textContent = format(pages)
    get('pager').hidden = pages < 2
    previous.disabled = first.disabled = !start
    next.disabled = last.disabled = end >= matches.length
    count.textContent = matches.length ? format(start + 1) + '–' + format(end) + ' of ' + format(matches.length) + ' results' : 'No directory matches. Try another spelling or clear a filter.'
    rows.replaceChildren()
    function appendListing(item, target) {
      const btn = el('button'), name = el('b', item.name), area = el('span', item.city || 'City unknown')
      const activity = item.kind.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())
      name.dir = area.dir = 'auto'
      btn.append(name, el('span', activity), area, el('strong', 'Find roles →'))
      const { fit } = item
      if (fit) {
        const reason = fit.fact || forkliftProfiles[fit.profile][0] + ' · Check site operations.'
        btn.append(el('small', evidenceLabels[fit.tier] + ' · ' + reason, fit.tier))
      } else if (item.limited) btn.append(el('small', 'Low confidence · Check this listing.', 'limited'))
      const provider = finderData.demo ? 'Fictional listing' : item.source + ' · ' + item.sourceDate + (item.source === 'BigPicture' ? ' · Headquarters reference' : '')
      if (item.missing) btn.append(el('small', 'Missing from latest source · Review pending'))
      if (!finderData.demo) btn.append(el('small', provider + (['Wikidata','Reviewed company'].includes(item.source) ? ' · Observed; verification unknown' : ' · Snapshot; current status unverified') + (item.sourceId ? ' · ' + item.sourceId : '')))
      const source = fit?.fact ? evidenceLabels[fit.tier] : provider + (fit ? ' · ' + evidenceLabels[fit.tier] : item.limited ? ' · Low confidence' : '')
      btn.onclick = () => choose(item.name, [item.city, activity, source].filter(Boolean).join(' · ') + ' · Confirm the company and operating site before outreach.', fit, item)
      target.append(btn)
      if (!finderData.demo) target.append(pageLinks(item))
    }
    for (const result of matches.slice(start, end)) {
      if (result.records.length === 1) {
        appendListing(result.records[0], rows)
        if (result.total > 1) rows.append(el('small', '1 matching listing of ' + format(result.total) + ' saved records with this name.', 'groupNote'))
        continue
      }
      const details = el('details', '', 'listingGroup'), summary = el('summary')
      const name = el('b', result.name)
      name.dir = 'auto'
      const cities = [...new Set(result.records.map(item => item.city || 'City unknown'))]
      const area = el('span', cities.length <= 2 ? cities.join(' · ') : format(cities.length) + ' localities')
      area.dir = 'auto'
      summary.append(name, el('span', format(result.records.length) + ' matching listings'), area, el('strong', 'View locations ↓'))
      details.append(summary, el('small', 'Same-name records · Company relationship unverified. ' + format(result.records.length) + ' matching listings of ' + format(result.total) + ' saved records. Select a location to research.', 'groupNote'))
      const locations = el('div', '', 'groupLocations')
      for (const item of result.records) appendListing(item, locations)
      details.append(locations)
      rows.append(details)
    }
  }
  function search() {
    const known = get('egyptKnown'), term = directoryFold(input.value)
    known.replaceChildren()
    get('forkliftNote').hidden = !(filter.value || sourceFilter.value || equipment.value)
    if (term && !group.value && !city.value.trim() && !filter.value && !sourceFilter.value && !equipment.value) {
      for (const entry of [...accounts, ...finderData.reviewedPages]) {
        const tags = [entry.name, entry.domain, ...[entry.aliases].flat()].join(' ')
        if (!directoryFold(tags).includes(term)) continue
        const button = el('button', (finderData.demo ? 'Example · ' : 'Reviewed · ') + entry.name)
        button.onclick = () => {
          if (!accounts.includes(entry)) return choose(entry.name)
          get('clear').click()
          query.value = entry.domain
          render()
          navigate('reviewed')
        }
        known.append(button)
      }
    }
    for (const button of get('egyptPresets').children) {
      button.setAttribute('aria-pressed', String(button.value === (button.dataset.sector ? group : city).value))
    }
    if (!index) return
    matches = groupListings(matchListings(index, input.value, city.value, group.value, filter.value, sourceFilter.value, equipment.value), totals)
    page(1)
  }
  function load() {
    if (index || loading) return
    loading = true
    count.textContent = 'Loading local listings…'
    const script = el('script')
    script.src = 'egypt-data.js'
    script.onerror = () => {
      loading = false
      count.textContent = 'Directory unavailable. Select All companies to retry or research a company by name.'
    }
    script.onload = async () => {
      const data = window.egyptListings
      if (!data?.length) return script.onerror()
      const entries = [], cities = new Map(), activities = new Map()
      // Yield between batches to keep the filters responsive on smaller devices.
      for (let i = 0; i < data.length; i += 6000) {
        entries.push(...indexListings(data.slice(i, i + 6000), cities, activities))
        await new Promise(resolve => setTimeout(resolve, 0))
      }
      delete window.egyptListings
      index = entries
      for (const row of index) totals.set(row.key, (totals.get(row.key) || 0) + 1)
      get('totalListings').textContent = format(totals.size)
      get('totalProspects').textContent = format(groupListings(index.filter(row => row.fit && !row.limited)).length)
      loading = false
      search()
    }
    document.head.append(script)
  }
  for (const [key, [label]] of Object.entries(sectors)) group.add(new Option(label, key))
  for (const [label, sector] of [['Manufacturing','industry'], ['Logistics','logistics'], ['10th of Ramadan'], ['6th of October'], ['Borg El Arab'], ['Obour'], ['Sadat']]) {
    const button = el('button', label), field = sector ? group : city
    button.value = sector || label
    if (sector) button.dataset.sector = sector
    button.onclick = () => { field.value = field.value === button.value ? '' : button.value; search() }
    get('egyptPresets').append(button)
  }
  input.oninput = city.oninput = group.onchange = sourceFilter.onchange = equipment.onchange = search
  filter.onchange = () => {
    if (active !== directoryPage()) {
      history.replaceState(null, '', '#' + directoryPage())
      display(directoryPage())
    }
    search()
  }
  first.onclick = () => page(1)
  previous.onclick = () => page(current - 1)
  next.onclick = () => page(current + 1)
  last.onclick = () => page(Number(jump.max))
  get('egyptGo').onclick = () => { if (jump.reportValidity()) page(jump.valueAsNumber) }
  jump.onkeydown = event => { if (event.key === 'Enter' && !event.isComposing) get('egyptGo').click() }
  get('egyptReset').onclick = () => { input.value = city.value = group.value = filter.value = sourceFilter.value = equipment.value = ''; filter.onchange(); input.focus() }
  get('egyptManual').onclick = () => choose(input.value.trim())
  get('totalReviewed').textContent = format(accounts.length)
  for (const [key, button] of Object.entries(tabs)) button.onclick = () => {
    if (key !== 'reviewed') {
      input.value = city.value = group.value = sourceFilter.value = equipment.value = ''
      filter.value = key === 'forklifts' ? 'prospects' : ''
      search()
    }
    navigate(key)
  }
  get('researchToggle').onclick = () => active === 'research' ? navigate(origin) : openResearch()
  get('research').addEventListener('open-research', () => navigate('research'))
  get('expandQuery').onclick = () => {
    city.value = group.value = filter.value = sourceFilter.value = equipment.value = ''
    input.value = query.value.trim()
    navigate('egypt')
    search()
  }
  function openFromHash() {
    const hash = location.hash.slice(1)
    const route = Object.hasOwn(tabs, hash) || hash === 'research' ? hash : 'egypt'
    if (route === active) return
    navigate(route, false)
    if (route === 'research') openResearch()
  }
  openFromHash()
  window.addEventListener('popstate', openFromHash)
  window.addEventListener('hashchange', openFromHash)
}
if (typeof document !== 'undefined') mountDirectory()
if (typeof module !== 'undefined') module.exports = { indexListings, matchListings, listingPage, groupListings }
