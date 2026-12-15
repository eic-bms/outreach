const get = id => document.getElementById(id)
const query = get('query'), role = get('role'), channel = get('channel')
const onlyListed = get('onlyListed'), onlyProfiles = get('onlyProfiles')
const results = get('results'), detail = get('detail'), external = get('external')
let selected
let chosenOffer = ''
const narrow = matchMedia('(max-width: 740px)')
const finderIntro = finderData.demo ? 'Explore fictional companies and buying roles in English or Arabic.' :
  'Search reviewed companies in English or Arabic, or browse the Egypt directory.'
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg'), use = document.createElementNS(ns, 'use')
  svg.setAttribute('class', 'icon')
  svg.setAttribute('aria-hidden', 'true')
  use.setAttribute('href', '#i-' + name)
  svg.append(use)
  return svg
}
function monogram(account) {
  const initials = account.name.split(' ').slice(0, 2).map(word => word[0]).join('').toUpperCase()
  const mark = el('span', initials, 'mark tone-' + accounts.indexOf(account) % 6)
  mark.setAttribute('aria-hidden', 'true')
  return mark
}
function el(tag, text, cls) {
  const node = document.createElement(tag)
  if (text) node.textContent = text
  if (cls) node.className = cls
  return node
}
function link(text, url) {
  const a = el('a', text + ' ↗')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  return a
}
function peoplePanel(row, company, key, domain = '') {
  const panel = el('div', '', 'people-panel'), modes = el('div', '', 'people-modes')
  modes.setAttribute('role', 'group')
  modes.setAttribute('aria-label', 'Search scope for ' + roles[key][0])
  let mode = 'title'
  function field(label, limit, value = '') {
    const input = el('input'), wrapper = el('label', label)
    Object.assign(input, { autocomplete:'off', spellcheck:false, dir:'auto', maxLength:limit, value })
    input.oninput = refresh
    wrapper.append(input)
    panel.append(wrapper)
    return input
  }
  panel.append(el('strong', 'Find people at ' + company), modes)
  const person = field('Full name', 90), title = field('Job title', 100, roles[key][0])
  const hint = el('small'), actions = el('div', '', 'lookup providers'), profiles = el('div', '', 'lookup')
  const shortcuts = el('div', '', 'lookup'), alternate = el('small')
  const note = el('small'), feedback = el('small')
  feedback.setAttribute('role', 'status')
  panel.append(hint, actions, alternate, shortcuts, feedback, profiles, note)
  for (const [value, label] of [['title','Exact title'],['team','Whole team'],['person','By name']]) {
    const button = el('button', label)
    button.type = 'button'
    button.value = value
    button.onclick = () => {
      mode = value
      if (mode !== 'person') person.value = ''
      refresh()
      if (mode === 'person') person.focus()
    }
    modes.append(button)
  }
  function refresh() {
    for (const button of modes.children) button.setAttribute('aria-pressed', String(button.value === mode))
    person.parentNode.hidden = mode !== 'person'
    title.parentNode.hidden = mode === 'team'
    const plan = contactSearch({ company, domain, key, mode, title:title.value, person:person.value })
    actions.replaceChildren()
    alternate.replaceChildren()
    shortcuts.replaceChildren()
    profiles.replaceChildren()
    feedback.replaceChildren()
    note.textContent = ''
    if (!plan) {
      hint.textContent = mode === 'person' && !person.value.trim() ? 'Enter a name to prepare links.' : 'Check the company, title and name. Leave out URLs and contact details.'
      return
    }
    const scope = domain || (/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(company) ? company : 'Company keyword only')
    hint.textContent = scope + ' · Egypt' + (mode === 'team' ? ' · ' + teamTerms[key].join(' · ') : '')
    function withCopy(control, text, success) {
      control.onclick = async () => {
        try {
          await navigator.clipboard.writeText(text)
          if (control.isConnected) feedback.textContent = success
        } catch {
          if (!control.isConnected) return
          const manual = el('textarea')
          manual.readOnly = true
          manual.value = text
          manual.setAttribute('aria-label', 'Search to copy manually')
          feedback.replaceChildren('Copy this search manually.', manual)
          manual.select()
        }
      }
      return control
    }
    const signal = link(plan.signalCopy ? 'Copy name & open SignalHire' :
      (mode === 'team' ? 'SignalHire by team' : 'SignalHire by title'), plan.signalDirect)
    if (plan.signalCopy) withCopy(signal, plan.signalCopy, 'Name copied. Paste it in SignalHire.')
    actions.append(link('Open Apollo', plan.apollo), link('Open RocketReach', plan.rocketDirect), signal)
    if (plan.signalDepartment) {
      alternate.append('Seeing unrelated managers? ', link('Search SignalHire for “' + plan.signalKeyword + '”', plan.signalDepartment),
        ' (all seniority levels).')
    }
    const copy = el('button', 'Copy search'), keywords = el('button', 'Copy keywords')
    const copyTitle = el('button', mode === 'team' ? 'Copy team terms' : 'Copy title')
    copy.type = keywords.type = copyTitle.type = 'button'
    shortcuts.append(withCopy(copyTitle, plan.titleCopy, 'Copied for the job title filter.'),
      withCopy(copy, plan.prompt, 'Copied. Paste into Apollo’s AI assistant.'),
      withCopy(keywords, plan.keywords, 'Copied company, search terms and Egypt.'), link('LinkedIn', plan.linkedin))
    profiles.append(el('span', 'Via Google'), link('RocketReach', plan.rocket), link('SignalHire', plan.signal))
    note.textContent = (mode === 'person' ? 'Apollo, RocketReach, LinkedIn and Google links share the name. ' : '') +
      (plan.signalCopy ? 'Paste the copied ' + (mode === 'person' ? 'person' : 'company') + ' name in SignalHire. ' : '') +
      'Check employer, title and location. If a filter is missing, use ' + copyTitle.textContent + '. Email and phone may cost credits.'
  }
  row.addEventListener('toggle', () => {
    if (!row.open && mode === 'person') modes.firstChild.click()
  })
  refresh()
  return panel
}
function resetPeopleSearches() {
  for (const button of document.querySelectorAll('.people-modes button[value=person][aria-pressed=true]')) {
    button.parentNode.firstChild.click()
  }
}
window.addEventListener('pagehide', resetPeopleSearches)
function evidenceButton(pick, cls) {
  const jump = el('button', '', cls)
  jump.setAttribute('aria-controls', 'pick-' + pick.rank)
  jump.onclick = () => {
    const card = get('pick-' + pick.rank)
    get('openRoles').click()
    card.closest('details').open = true
    card.focus({ preventScroll: true })
    card.scrollIntoView({ block: 'center' })
  }
  return jump
}
function strategyPanel(account, picks, key) {
  const panel = el('div', '', 'strategy')
  panel.append(el('h3', 'Deal strategy'))
  if (!picks.length) {
    const plan = dealStrategy(account, key, offers[key], picks, null, 'interested')
    panel.append(el('strong', plan.heading), el('p', plan.action))
    return panel
  }
  const controls = el('div', '', 'scenarios')
  function choice(id, caption, options) {
    const label = el('label', caption)
    const field = el('select')
    field.id = id
    for (const [value, text] of options) field.add(new Option(text, value))
    label.append(field)
    controls.append(label)
    return field
  }
  const start = choice('startTitle', 'Start with', picks.map(p => [p.rank, '#' + p.rank + ' ' + p.entry.title]))
  const reply = choice('reply', 'Possible response', Object.entries(replyOptions))
  const preview = el('div', '', 'preview')
  preview.setAttribute('aria-live', 'polite')
  preview.setAttribute('aria-atomic', 'true')
  function update() {
    const plan = dealStrategy(account, key, offers[key], picks, Number(start.value), reply.value)
    preview.replaceChildren()
    if (plan.opener) preview.append(el('strong', reply.value === 'redirect' ? 'Ask for direction' : 'Conversation starter'),
      el('p', '“' + plan.opener + '”', 'opener'))
    preview.append(el('strong', plan.heading), el('p', plan.action))
    if (plan.next) {
      const jump = evidenceButton(plan.next, 'next-title')
      jump.textContent = '#' + plan.next.rank + ' ' + plan.next.entry.title + ' ↓'
      preview.append(el('strong', 'Ask for an introduction'), jump, el('p', plan.next.question))
    } else if (plan.fallback) preview.append(el('p', plan.fallback))
  }
  start.onchange = reply.onchange = update
  update()
  panel.append(el('small', 'Preview only · No replies or opt-outs saved · Nothing sent'), controls, preview)
  return panel
}
function shortlist(match, button, picks, key) {
  const panel = el('div', '', 'shortlist')
  const label = el('label', 'What are you selling?')
  const select = el('select')
  select.id = 'offer'
  label.htmlFor = select.id
  for (const [id, offer] of Object.entries(offers)) select.add(new Option(offer.name, id))
  select.value = key
  select.onchange = () => {
    chosenOffer = select.value
    show(match, button)
    get('offer').focus({ preventScroll: true })
  }
  const controls = el('div', '', 'line')
  controls.append(label, select)
  panel.append(controls)
  if (!picks.length) {
    panel.append(el('p', 'No matching titles to rank. Check the roles below.'))
    return panel
  }
  panel.append(el('h3', 'Priority roles'),
    el('p', 'Based on your offer. Confirm employment, site and buying authority.'))
  for (const pick of picks.slice(0, 3)) {
    const jump = evidenceButton(pick, 'pick')
    jump.append(el('span', String(pick.rank), 'number'), el('span', pick.entry.title),
      el('span', pick.entry.checkSite ? 'Check site first' : 'Possible ' + pick.influence, 'impact'))
    panel.append(jump)
  }
  return panel
}
function evidenceCard(account, entry, pick) {
  const labels = { listed: 'Company listing', historical: 'Historical only', referral: 'Possible referral', profile: 'Self-reported' }
  const item = el('article', '', 'evidence')
  const line = el('div', '', 'line')
  line.append(el('b', entry.title), el('span', labels[entry.kind], entry.kind === 'listed' ? 'label' : 'label warning'))
  const links = el('div', '', 'lookup')
  item.append(line)
  if (finderData.demo) {
    item.append(el('small', 'Fictional example · No source record'))
  } else if (entry.kind === 'profile') {
    item.append(el('small', 'WUZZUF · ' + entry.employer + ' · Reported start ' + entry.start))
    links.append(link('Find on WUZZUF via Google', profileSearch(entry.employer, entry.title)))
  } else links.append(link('View name at source', entry.url))
  if (entry.kind === 'listed' || entry.kind === 'profile') links.append(link('Search this title on LinkedIn', peopleSearch(entry.employer || account.name, entry.title)))
  if (entry.alternate) links.append(link('Compare executive bio', entry.alternate))
  item.append(el('p', entry.note))
  if (pick) {
    item.id = 'pick-' + pick.rank
    item.tabIndex = -1
    const guide = el('div', '', 'guide')
    guide.append(el('strong', '#' + pick.rank + ' · Possible ' + pick.influence),
      el('p', pick.reason), el('p', pick.question))
    item.append(guide)
  }
  item.append(links)
  return item
}
function show(match, button) {
  const { account, keys, entries } = match
  selected = account
  for (const item of results.querySelectorAll('button')) item.setAttribute('aria-pressed', String(item === button))
  detail.hidden = false
  const back = el('button', '↑ Back to results', 'back')
  back.onclick = () => { button.focus(); button.scrollIntoView({ block: 'center' }) }
  const head = el('div', '', 'company-head'), identity = el('div')
  const meta = el('p', '', 'metadata')
  meta.append(icon('companies'), account.sector, icon('pin'), account.area)
  const domain = el('div', '', 'domain')
  domain.append(icon('world'), account.domain)
  identity.append(el('h2', account.name), domain, meta)
  head.append(monogram(account), identity, icon('warehouse'))
  const switches = el('div', '', 'switches'), overview = el('div'), buying = el('div'), strategy = el('div')
  switches.setAttribute('role', 'group')
  switches.setAttribute('aria-label', 'Company details')
  const sections = [['Overview', overview], ['Buying roles', buying], ['Deal strategy', strategy]]
  for (const [name, section] of sections) {
    const control = el('button', name)
    if (section === buying) control.id = 'openRoles'
    section.id = 'panel-' + name.split(' ')[0]
    control.setAttribute('aria-controls', section.id)
    control.onclick = () => {
      if (!buying.hidden && section !== buying) resetPeopleSearches()
      for (const [, panel] of sections) panel.hidden = section !== panel
      for (const tab of switches.children) tab.setAttribute('aria-pressed', String(tab === control))
    }
    switches.append(control)
  }
  detail.replaceChildren(back, head, switches, overview, buying, strategy)
  switches.firstChild.click()
  const key = chosenOffer || scenarioFor(account.equipment)
  const picks = rankResearch(entries, key)
  const byEntry = new Map(picks.map(pick => [pick.entry, pick]))
  overview.append(shortlist(match, button, picks, key))
  strategy.append(el('small', 'Offer · ' + offers[key].name + ' · Change in Overview'), strategyPanel(account, picks, key))
  const box = el('div', '', 'contact')
  const title = el('div', '', 'line')
  title.append(el('h3', account.emails.length ? 'Public company email' : 'No public email found'))
  title.firstChild.prepend(icon('mail'))
  if (!finderData.demo) title.append(link('Company source', account.source))
  box.append(title, el('p', account.purpose, account.limited ? 'warning' : ''))
  for (const email of account.emails) box.append(el('div', email, 'address'))
  box.append(el('small', finderData.demo ? 'Fictional contact details' : 'Checked ' + observed + (account.emails.length ? ' · Delivery unverified · No individual contact confirmed' : ' · Check with the operator before targeting this site.')))
  if (account.limited && account.emails.length) box.append(el('small', 'This inbox has a specific purpose. Procurement access is unknown.', 'warning'))
  overview.append(box)
  if (account.locationSource) overview.append(link('Location source', account.locationSource))
  const { groups, covered, other } = roleCoverage({ keys, entries })
  buying.append(el('h3', 'Suggested buying roles', 'heading'),
    el('p', 'Roles with a listing or profile in these results · ' + covered + ' of ' + groups.length + '. Open a role to check the title, site and buying authority.'))
  if (!covered) buying.append(el('p', 'No listing or profile matched these filters. Try a manual search by role.', 'warning'))
  if (entries.length) buying.append(el('small', 'Snapshot ' + observed + ' · Employment unverified · Locations filter companies only'))
  const priority = entry => byEntry.get(entry)?.rank ?? Number.MAX_SAFE_INTEGER
  for (const group of groups) group.records.sort((a, b) => priority(a) - priority(b))
  groups.sort((a, b) => priority(a.records[0]) - priority(b.records[0]))
  const first = groups[0]
  for (const group of groups) {
    const [en, ar, , why] = roles[group.key]
    const row = el('details'), summary = el('summary')
    const arabic = el('span', ar)
    arabic.lang = 'ar'
    const count = group.count
    const badge = count ? count + (count === 1 ? ' match' : ' matches')
      : group.records.some(record => record.kind === 'referral') ? 'Referral only'
      : group.records.length ? 'Historical only' : 'Search manually'
    summary.append(en, arabic, el('small', badge, count ? 'label' : 'label none'))
    row.append(summary, el('p', why), peoplePanel(row, account.name, group.key, account.domain))
    for (const entry of group.records) row.append(evidenceCard(account, entry, byEntry.get(entry)))
    const searches = el('div', '', 'lookup role-search')
    searches.append(link('Search LinkedIn People', peopleSearch(account.name, en)), link('Search Google', webSearch('"' + account.name + '" "' + en + '"')))
    row.append(searches)
    row.open = group === first
    buying.append(row)
  }
  if (other.length) {
    buying.append(el('h3', 'Other background', 'heading'))
    for (const entry of other) buying.append(evidenceCard(account, entry))
  }
  buying.append(el('small', 'Search results can include other people. Compare the employer, title, start date and Egypt assignment.'))
  const question = el('div', '', 'question')
  question.append(el('b', 'Original scenario · ' + account.equipment + ' · ' + account.focus), el('p', account.question))
  overview.append(question)
  if (!finderData.demo) overview.append(link('Find published contact pages on Google', webSearch('site:' + account.domain + ' contact email procurement suppliers')))
}
function render() {
  const find = source => searchResults(accounts, roles, query.value, role.value, channel.value, source)
  const listedMatches = find('listed'), profileMatches = find('profile')
  const matches = onlyListed.checked ? listedMatches : onlyProfiles.checked ? profileMatches : find()
  get('coverage').textContent = '(' + listedMatches.length + ')'
  get('profileCoverage').textContent = '(' + profileMatches.length + ')'
  get('count').replaceChildren(el('b', matches.length + ' of ' + accounts.length + ' companies'), ' · 0 credits used')
  external.hidden = !query.value.trim()
  get('expandQuery').hidden = external.hidden
  const terms = query.value + (role.value ? ' ' + roles[role.value][0] : '')
  external.href = webSearch(terms)
  get('mailSearch').hidden = external.hidden
  get('mailSearch').href = webSearch(terms + ' company contact email suppliers')
  results.replaceChildren()
  detail.hidden = true
  detail.replaceChildren()
  if (!matches.length) {
    results.append(el('h3', onlyListed.checked ? 'No matching company listings' : onlyProfiles.checked ? 'No matching public profiles' : 'No matches in this sample'),
      el('p', onlyListed.checked || onlyProfiles.checked ? 'Choose “All” to include suggested roles or reset the search.'
        : 'Try another spelling, remove a filter or reset the search.'))
    if (query.value.trim()) {
      const investigate = el('button', 'Research outside the sample')
      investigate.onclick = () => openResearch(query.value)
      results.append(investigate)
    }
    return
  }
  for (const match of matches) {
    const { account, entries } = match
    const item = el('button', '', 'account')
    item.setAttribute('aria-pressed', 'false')
    const text = el('span')
    text.append(el('b', account.name), el('small', account.sector + ' · ' + account.area))
    const listed = entries.filter(e => e.kind === 'listed').length
    const reported = entries.filter(e => e.kind === 'profile').length
    if (listed) text.append(el('small', listed + (listed === 1 ? ' company listing' : ' company listings'), 'label'))
    if (reported) text.append(el('small', reported + (reported === 1 ? ' self-reported role' : ' self-reported roles'), 'label warning'))
    if (!listed && !reported) {
      if (entries.some(e => e.kind === 'referral')) text.append(el('small', 'Possible referral', 'label warning'))
      else text.append(el('small', entries.length ? 'Historical only' : 'No public match', 'label none'))
    }
    const count = account.emails.length
    const contact = el('span', count ? count + (count === 1 ? ' email' : ' emails') : 'Form only', count ? 'mail-count' : 'mail-count none')
    if (count) contact.prepend(icon('mail'))
    text.append(contact)
    item.append(monogram(account), text, icon('arrow'))
    item.onclick = () => {
      show(match, item)
      if (narrow.matches || detail.getBoundingClientRect().top < 0) {
        detail.focus({preventScroll: true})
        detail.scrollIntoView({block: 'start'})
      }
    }
    results.append(item)
  }
  const index = Math.max(0, matches.findIndex(match => match.account === selected))
  show(matches[index], results.children[index])
}
for (const [key, names] of Object.entries(roles)) role.add(new Option(names[0], key))
get('intro').textContent = finderIntro
query.oninput = role.onchange = channel.onchange = render
for (const input of document.querySelectorAll('input[name=evidence]')) input.onchange = render
get('clear').onclick = () => {
  query.value = role.value = channel.value = ''
  get('allSources').checked = true
  selected = undefined
  chosenOffer = ''
  render()
  query.focus()
}
render()
