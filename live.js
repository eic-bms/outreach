// File mode always remains local. Only the helper can serve this action.
if (location.protocol === 'http:' && location.hostname === '127.0.0.1') {
  const online = get('online'), company = get('newCompany'), button = get('findSite')
  const status = get('siteStatus'), choices = get('siteChoices'), findings = get('findings')
  let pending
  get('offlineHint').remove()
  online.hidden = false
  function reset() {
    pending?.abort()
    pending = undefined
    choices.replaceChildren()
    status.textContent = ''
    button.textContent = 'Search official site'
    button.disabled = !/\p{L}/u.test(company.value) || /[@<>/\\?#=:\p{C}]/u.test(company.value)
  }
  online.addEventListener('invalidate', reset)
  get('analyze').addEventListener('click', reset)
  reset()
  function choose(sites) {
    status.textContent = sites.length ? 'Confirm the official domain before reading.' : 'No match. Enter the official domain if you know it.'
    for (const site of sites) {
      const action = el('button', 'Read ' + site.domain)
      action.onclick = () => search(site.domain)
      if (site.id) choices.append(link('Wikidata · ' + site.id, 'https://www.wikidata.org/wiki/' + site.id))
      choices.append(action)
    }
    const field = el('input'), label = el('label','Official domain'), use = el('button','Read confirmed domain')
    field.maxLength = 253
    field.autocomplete = 'off'
    field.placeholder = 'company.com.eg'
    label.append(field)
    use.onclick = () => {
      const host = field.value.trim().toLowerCase()
      if (!/^[a-z\d.-]+$/.test(host) || !sourcePage('https://' + host)) {
        status.textContent = 'Enter the domain only, without a URL or path.'
        field.focus()
        return
      }
      search(host)
    }
    choices.append(label,use)
  }
  function display({reports, partial}) {
    get('targets').dispatchEvent(new CustomEvent('site-read', {detail:reports.map(report => ({
      domain:sourcePage(report.source)?.domain, topics:report.topics
    }))}))
    const summary = el('div'), seen = new Set()
    summary.id = 'liveResults'
    const date = new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
    summary.append(el('h3',company.value.trim()),el('small','Site lookup · ' + date + ' · ' + reports.length + (reports.length === 1 ? ' page' : ' pages')))
    for (const report of reports) {
      const row = el('div','','evidence')
      row.append(link(report.source, report.source))
      if (report.areas.length) row.append(el('strong','Locations mentioned'),el('p',report.areas.join(' · ')))
      if (report.topics.length) row.append(el('strong','Topics mentioned'),el('p',report.topics.join(' · ')))
      for (const [email, purpose] of report.inboxes) {
        if (seen.has(email)) continue
        seen.add(email)
        row.append(el('strong',email),el('small',purpose))
      }
      if (row.childElementCount === 1) row.append(el('p','No additional recognized details on this page.'))
      summary.append(row)
    }
    if (!seen.size) summary.append(el('p','No eligible shared email found. Check the contact form or try a different page manually.'))
    if (partial) summary.append(el('p','Partial results. A further page was unavailable.'))
    summary.append(el('small','Confirm the company and site. Shared addresses have no delivery, consent or buyer verification.'))
    findings.replaceChildren(summary)
    findings.focus()
    status.textContent = 'Lookup complete.'
  }
  async function search(domain) {
    const name = company.value.trim()
    if (pending || button.disabled) return
    get('targets').dispatchEvent(new CustomEvent('site-read', {detail:[]}))
    choices.replaceChildren()
    findings.replaceChildren(el('h3','Checking public sources…'))
    status.textContent = domain ? 'Reading ' + domain + '…' : 'Looking up company…'
    const controller = new AbortController()
    pending = controller
    button.textContent = 'Cancel lookup'
    try {
      const response = await fetch('/research', {method:'POST', headers:{'Content-Type':'application/json'},
        referrerPolicy:'same-origin', credentials:'omit', redirect:'error', signal:controller.signal,
        body:JSON.stringify({name, domain})})
      if (pending !== controller) return
      if (!response.ok) throw Error(response.status === 429 ? 'busy' : 'unavailable')
      const result = await response.json()
      if (pending !== controller) return
      if (result.choices) {
        findings.replaceChildren(el('h3','Waiting for an official domain'))
        choose(result.choices)
      } else display(result)
    } catch (error) {
      if (pending !== controller) return
      choose([])
      status.textContent = error.message === 'busy' ? 'Please wait a moment and try again.' : 'Lookup unavailable. Check the domain or paste the page below.'
      findings.replaceChildren(el('h3','No live result'),el('p','A site may limit access, require JavaScript or be temporarily unavailable.'))
    } finally {
      if (pending === controller) {
        pending = undefined
        button.textContent = 'Search official site'
      }
    }
  }
  button.onclick = () => {
    if (!pending) return search()
    reset()
    findings.replaceChildren(el('h3','Lookup canceled'))
  }
}
