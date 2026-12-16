function fold(value) {
  return value.toLowerCase().normalize('NFKD').replace(/[\p{M}ـ]/gu, '')
    .replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632))
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
}
function filterAccounts(list, vocabulary, query, role, channel) {
  return searchResults(list, vocabulary, query, role, channel).map(match => match.account)
}
function searchResults(list, vocabulary, query, role, channel, source = '') {
  const kind = source === true ? 'listed' : source
  const words = fold(query).split(' ').filter(Boolean)
  const roleWords = new Set(Object.values(vocabulary).flatMap(names => fold(names.slice(0, 2).join(' ')).split(' ')))
  const hasRole = words.some(word => roleWords.has(word))
  const matches = []
  for (const a of list) {
    if (role && !a.roles.includes(role)) continue
    const category = !a.emails.length ? 'missing' : a.limited ? 'specific' : 'general'
    if (channel && category !== channel && !(channel === 'published' && a.emails.length)) continue
    // Keep inbox descriptions like “General enquiries” out of title searches.
    const company = fold([a.name, a.domain, a.area, a.sector, a.aliases, a.equipment, a.focus,
      ...(hasRole ? [] : [a.purpose, ...a.emails]), 'Egypt مصر'].join(' '))
    const terms = words.filter(word => roleWords.has(word) || !company.includes(word))
    const exactRole = Object.keys(vocabulary).find(key => vocabulary[key].slice(0, 2)
      .some(label => fold(label) === terms.join(' ')))
    const sources = a.peopleSources || []
    const keys = [], entries = []
    for (const key of role ? [role] : a.roles) {
      if (exactRole && key !== exactRole) continue
      const fields = fold(vocabulary[key].slice(0, 3).join(' '))
      const titleTerms = terms.filter(word => !fields.includes(word))
      const records = sources.filter(entry => entry.role === key && (!kind || entry.kind === kind) &&
        titleTerms.every(word => fold(entry.title).includes(word)))
      if (!records.length && (kind || titleTerms.length)) continue
      keys.push(key)
      entries.push(...records)
    }
    if (!kind && !role && !terms.length) entries.push(...sources.filter(entry => entry.role === null))
    if (keys.length) matches.push({ account: a, keys, entries })
  }
  return matches
}
function roleCoverage({ keys, entries }) {
  const groups = keys.map(key => {
    const records = entries.filter(entry => entry.role === key)
    const matches = records.filter(entry => entry.kind === 'listed' || entry.kind === 'profile')
    return { key, records, matches, count: matches.length }
  })
  return {
    groups,
    covered: groups.filter(group => group.count > 0).length,
    other: entries.filter(entry => entry.role === null)
  }
}
function companyDomain(value) {
  if (typeof value !== 'string' || value.length > 253 || value.trim() !== value) return ''
  const domain = value.toLowerCase().replace(/^www\./, '')
  if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain) || /\.(?:local|internal|onion|localdomain)$/.test(domain)) return ''
  return domain
}
function companyPages(meta) {
  const pages = {}
  if (typeof meta?.linkedin === 'string' && /^[\p{L}\p{N}_-]{1,100}$/u.test(meta.linkedin) && /\p{L}/u.test(meta.linkedin)) {
    pages.linkedin = 'https://www.linkedin.com/company/' + encodeURIComponent(meta.linkedin) + '/'
  }
  if (typeof meta?.yellow === 'string' && /^[a-z0-9_&.-]+\/[0-9]+$/.test(meta.yellow) && /^[a-z0-9]/.test(meta.yellow)) {
    pages.yellow = 'https://yellowpages.com.eg/en/profile/' + meta.yellow
  }
  if (meta?.source === 'Wikidata' && typeof meta.sourceId === 'string' && meta.sourceId.trim() === meta.sourceId && /^Q[1-9][0-9]*$/.test(meta.sourceId)) {
    pages.wikidata = 'https://www.wikidata.org/wiki/' + meta.sourceId
  }
  const domain = companyDomain(meta?.domain)
  if (domain) {
    pages.official = 'https://' + domain + '/'
    if (meta?.source === 'Reviewed company' && typeof meta.sourceUrl === 'string') {
      try {
        const url = new URL(meta.sourceUrl)
        if (url.protocol === 'https:' && !url.username && !url.password && !url.port && !url.search && !url.hash && companyDomain(url.hostname) === domain) pages.official = url.href
      } catch { /* Keep only the validated domain link. */ }
    }
  }
  return pages
}
function webSearch(terms) {
  return 'https://www.google.com/search?q=' + encodeURIComponent(terms.trim() + ' Egypt')
}
function peopleSearch(company, title) {
  return 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(company + ' ' + title + ' Egypt')
}
function profileSearch(employer, title) {
  return webSearch('site:wuzzuf.net/me "' + employer + '" "' + title + '"')
}
const teamTerms = {
  warehouse: ['Warehouse', 'Warehousing', 'Storekeeper', 'Distribution Center', 'مخازن', 'مستودعات'],
  plant: ['Plant', 'Factory', 'Production', 'Manufacturing', 'مصنع', 'إنتاج'],
  maintenance: ['Maintenance', 'Reliability', 'Equipment Service', 'صيانة'],
  procurement: ['Procurement', 'Purchasing', 'Sourcing', 'مشتريات', 'توريدات'],
  supply: ['Supply Chain', 'Supply Planning', 'Distribution', 'سلاسل الإمداد', 'سلسلة التوريد'],
  fleet: ['Fleet', 'Equipment Operations', 'Material Handling', 'أسطول', 'حركة المعدات']
}
const searchData = typeof module === 'undefined' ? finderData : require('./accounts.js').finderData
function signalHireSearch(host, employer, terms, person) {
  const base = 'https://www.signalhire.com/'
  if (person) return { signalDirect:base + 'profiles', signalCopy:person }
  const page = searchData.signalPages.get(host)
  if (!page) return { signalDirect:base + 'companies', signalCopy:employer }
  function employees(positions) {
    const filters = new URLSearchParams()
    for (const position of positions) filters.append('positions[]', position.toLowerCase())
    return base + 'companies/' + page + '/employees?' + filters
  }
  const title = terms.length === 1 ? terms[0].replace(/\s+/gu, ' ') : ''
  const result = { signalDirect:employees(title ? [title] : terms), signalCopy:'' }
  if (!title.includes(' ')) return result
  const keyword = title.replace(/^(?:مدير|manager) | (?:مدير|manager)$/gi, '').trim()
  if (keyword !== title && /\p{L}/u.test(keyword) && !/^(مدير|manager)$/i.test(keyword)) {
    return { ...result, signalKeyword:keyword, signalDepartment:employees([keyword]) }
  }
  return result
}
function contactSearch({ company, domain = '', key, mode, title, person = '' }) {
  const valid = (value, max) => typeof value === 'string' && value.length <= max &&
    /\p{L}/u.test(value) && !/[@<>"\\?#=:\p{C}]/u.test(value) && !/\d{7}/.test(value)
  if (!valid(company, 150) || !Object.hasOwn(teamTerms, key) || !['title','team','person'].includes(mode)) return null
  const team = mode === 'team', named = mode === 'person'
  if ((!team && !valid(title, 100)) || (named && !valid(person, 90))) return null
  const employer = company.trim()
  const host = domain || (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(employer) ? employer : '')
  if (host && !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(host)) return null
  const terms = team ? teamTerms[key] : [title.trim()]
  const quoted = terms.map(term => '"' + term + '"').join(' OR ')
  const target = (named ? '"' + person.trim() + '" ' : '') + (team ? '(' + quoted + ')' : quoted)
  const query = '"' + employer + '" ' + target
  const normalizedHost = host.toLowerCase().replace(/^www\./, '')
  const custom = searchData.rocketCompany
  const matched = custom && (normalizedHost === custom.domain || (!host && custom.aliases.includes(fold(employer))))
  const rocketFilters = new URLSearchParams()
  for (const term of terms) rocketFilters.append('current_title[]', term.toLowerCase())
  rocketFilters.set('employer[]', JSON.stringify(matched ? custom.id : employer))
  if (!matched) rocketFilters.set('location[]', '"Egypt"')
  if (named) rocketFilters.set('name', person.trim())
  rocketFilters.set('start', '1')
  rocketFilters.set('pageSize', '10')
  const filters = new URLSearchParams({page:'1', 'personLocations[]':'Egypt', includeSimilarTitles:String(team)})
  if (host) filters.set('qOrganizationDomainsList[]',normalizedHost)
  else filters.set('qOrganizationKeywordTags[]',employer)
  if (named) filters.set('qPersonName', person.trim())
  for (const term of terms) filters.append('personTitles[]',term)
  // Browser routes can change. Always offer the same criteria as a plain-language search.
  const prompt = 'Find ' + (named ? '"' + person.trim() + '"' : 'people') + ' based in Egypt currently working at "' + employer + '"' +
    (domain && domain !== employer ? ' (' + domain + ')' : '') + (team ? ' with job titles containing any of ' : ' with the exact job title ') + quoted + '.'
  return { prompt, apollo:'https://app.apollo.io/#/people?' + filters.toString().replace(/\+/g,'%20'),
    linkedin:peopleSearch('"' + employer + '"',target), keywords:query + ' Egypt',
    rocketDirect:'https://rocketreach.co/person?' + rocketFilters,
    titleCopy:team ? quoted : terms[0],
    ...signalHireSearch(matched ? custom.domain : normalizedHost, employer, terms, named ? person.trim() : ''),
    rocket:webSearch('site:rocketreach.co ' + query),
    signal:webSearch('site:signalhire.com/profiles/ ' + query) }
}
if (typeof module !== 'undefined') module.exports = { fold, filterAccounts, searchResults, roleCoverage, webSearch, peopleSearch, profileSearch, contactSearch, companyPages, companyDomain }
