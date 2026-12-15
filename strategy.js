// Seller hypotheses for the local sample. No interaction or contact state is stored.
const strategyData = typeof module === 'undefined' ? finderData : require('./accounts.js').finderData

const nextSteps = {
  mixed: ['Map one indoor route and one yard route. Compare loads and hours per shift before suggesting a fleet mix.', 'indoor and outdoor loads, operating hours and truck quantities'],
  electric: ['Arrange a walkthrough of one aisle. Agree on a pick-time target for a reach truck trial.', 'aisle width, maximum lift height, load weight and charging windows'],
  diesel: ['Review one outdoor route. Agree on a representative load and a target cycle time for a yard trial.', 'peak load, load centre, yard surface and daily operating hours'],
  pallet: ['Observe one loading window. Count trips and minutes per pallet to set a trial baseline.', 'pallet dimensions, weights, floor conditions and trips per shift'],
  service: ['Review the last three breakdowns and agree on a response time to use in a service proposal.', 'truck models, operating hours, service location and required response time'],
  parts: ['Pick one critical spare. Check compatibility and compare current lead time with the required delivery date.', 'truck model, part number, quantity and required delivery date']
}

const replyOptions = {
  interested: 'Interested', quote: 'Requests a quote', redirect: 'Wrong contact',
  decline: 'Not interested', stop: 'Do not contact'
}

function dealStrategy(account, offerKey, offer, picks, rank, reply) {
  if (!Object.hasOwn(replyOptions, reply) || !Object.hasOwn(nextSteps, offerKey)) throw new Error('Unknown scenario')
  if (reply === 'stop') return { heading: 'Stop all outreach',
    action: 'Record the opt-out in your team’s suppression list for the requested scope. Do not switch contacts or channels. This preview saves nothing.' }
  if (reply === 'decline') return { heading: 'Close this conversation',
    action: 'Respect the refusal. Do not approach another person to bypass it. Record any opt-out with your team.' }
  const start = picks.find(pick => pick.rank === rank)
  if (!start) return { heading: 'Verify who operates the site',
    action: account.gap || 'No starting title matches these filters. Check the employer and local team before planning a conversation.' }
  const situation = strategyData.situations[account.domain] || 'material handling at this site'
  const product = offer.name.toLowerCase()
  if (start.entry.checkSite || reply === 'redirect') return {
    heading: 'Confirm the right team',
    opener: 'Who at ' + account.name + ' handles ' + product + ' for ' + situation + '?',
    action: (start.entry.checkSite || 'Ask for an introduction only if welcome.') + ' Verify the operating company and site before discussing a proposal.'
  }
  const pitch = offerKey === 'service' ? 'We offer forklift maintenance contracts'
    : offerKey === 'parts' ? 'We supply forklift spare parts' : 'We supply ' + product
  const opener = pitch + '. I’m reaching out to ' + account.name + ' about ' + situation + '. ' + start.question
  const [trial, requirements] = nextSteps[offerKey]
  const quote = reply === 'quote'
  const candidates = picks.filter(pick => !pick.entry.checkSite && pick.entry.role !== start.entry.role)
  const next = quote && start.entry.role !== 'procurement'
    ? candidates.find(pick => pick.entry.role === 'procurement')
    : candidates.find(pick => pick.entry.role !== 'procurement') || candidates[0]
  const fallback = quote && start.entry.role !== 'procurement'
    ? 'Ask who handles supplier registration and when bids are due.'
    : 'Ask who can validate the requirements on site and who approves the purchase.'
  return { opener, heading: quote ? 'Prepare a scoped quote' : 'Agree on a next step',
    action: quote ? 'Confirm ' + requirements + '. Agree on a review date before pricing.' : trial,
    next, fallback: next ? undefined : fallback }
}
if (typeof module !== 'undefined') module.exports = { dealStrategy, replyOptions }
