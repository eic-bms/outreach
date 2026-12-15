// L004 discovery questions only. The licensed benchmark uses its own frozen rules.
const offers = {
  mixed: { name: 'Electric & diesel forklifts', order: ['fleet', 'warehouse', 'plant', 'supply', 'maintenance', 'procurement'],
    topic: 'the split between indoor and yard work' },
  electric: { name: 'Electric forklifts & reach trucks', order: ['warehouse', 'plant', 'supply', 'fleet', 'maintenance', 'procurement'],
    topic: 'aisle clearance, rack heights and charging breaks' },
  diesel: { name: 'Diesel & heavy-duty forklifts', order: ['fleet', 'plant', 'maintenance', 'supply', 'warehouse', 'procurement'],
    topic: 'outdoor routes and peak load weights' },
  pallet: { name: 'Pallet jacks', order: ['warehouse', 'supply', 'plant', 'maintenance', 'fleet', 'procurement'],
    topic: 'pallet travel distances and trips per shift' },
  service: { name: 'Maintenance contracts', order: ['maintenance', 'fleet', 'plant', 'procurement', 'warehouse', 'supply'],
    topic: 'breakdown frequency and repair times' },
  parts: { name: 'Spare parts', order: ['procurement', 'maintenance', 'fleet', 'plant', 'warehouse', 'supply'],
    topic: 'critical part numbers and delivery times' }
}

const needs = {
  warehouse: { label: 'Storage & picking', topic: 'Warehouse',
    reason: 'The warehouse team can test a loaded pallet on the tightest route.',
    question: 'Where do drivers lose the most time between receiving and the racks?' },
  plant: { label: 'Production line supply', topic: 'Manufacturing',
    reason: 'Plant operations can identify line delays and arrange a trial during a shift.',
    question: 'Which line waits longest for materials during a busy shift?' },
  supply: { label: 'Distribution & dispatch', topic: 'Supply chain',
    reason: 'Supply chain can compare delayed shipments across sites and prioritize a pilot.',
    question: 'Which site misses the most dispatch windows because of loading delays?' },
  fleet: { label: 'Fleet capacity & yard work', topic: 'Fleet',
    reason: 'Fleet management can compare truck hours and peak loads before a replacement decision.',
    question: 'Does your team manage lift trucks here, and when are they all in use?' },
  maintenance: { label: 'Downtime & repairs', topic: 'Maintenance',
    reason: 'Maintenance can identify recurring faults and check which spares would cut downtime.',
    question: 'Which lift truck fault took the longest to resolve last month?' },
  procurement: { label: 'Supplier approval & quotes', topic: 'Procurement',
    reason: 'Purchasing can explain supplier registration and when bids will be reviewed.',
    question: 'Who signs off the technical requirements before you invite quotes?' }
}

function prioritizeRoles(offerKey, need = '', topics = []) {
  if (!Object.hasOwn(offers, offerKey) || (need !== '' && !Object.hasOwn(needs, need))) {
    throw new Error('Unknown offer or need')
  }
  const { order } = offers[offerKey]
  // A passing mention of a department is weak evidence. Only promote a plausible product fit.
  const relevant = offerKey === 'mixed' ? order.slice(0, 5) : order.slice(0, 3)
  const matches = relevant.filter(key => topics.includes(needs[key].topic))
  const ranked = [...new Set([...(need ? [need] : []), ...matches, ...order])]
  const first = needs[ranked[0]]
  const basis = need ? 'Your priority · ' + first.label
    : matches.length ? 'Page mentions ' + matches.map(key => needs[key].topic).join(' and ') + ' · Ordered by product fit'
    : 'Based on the product alone'
  return { order:ranked, basis, reason:first.reason, question:first.question }
}

function scenarioFor(equipment) {
  if (equipment === 'Electric') return 'electric'
  if (equipment === 'Diesel') return 'diesel'
  return 'mixed'
}

function discovery(entry, offer) {
  const product = offer.name.toLowerCase()
  const senior = /\b(chief|director)\b/i.test(entry.title)
  if (entry.checkSite) return ['Influencer', entry.checkSite,
    'Who handles ' + product + ' at the target site?']
  switch (entry.role) {
    case 'warehouse':
      return ['Influencer', 'Logistics could identify shipment delays that ' + product + ' might reduce.',
        'Which shift supervisor could help us check ' + offer.topic + '?']
    case 'plant':
      return [senior ? 'Decision Maker' : 'Influencer', 'Plant operations could assess production risks linked to ' + offer.topic + '.',
        'Who can approve a site trial or a supplier review for ' + product + '?']
    case 'supply':
      return [senior ? 'Budget Holder' : 'Influencer', 'Supply chain could use ' + offer.topic + ' to estimate the cost per dispatch.',
        'Which team controls the budget for ' + product + ' at this site?']
    case 'procurement':
      return ['Procurement', entry.preferredOffers?.includes(offer.key)
        ? (offer.key === 'parts' || offer.key === 'service'
          ? 'Fleet sourcing experience may help with ' + product + ' if it extends to lift trucks.'
          : 'Supplier selection experience may help with equipment bids. Confirm that the category includes ' + product + '.')
        : 'Purchasing could explain how to qualify as a supplier for ' + product + '.',
        'Who reviews bids in this category and when is the next review?']
    case 'fleet':
      return [/engineer|maintenance/i.test(entry.title) ? 'Technical Evaluator' : 'Influencer',
        'The fleet team could check ' + offer.topic + ' against equipment records.',
        'Does your team cover forklifts here, and who sets the requirements for ' + product + '?']
    case 'maintenance':
      return ['Technical Evaluator', 'Maintenance could flag service constraints when comparing offers for ' + product + '.',
        'Which technician can check ' + offer.topic + ' for the trucks on site?']
  }
}

function rankResearch(entries, key) {
  if (!Object.hasOwn(offers, key)) throw new Error('Unknown forklift offer')
  const offer = { ...offers[key], key }
  return entries.filter(entry => (entry.kind === 'listed' || entry.kind === 'profile') && offer.order.includes(entry.role))
    .map(entry => {
      const [influence, reason, question] = discovery(entry, offer)
      return { entry, influence, reason, question }
    })
    .sort((a, b) => Number(!!a.entry.checkSite) - Number(!!b.entry.checkSite) ||
      offer.order.indexOf(a.entry.role) - offer.order.indexOf(b.entry.role) ||
      Number(!!b.entry.preferredOffers?.includes(key)) - Number(!!a.entry.preferredOffers?.includes(key)) ||
      Number(b.entry.kind === 'listed') - Number(a.entry.kind === 'listed'))
    .map((pick, index) => ({ ...pick, rank: index + 1 }))
}
if (typeof module !== 'undefined') module.exports = { offers, scenarioFor, rankResearch, prioritizeRoles }
