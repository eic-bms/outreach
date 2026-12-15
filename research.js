// Reviewed facts in the free finder stay separate from the frozen trial.
const normalizeResearch = typeof module === 'undefined' ? fold : require('./search.js').fold
const researchData = typeof module === 'undefined' ? finderData : require('./accounts.js').finderData
const reviewedExamples = researchData.reviewedPages
const areas = {
  '10th of Ramadan': ['Tenth of Ramadan', '10 Ramadan', 'العاشر من رمضان', '10 من رمضان'],
  '6th of October': ['Sixth of October', '6 October', 'السادس من أكتوبر', '6 أكتوبر', '٦ من أكتوبر'],
  'Borg El Arab': ['Borg Al Arab', 'برج العرب'], Sadat: ['السادات'], Obour: ['العبور'],
  Cairo: ['القاهرة'], Alexandria: ['الإسكندرية'], Giza: ['الجيزة'], Suez: ['السويس']
}
const functionsMentioned = {
  Warehouse: ['warehouses', 'warehousing', 'المخازن', 'مخازن', 'المستودعات', 'مستودعات', 'المخزن', 'المستودع', 'مستودع', 'مخزن'],
  Manufacturing: ['factory', 'factories', 'production lines', 'المصنع', 'مصنع', 'مصانع', 'التصنيع', 'الإنتاج'],
  Fleet: ['fleets', 'الأسطول', 'أسطول'], 'Supply chain': ['سلاسل الإمداد', 'سلسلة التوريد', 'سلاسل التوريد', 'سلسلة الإمداد'],
  Maintenance: ['الصيانة', 'صيانة'], Procurement: ['purchasing', 'المشتريات', 'مشتريات', 'التوريدات']
}
const inboxPurposes = {
  info: 'General inquiries', contact: 'General inquiries', enquiries: 'General inquiries',
  procurement: 'Procurement', purchasing: 'Purchasing', suppliers: 'Supplier inquiries',
  sales: 'Sales inquiries only', export: 'Export inquiries only', support: 'Support only'
}
function reviewedCompany(name, pages = reviewedExamples) {
  const key = name.trim().toLowerCase().replace(/^www\./, '')
  if (key.includes('.')) return pages.find(page => key === sourcePage(page.url)?.domain)
  return pages.find(page => [page.name, ...page.aliases]
    .some(alias => normalizeResearch(key) === normalizeResearch(alias)))
}
function sourcePage(raw) {
  if (!/^https:\/\/[a-z0-9.-]+(?:[/?#]|$)/i.test(raw) || /[\s\\]/.test(raw)) return null
  let url
  try { url = new URL(raw) } catch { return null }
  const domain = url.hostname.replace(/^www\./, '')
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) ||
    /(^|\.)(linkedin\.com|facebook\.com|google\.com|gmail\.com|yahoo\.com|outlook\.com|hotmail\.com|localhost|local|internal)$/.test(domain)) return null
  return { domain, source: url.origin + url.pathname }
}
function analyzePage(raw, text) {
  const page = sourcePage(raw)
  if (!page || !text.trim() || text.length > 30000) return null
  const inboxes = new Map()
  const plain = text.split(/\s+/).filter(word => !/(?:https?:\/\/|www\.)/i.test(word)).join(' ')
  for (const token of plain.split(/[\s,،;؛()<>\[\]]+/)) {
    const email = token.toLowerCase().replace(/[.]$/, '')
    const [local, domain] = email.split('@')
    if (domain !== page.domain || email !== local + '@' + domain) continue
    if (Object.hasOwn(inboxPurposes, local)) inboxes.set(email, inboxPurposes[local])
    // This brand mailbox was reviewed individually. Never guess it for other domains.
    if (email === researchData.reviewedInbox) inboxes.set(email, 'General inquiries')
  }
  // Detach common Arabic prefixes in phrases such as والصيانة and بالعاشر من رمضان.
  const words = ' ' + normalizeResearch(plain.split(' ').filter(word => !word.includes('@')).join(' '))
    .replace(/(^| )(?:وب|و|ب)(?=ال)/g, '$1') + ' '
  const mentions = dict => Object.keys(dict).filter(key => [key, ...dict[key]]
    .some(term => words.includes(' ' + normalizeResearch(term) + ' ')))
  return { ...page, areas: mentions(areas), topics: mentions(functionsMentioned), inboxes: [...inboxes] }
}

function openResearch(name = '') {
  get('research').dispatchEvent(new Event('open-research'))
  window.scrollTo(0, 0)
  get('newCompany').value = name
  get('newCompany').oninput()
  get('newCompany').focus()
}
function mountResearch() {
  const company = get('newCompany'), offer = get('newOffer')
  const url = get('pageUrl'), text = get('pageText'), confirmed = get('confirmed')
  const findings = get('findings'), error = get('researchError'), discovery = get('discovery')
  const name = () => company.value.trim().replace(/\s+/g, ' ')
  const validName = () => /\p{L}/u.test(name()) && !/[@<>/\\?#=:\p{Cf}]/u.test(name())
  const need = get('newNeed'), targets = get('targets'), start = get('startRole')
  let confirmedDomain = '', topics = []
  function setEvidence(reports) {
    const domain = reports[0]?.domain || ''
    const changed = domain !== confirmedDomain
    confirmedDomain = domain
    topics = [...new Set(reports.flatMap(report => report.topics))]
    suggest(changed)
  }
  targets.addEventListener('site-read', event => setEvidence(event.detail))
  function showPage(report, example) {
    setEvidence([report])
    const date = example ? '14 Dec 2026' : new Date().toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric'})
    findings.replaceChildren(el('h3', example ? example.name : name()),
      el('small', example && researchData.demo ? 'Fictional example' : (example ? 'Reviewed company page' : 'Your page text') + ' · Observed ' + date),
      example && !researchData.demo ? link(report.source, report.source) : el('p', report.source),
      el('strong', 'Locations mentioned'), el('p', report.areas.join(' · ') || 'No recognized locations'),
      el('strong', 'Topics mentioned'), el('p', report.topics.join(' · ') || 'No recognized topics'),
      el('strong', 'Public company inboxes'))
    for (const [email, purpose] of report.inboxes) findings.append(el('p', email + ' · ' + purpose))
    if (!report.inboxes.length) findings.append(el('p', 'No eligible inbox in this text. Check for a contact form.'))
    findings.append(el('small', 'Only recognized inbox names on this domain are shown. Delivery, consent and purchasing authority are unverified.'))
    if (example) findings.append(el('div', example.note, 'strategy'))
  }
  function clearEvidence() {
    setEvidence([])
    get('online')?.dispatchEvent(new Event('invalidate'))
    error.textContent = ''
    confirmed.checked = false
    findings.replaceChildren(el('h3', validName() ? 'No page analyzed' : 'Start with a company'),
      el('p', validName() ? 'Paste a public page to check its locations, business activities and shared inboxes.' : 'Choose a reviewed example or enter a company name to see suggested roles and research links.'))
  }
  function suggest(rebuild = false) {
    if (rebuild || !validName()) targets.replaceChildren()
    start.replaceChildren()
    get('suggestions').hidden = !validName()
    get('jumpFindings').hidden = !validName()
    if (!validName()) return
    const product = offers[offer.value]
    const domain = confirmedDomain || accounts.find(account => fold(account.name) === fold(name()))?.domain || ''
    const plan = prioritizeRoles(offer.value, need.value, topics)
    const first = roles[plan.order[0]][0]
    const jump = el('button', 'Find a ' + first + ' ↓')
    jump.type = 'button'
    jump.onclick = () => {
      const row = targets.firstElementChild
      row.open = true
      row.firstElementChild.focus({preventScroll:true})
      row.scrollIntoView({block:'start'})
    }
    start.append(el('small', plan.basis), el('h3', 'Start with the ' + first), el('p', plan.reason),
      el('p', plan.question, 'opener'), el('small', 'Ask about ' + product.topic + '. ' +
        'Confirm who covers this site and who approves purchases.'), jump)
    for (const key of plan.order) {
      const existing = get('target-' + key)
      if (existing) {
        targets.append(existing)
        continue
      }
      const [title, arabic, , why] = roles[key]
      const row = el('details', '', 'evidence'), summary = el('summary'), actions = el('div', '', 'lookup')
      row.id = 'target-' + key
      actions.append(link('Search LinkedIn', peopleSearch(name(), title)),
        link('Google', webSearch(name() + ' ' + title)), link('بحث بالعربي', webSearch(name() + ' ' + arabic)))
      summary.append(el('b', title + ' · ' + arabic))
      row.append(summary, el('p', why), peoplePanel(row, name(), key, domain), actions)
      targets.append(row)
    }
  }
  for (const [key, product] of Object.entries(offers)) offer.add(new Option(product.name, key))
  for (const [key, item] of Object.entries(needs)) need.add(new Option(item.label, key))
  offer.onchange = need.onchange = () => suggest()
  get('jumpFindings').onclick = () => findings.focus()
  company.onkeydown = event => {
    if (event.key === 'Enter' && !event.isComposing && validName()) {
      if (!get('online') || get('online').hidden) findings.focus()
      else get('findSite').click()
    }
  }
  for (const example of reviewedExamples) {
    const button = el('button', example.name)
    button.onclick = () => { openResearch(example.name); findings.focus() }
    get('examples').append(button)
  }
  url.oninput = text.oninput = clearEvidence
  company.oninput = () => {
    get('directoryHint').textContent = ''
    need.value = ''
    targets.replaceChildren()
    url.value = text.value = ''
    clearEvidence()
    discovery.replaceChildren()
    if (!validName()) {
      if (name()) error.textContent = 'Use a company name or a plain domain only.'
      return
    }
    const example = reviewedCompany(name())
    if (example) showPage(analyzePage(example.url, example.facts), example)
    discovery.append(link('Find official site', webSearch(name() + ' official contact email')),
      link('Supplier registration', webSearch(name() + ' procurement supplier registration')),
      link('اتصل بنا', webSearch(name() + ' الموقع الرسمي اتصل بنا')))
  }
  get('analyze').onclick = () => {
    if (!validName()) { company.focus(); error.textContent = 'Enter the company name first.'; return }
    const page = sourcePage(url.value.trim())
    const expected = reviewedCompany(name())?.url || (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(name()) && 'https://' + name())
    if (!page || (expected && page.domain !== sourcePage(expected)?.domain)) {
      url.focus(); error.textContent = 'Check the official HTTPS address and company domain.'; return
    }
    if (!confirmed.checked) { confirmed.focus(); error.textContent = 'Confirm the page belongs to this company.'; return }
    const report = analyzePage(url.value.trim(), text.value)
    if (!report) { text.focus(); error.textContent = 'Paste up to 30,000 characters of public text.'; return }
    text.value = error.textContent = ''
    confirmed.checked = false
    showPage(report)
    findings.focus()
  }
  get('newReset').onclick = () => { offer.value = 'mixed'; openResearch() }
  window.addEventListener('pagehide', () => { company.value = ''; company.oninput() })
}
if (typeof document !== 'undefined') mountResearch()
if (typeof module !== 'undefined') module.exports = { reviewedCompany, sourcePage, analyzePage }
