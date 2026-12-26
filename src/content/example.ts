/**
 * A real analysis, researched by hand through live web search on 26 December 2026.
 * Pages were not opened, so every source is marked "excerpt" and `quote` is the search engine's wording.
 * The figures below are calculated by the same code as live reports, and tests/example.test.ts runs the same publication gate.
 */
import { buildModel, type Assumption, type Assumptions } from "@/lib/research/finance";
import { sizeMarket } from "@/lib/research/market";
import { buildScore, type Rating } from "@/lib/research/scoring";
import { QUESTIONS, type Claim, type Competitor, type Fact, type ProductReport, type Source, type Topic } from "@/lib/research/types";
import { tierOf, domainOf } from "@/lib/research/ledger-tiers";

const DAY = "2026-12-26T12:00:00.000Z", USD = 1 / 1.0695;
const src = (key: string, url: string, title: string, publishedAt: string | null = null): Source => ({ key, url, title, domain: domainOf(url), publishedAt, retrievedAt: DAY, tier: tierOf(domainOf(url)), access: "excerpt", via: "Web search" });
const sources: Source[] = [
  src("S1", "https://growthmarketreports.com/report/acupressure-mat-market", "Acupressure Mat Market Size, Share & Growth Analysis, 2026-2034"),
  src("S2", "https://secure.smore.com/n/sucj8d-partial-massage-mat-market", "Partial Massage Mat Market"),
  src("S3", "https://shaktimat.de/a/l/en/pages/produktvergleich", "Shakti Mat: Which mat suits you?"),
  src("S4", "https://ca.trustpilot.com/review/shaktimat.de", "Trustpilot reviews of shaktimat.de"),
  src("S5", "https://pranamat.com/eshop/massage-set-mat-and-pillow-hemp/greenergy", "Pranamat ECO massage set, mat and pillow"),
  src("S6", "https://uk.trustpilot.com/review/pranamateco.com", "Trustpilot reviews of pranamateco.com"),
  src("S7", "https://www.cultbeauty.com/p/bed-of-nails-acupressure-mat/13316119/?variation=13316120", "Bed of Nails Acupressure Mat, Cult Beauty"),
  src("S8", "https://www.cultbeauty.com/p/bed-of-nails-eco-mat/13309586/?rctxt=fbt", "Bed of Nails ECO Mat, Cult Beauty"),
  src("S9", "https://www.quelmatelas.fr/tapis-acupression-avis", "Tapis d'acupression : avis"),
  src("S10", "https://www.tlc.com/stuff-we-love/ProsourceFit-acupressure-mat-trial-honest-review", "I Tried Out This Best-Selling Acupressure Mat for a Week"),
  src("S11", "https://www.neozone.org/tests/bien-etre-le-champ-de-fleur-par-bioloka", "Le Champ de Fleur par Bioloka"),
  src("S12", "https://explodingtopics.com/topic/acupressure-mat", "Exploding Topics: Acupressure Mat"),
  src("S13", "https://www.asinsight.com/report/US/acupressure-mats", "Best Selling Acupressure Mats, Amazon US", "2026-07-11"),
  src("S14", "https://salehoo.com/trends/acupressure-mat", "Acupressure Mat Market Trends"),
  src("S15", "https://www.aol.com/entertainment/tiktok-loves-acupressure-mats-relaxation-175346915.html", "TikTok loves acupressure mats for relaxation"),
  src("S16", "https://www.triplewhale.com/blog/facebook-ads-benchmarks?lang=en-us", "Facebook ads benchmarks"),
  src("S17", "https://mhigrowthengine.com/blog/meta-ads-health-wellness-benchmarks-2026/", "Meta Ads Benchmarks for Health and Wellness Brands 2026"),
  src("S18", "https://www.made-in-china.com/products-search/hot-china-products/Wholesale_Acupressure_Mat.html", "Wholesale Acupressure Mat Manufacturers & Suppliers"),
  src("S19", "https://www.shippypro.com/blog/fr/envoyer-un-colis-prix-et-tarifs-2026-des-transporteurs-en-france?hs_amp=true", "Envoyer un colis : prix et tarifs 2026 des transporteurs en France"),
  src("S20", "https://info.returnless.com/return-benchmark-2025", "Return Benchmark 2025"),
  src("S21", "https://www.trackingmore.com/blog/ecommerce-returns-benchmark", "Ecommerce returns benchmark"),
  src("S22", "https://bestreviews.com/best-acupressure-mats", "Best acupressure mats"),
  src("S23", "https://t3.com/reviews/core-balance-acupressure-mat", "Core Balance Acupressure Mat review"),
  src("S24", "https://www.staples.com/product_24623394", "ProsourceFit Acupressure Mat and Pillow Set, Staples"),
  src("S25", "https://www.healthline.com/health/acupressure-mat", "Acupressure mats: benefits and risks"),
  src("S26", "https://www.mdpi.com/2076-3417/11/11/5211/xml", "Acupressure mat and exercise in chronic low back pain: randomised trial"),
  src("S27", "https://researchportal.scu.edu.au/esploro/outputs/journalArticle/Effects-of-a-mechanical-acupressure-needle/991013035757702368", "Effects of a mechanical needle stimulation pad"),
  src("S28", "https://cms.law/en/deu/legal-updates/preventive-healthcare-wellness-tool-or-medical-device", "Preventive healthcare: wellness tool or medical device?"),
  src("S29", "https://eur-lex.europa.eu/eli/reg_impl/2013/616/oj/eng", "Commission Implementing Regulation (EU) No 616/2013"),
];
let n = 0;
const f = (sourceKey: string, topic: Topic, statement: string, quote: string, value: number | null = null, unit: string | null = null, estimated = false, geography: string | null = null, period: string | null = null): Fact => ({
  key: `F${++n}`, sourceKey, candidate: "example", topic, statement, quote, value, unit, period, geography, status: estimated ? "estimated" : "verified",
  ...(unit === "USD" && value !== null ? { converted: { value: Math.round(value * USD * 100) / 100, currency: "EUR", rate: USD, rateDate: "2026-12-24" } } : {}),
});
const F = {
  market: f("S1", "market", "One publisher values the acupressure mat market at USD 688.4 million in 2025.", "The Acupressure Mat market was valued at USD 688.4 Million in 2025", 688_400_000, "USD", true, "World", "2025"),
  forecast: f("S1", "market", "The same publisher projects USD 1,283.6 million by 2034, a CAGR of 7.1%.", "is projected to reach USD 1283.6 Million by 2034, a CAGR of 7.1%", 7.1, "%", true, "World", "2026–2034"),
  rival: f("S2", "market", "Another publisher puts acupressure mats at only USD 145.8 million, about 42.6% of partial massage mats.", "Acupressure Mats generated USD 145.8 Million and held approximately 42.6% of global share", 145_800_000, "USD", true, "World", "2025"),
  shaktiPrice: f("S3", "competition", "Shakti Mat lists a mat at €69.99 on its German shop.", "Shakti Mat Angebot€69.99", 69.99, "EUR", false, "Germany"),
  shaktiTrust: f("S4", "customers", "Shakti Mat's German shop has a TrustScore of 2.5 out of 5 from 38 reviews.", "TrustScore 2.5 out of 5 from 38 reviews", 2.5, "score", false, "Germany"),
  pranaPrice: f("S5", "competition", "Pranamat ECO's mat and pillow set had a 30-day lowest price of $315.", "the lowest price of the product in the period of 30 days: $315", 315, "USD"),
  pranaCustoms: f("S6", "customers", "A UK buyer paid nearly £300 for a Pranamat mat and pillow, including £70 in customs charges.", "my mat (mat and a pillow) ended up costing me nearly 300£ after paying 70£ to customs", 300, "GBP", false, "United Kingdom"),
  bonPrice: f("S7", "competition", "Bed of Nails sells its mat at €57.40, down from a recommended €82.00.", "Recommended Retail Price: 82.00€ Current price: 57.40€", 57.4, "EUR"),
  bonEco: f("S8", "competition", "The Bed of Nails ECO mat sells at €93.60, down from a recommended €117.00.", "Recommended Retail Price: 117.00€ Current price: 93.60€", 93.6, "EUR"),
  mysa: f("S9", "pricing", "A French review site lists the Mysa mat at about €45 and recommends it for beginners.", "un tapis Mysa à environ 45 € qu'il juge bon pour les débutants", 45, "EUR", false, "France"),
  prosource: f("S10", "competition", "The viral ProsourceFit mat costs only $29.99.", "the viral ProsourceFit acupressure mat, that's only $29.99", 29.99, "USD", false, "United States"),
  bioloka: f("S11", "pricing", "A French test puts Bioloka's Champ de Fleurs mat at around €100.", "situe le modèle autour de 100 €", 100, "EUR", false, "France"),
  volume: f("S12", "demand", "Exploding Topics reports a search volume of 40.5K for acupressure mat, up 114%.", "it currently has a search volume of 40.5K with a growth of +114%", 40_500, "searches", true, null, "Period not stated"),
  amazon: f("S13", "demand", "Amazon US received about 4,142 searches for acupressure mats in one week of July 2026.", "During the week of 2026-07-05 to 2026-07-11, the Amazon USweekly search volume for \"acupressure mats\" was approximately 4,142 searches.", 4142, "searches", true, "United States", "July 2026"),
  season: f("S14", "demand", "One vendor-oriented source names December as the peak month.", "Seasonal Peak month: December", null, null, true),
  tiktok: f("S15", "marketing", "A single video by the brand WTHN about its mat passed 1.2 million views on TikTok.", "it currently has over 1.2 million views", 1_200_000, "views"),
  cpa: f("S16", "marketing", "Triple Whale's median Meta cost per acquisition in health and wellness is $40.53, up 8.95% in a year.", "health and wellness median CPA at $40.53, up 8.95% year over year", 40.53, "USD", true),
  cpaDtc: f("S17", "marketing", "A panel of 17 direct-to-consumer health and wellness brands paid a median $59.44 per purchase on Meta.", "17 DTC brands ... a median of $59.44 per purchase over the 12 months to 28 October 2026", 59.44, "USD", true, null, "12 months to October 2026"),
  factoryLow: f("S18", "suppliers", "Qinghe Chunol lists a mat and pillow set at US$6.50 to US$8.50 with a 50-set minimum.", "US$6.50-8.50 per set with a 50-set minimum order", 8.5, "USD", false, "Hebei, China"),
  parcel: f("S19", "suppliers", "Mondial Relay's published price for a 2 kg parcel to a pickup point in France is €7.99.", "7,99 € pour 2 kg en point relais", 7.99, "EUR", false, "France", "From June 2026"),
  returnsAll: f("S20", "regulation", "European webshops average a 23.5% return rate across all categories.", "puts the average return rate at 23.5%, with average return shipping at €5.39", 23.5, "%", true, "Europe", "2025"),
  returnsHealth: f("S21", "regulation", "Older 2022 data puts health and wellness returns at about 4.2%.", "health and wellness at about 4.2%", 4.2, "%", true, null, "2022"),
  glue: f("S22", "customers", "BestReviews warns that cheap mats have spikes attached with glue.", "cheap acupressure mats have spikes that are attached with glue"),
  quality: f("S23", "customers", "T3 found that the bag and cotton of the Core Balance mat feel very low quality.", "the bag and cotton material of the mat feels very low quality"),
  wash: f("S24", "customers", "The ProsourceFit set must be hand washed and drip dried.", "hand wash cotton cover and drip dry, do not machine wash"),
  health: f("S25", "regulation", "Healthline says the spikes can cause pain for several minutes and advises against use with thin skin, diabetes or reduced circulation.", "the spikes can cause discomfort or pain for several minutes before they start to warm up to the body"),
  trial: f("S26", "regulation", "A randomised trial of 44 patients with chronic low back pain found added benefit from using a mat alongside exercise.", "A randomized trial of 44 patients with chronic low back pain added a commercial mat to exercise therapy", 44, "patients"),
  adverse: f("S27", "regulation", "In another study, nearly 10% of participants had adverse reactions that discouraged further use.", "nearly 10% of participants reported adverse reactions discouraging them from further use", 10, "%"),
  mdr: f("S28", "regulation", "Calling a product a wellness tool does not protect the seller if it is clearly designed to treat disease.", "the manufacturer runs the risk of public authorities or courts correcting the subjective intended purpose", null, null, false, "European Union"),
  customs: f("S29", "regulation", "An EU regulation classed a massage article without moving parts under customs code 9019 10 90.", "classed an article under CN code 9019 10 90 as a massage apparatus. The regulation says the absence of moving parts does not rule out that classification", null, null, false, "European Union"),
};
const c = (text: string, ...facts: Fact[]): Claim => ({ text, factIds: facts.map((x) => x.key) });
const guess = (conservative: number, base: number, optimistic: number, rationale: string): Assumption => ({ conservative, base, optimistic, basis: "assumption", factIds: [], rationale });
const cited = (conservative: number, base: number, optimistic: number, rationale: string, ...facts: Fact[]): Assumption => ({ conservative, base, optimistic, basis: "evidence", factIds: facts.map((x) => x.key), rationale });

const assumptions: Assumptions = {
  sellingPrice: cited(59, 69, 79, "Sits beside the established mid-market brands, below eco and premium sets.", F.shaktiPrice, F.bonPrice, F.bonEco),
  factoryCost: cited(10, 7.95, 6.08, "The listed range for a mat and pillow set, converted at the ECB rate. The conservative case allows for a better fabric.", F.factoryLow),
  inboundFreight: guess(5, 3.5, 2.5, "No freight quote was found. A mat and pillow set is bulky, so this must be quoted before ordering."),
  dutyRate: guess(0.04, 0.02, 0, "The customs code is known, but no accessible source gave the EU rate. Check it in the TARIC database."),
  qualityControl: guess(0.8, 0.5, 0.3, "Planning value for sample checks and one pre-shipment inspection."),
  packaging: guess(2, 1.5, 1, "Planning value for a printed carton and carry bag."),
  storage: guess(1.2, 0.8, 0.5, "Planning value for about two months in a fulfilment centre."),
  fulfilment: guess(3.8, 3, 2.5, "Planning value for picking and packing one bulky item."),
  outboundShipping: cited(9, 6.66, 5.5, "The public pickup-point price for 2 kg, less 20% French VAT. A business contract may be cheaper.", F.parcel),
  paymentRate: guess(0.02, 0.015, 0.015, "Typical European card pricing."),
  paymentFixed: guess(0.25, 0.25, 0.25, "Typical European card pricing."),
  returnRate: cited(0.235, 0.1, 0.05, "Between the European average for all categories and an older figure for health and wellness.", F.returnsAll, F.returnsHealth),
  returnHandling: guess(8.5, 7, 6, "A return parcel plus inspection."),
  resaleableShare: guess(0.3, 0.5, 0.7, "Used textiles are often not resaleable as new."),
  cac: cited(55.58, 37.9, 24, "Base: the median Meta cost in health and wellness. Conservative: a panel of independent brands. Optimistic assumes strong organic video.", F.cpa, F.cpaDtc),
  monthlyFixedCosts: guess(250, 180, 120, "Shop platform, apps and accounting."),
  firstMonthOrders: guess(15, 25, 40, "Affordable for a budget of up to €5,000."),
  monthlyGrowth: guess(0.03, 0.08, 0.15, "Planning value."),
  minimumOrder: guess(200, 100, 50, "The listing starts at 50 sets. A custom label usually needs more."),
  setupCosts: guess(1200, 800, 500, "Samples, photos, trademark filing and shop design."),
};
const VAT = 0.21, model = buildModel(assumptions, VAT);

const ratings: Rating[] = ([
  ["demand", "Search interest", 7, "Search interest is reported as rising sharply, though the period is not stated.", F.volume, F.amazon],
  ["demand", "Proof of purchase", 7, "Many brands sell at very different prices, and Amazon buyers search for the product every week.", F.amazon, F.shaktiPrice, F.pranaPrice],
  ["demand", "Durability of the trend", 6, "Forecasts are positive, but publishers disagree widely about the size of the market.", F.forecast, F.rival],
  ["competition", "Room between competitors", 4, "Well-known brands cover the low, middle and high price bands.", F.prosource, F.bonPrice, F.bonEco, F.pranaPrice],
  ["competition", "Weaknesses to exploit", 7, "Reviews point to glued spikes, poor fabric, awkward washing and weak service.", F.glue, F.quality, F.wash, F.shaktiTrust],
  ["competition", "Barrier for new entrants", 4, "Ready-made sets are available to anyone in small quantities.", F.factoryLow],
  ["simplicity", "Product and logistics", 7, "One size, no electronics and a small minimum order, but bulky to ship.", F.factoryLow, F.parcel],
  ["simplicity", "Regulatory load", 5, "Simple as a wellness product, risky as soon as pain relief is promised.", F.mdr, F.adverse, F.health],
  ["acquisition", "Visual appeal", 8, "The spikes stop the scroll, and at least one brand video reached a large audience.", F.tiktok],
  ["acquisition", "Paid acquisition cost", 3, "Published costs per purchase are high next to the price of a single mat.", F.cpa, F.cpaDtc],
  ["scalability", "Range extension", 6, "Pillows, foot mats and travel sizes already sell alongside mats.", F.pranaPrice, F.bonEco],
  ["scalability", "Repeat purchase", 3, "A mat is a durable, one-time purchase. No repeat data was found."],
] as [string, string, number, string, ...Fact[]][]).map(([criterion, factor, rating, rationale, ...facts]) => ({ criterion, factor, rating, rationale, factIds: facts.map((x) => x.key) }));

const facts = Object.values(F);
const score = buildScore({ ratings, assumptions, model, budgetMax: 5000, facts: new Map(facts.map((x) => [x.key, x])), sources: new Map(sources.map((s) => [s.key, s])) });
const rival = (name: string, fact: Fact, price: number, rest: Partial<Competitor>, ...more: Fact[]): Competitor => ({ name, price, website: null, country: null, positioning: null, features: null, differentiators: null, marketing: null, channels: null, reviews: null, strengths: null, weaknesses: null, ...rest, factIds: [fact, ...more].map((x) => x.key) });
const prices = [28.04, 45, 57.4, 69.99, 93.6, 100, 294.53];
const none: Claim = { text: "", factIds: [] };

export const EXAMPLE_META = { facts: Object.fromEntries(facts.map((x) => [x.key, x])) as Record<string, Fact> };
export const EXAMPLE: ProductReport = {
  name: "Acupressure mat and pillow set", tagline: "A spiked relaxation mat that films well, sells in every price band, and is expensive to advertise.",
  image: null, category: "Health and wellness", region: "Europe", currency: "EUR", researchedAt: DAY,
  overview: {
    description: c("A foam mat and neck pillow covered in small plastic spikes. The user lies on it to relax. It has no electronics."),
    problem: c("Buyers want to unwind and ease muscle tension at home without paying for a massage."),
    useCases: [c("Winding down before sleep."), c("Relaxing back and shoulders after desk work or sport."), c("Standing on the mat to stimulate the feet.")],
    targetCustomer: c("Adults who already spend on yoga, sleep or recovery products. This is our reading of how the brands present themselves, not survey data."),
    secondarySegments: [c("Gift buyers: one source names December as the peak month.", F.season), c("Runners and gym users looking for recovery tools.")],
    positioning: c("Mid-market, built around durability and easy care, because those are the faults reviewers name most.", F.glue, F.wash),
    differentiation: [c("A cover that zips off and goes in the washing machine. A leading set is hand wash only.", F.wash), c("Moulded spikes instead of glued ones.", F.glue), c("A thin cotton layer for the first sessions, since the start can hurt.", F.health)],
    variations: [c("Beginner, medium and strong spike patterns."), c("Travel size and foot mat.")],
  },
  market: {
    sizing: sizeMarket({
      baseLabel: "World acupressure mat market, 2025", baseValue: F.rival.converted!.value, baseFactIds: [F.rival.key], year: "2025", toTam: [],
      toSam: [{ label: "Europe", factor: 0.25, basis: "assumption", factIds: [], rationale: "No accessible source gave a regional split. A quarter is a planning value." }, { label: "Sold online, €45–€100", factor: 0.35, basis: "assumption", factIds: [], rationale: "Covers the price band where independent brands sell. Planning value." }],
      toSom: [{ label: "One new brand within three years", factor: 0.01, basis: "assumption", factIds: [], rationale: "Modest share for a budget of up to €5,000." }],
      cagr: { value: 7.1, factIds: [F.forecast.key] },
      corroboration: "The two published estimates differ by a factor of more than four. We start from the lower one.",
    }),
    current: c("Estimates conflict: USD 688.4 million from one publisher, USD 145.8 million from another. Treat the size as uncertain.", F.market, F.rival),
    history: [], forecast: [c("One publisher projects growth of 7.1% a year to 2034. No second source confirms it.", F.forecast)], geography: [], attractiveCountries: [],
    maturity: c("Established but still growing: several brands have clear positions, and prices run from about €28 to almost €295.", F.prosource, F.pranaPrice), penetration: none, growth: "growing",
  },
  demand: {
    trend: "growing",
    seasonality: c("Probably strongest in December, according to one vendor-oriented source. We could not check this against Google Trends.", F.season),
    horizon: c("More than a fad: named brands cover several price bands. The latest rise may still owe a lot to social media.", F.tiktok, F.bonPrice, F.shaktiPrice),
    findings: [c("Search volume is reported at 40.5K, up 114%, but the source does not state the period.", F.volume), c("On Amazon US, buyers searched for the product about 4,142 times in one July week.", F.amazon)],
    motivations: [c("Relaxation and sleep."), c("Relief of back and neck tension. A small trial supports a benefit alongside exercise.", F.trial)],
    unmetNeeds: [c("A cover that is easy to wash.", F.wash), c("Spikes that stay on.", F.glue), c("A gentler start for new users.", F.health)],
    purchaseEvidence: [c("Weekly searches on Amazon show intent to buy, not just curiosity.", F.amazon), c("Buyers accept very high prices from Pranamat, whose set costs $315.", F.pranaPrice)],
    searchIntent: none, relatedKeywords: ["acupressure mat", "tapis d'acupression", "champ de fleurs", "Akupressurmatte", "shakti mat"], series: [],
  },
  competitors: {
    list: [
      rival("ProsourceFit", F.prosource, 28.04, { country: "United States", positioning: "Low-cost bestseller", reviews: "Described as viral", weaknesses: "Hand wash only", channels: "Marketplaces and retailers" }, F.wash),
      rival("Mysa", F.mysa, 45, { positioning: "Entry level", strengths: "Recommended for beginners" }),
      rival("Bed of Nails", F.bonPrice, 57.4, { website: "https://www.bedofnails.org/", positioning: "Design-led, sold by beauty retailers", channels: "Beauty retailers", weaknesses: "Often discounted" }),
      rival("Shakti Mat", F.shaktiPrice, 69.99, { website: "https://shaktimat.de/", country: "Germany", positioning: "The original, several intensities", reviews: "2.5 out of 5 from 38 Trustpilot reviews", weaknesses: "Poor service ratings" }, F.shaktiTrust),
      rival("Bed of Nails ECO", F.bonEco, 93.6, { positioning: "Natural materials", features: "Eco version of the core mat" }),
      rival("Bioloka Champ de Fleurs", F.bioloka, 100, { country: "France", positioning: "French premium, natural look" }),
      rival("Pranamat ECO", F.pranaPrice, 294.53, { website: "https://pranamat.com/", positioning: "Luxury set", weaknesses: "Customs charges surprise UK buyers" }, F.pranaCustoms),
    ],
    intensity: "high", saturation: c("Every price band already has a recognised brand.", F.prosource, F.bonPrice, F.bonEco, F.pranaPrice),
    dominant: c("No accessible source gave market shares, so we cannot name a leader."),
    barriers: [c("Low for product: ready-made sets are available from 50 units.", F.factoryLow), c("High for attention: a purchase through Meta ads costs a median of $40.53 in this category.", F.cpa)],
    gaps: [c("A mid-priced mat with a machine-washable cover.", F.wash), c("Dependable service: Shakti's German shop scores 2.5 out of 5.", F.shaktiTrust)],
  },
  customers: {
    primary: c("People buying for relaxation and tension relief at home."), secondary: c("Gift buyers near the end of the year.", F.season), ageGroups: none,
    purchasingPower: c("Wide: accepted prices run from $29.99 to $315.", F.prosource, F.pranaPrice), habits: none,
    motivations: [c("Relaxing without booking a massage."), c("Sleeping better.")],
    frustrations: [c("The first minutes can hurt.", F.health), c("Glued spikes come loose on cheap mats.", F.glue), c("Fabric and bag feel cheap.", F.quality), c("Hand washing is inconvenient.", F.wash)],
    priceSensitivity: c("Mixed. Frequent discounts on Bed of Nails, from €82.00 to €57.40, suggest that mid-market buyers wait for offers.", F.bonPrice),
    frequency: c("Likely a one-time purchase. No repeat-purchase data was found."),
    decisionFactors: [c("Comfort for beginners.", F.mysa), c("Build quality.", F.quality, F.glue), c("Trust in the seller.", F.shaktiTrust)],
    reviewInsights: [c("Unexpected import costs turn a premium purchase sour: one buyer paid 70£ in customs.", F.pranaCustoms)],
    howToUse: [c("Ship from inside the EU and say so."), c("Show the cover going into a washing machine."), c("Include a guide for the first week.")],
  },
  pricing: {
    observed: { low: Math.min(...prices), high: Math.max(...prices), average: prices.reduce((a, b) => a + b, 0) / prices.length, count: prices.length }, recommended: 69, strategy: "mid-market",
    why: c("€69 matches the known mid-market brands. Going lower makes the acquisition cost impossible to recover.", F.shaktiPrice, F.cpa),
    bundles: [c("Mat, pillow and foot mat as one set. A larger basket is the only way we see to absorb the advertising cost.", F.cpa)],
    upsells: [c("Second cover."), c("Gift packaging in December.", F.season)], crossSells: [c("Foot mat."), c("Eye pillow.")],
    sensitivity: c("Budget sets sell at $29.99, so a mid-market price needs a visible quality difference.", F.prosource),
  },
  suppliers: {
    list: [{ name: "Qinghe Chunol Medical Device Co., Ltd.", location: "Hebei, China", url: "https://www.made-in-china.com/products-search/hot-china-products/Wholesale_Acupressure_Mat.html", unitPrice: "US$6.50–8.50 per set", moq: "50 sets", customisation: null, reliability: "Listing not checked with the supplier", factIds: [F.factoryLow.key] }],
    packaging: none, shipping: c("A 2 kg parcel to a French pickup point costs €7.99 at public rates.", F.parcel),
    duties: c("Likely customs code 9019 10 90, as massage apparatus. The duty rate still needs checking.", F.customs), storage: none, fulfilment: none,
    qualityControl: c("Test spike attachment and wash resistance on samples: both are known faults.", F.glue, F.wash),
    landedCostNote: c("The listed price of up to US$8.50 is not the final cost. With freight, duty and inspection, we calculate €12.18 per set, before packaging.", F.factoryLow),
  },
  financials: { assumptions, model, vatNote: "21% VAT is assumed: a typical EU standard rate. Actual rates vary by country (17–27% in the EU)." },
  marketing: {
    channels: [
      { name: "Organic TikTok", fit: "high", reason: c("Very visual, and one brand video passed 1.2 million views.", F.tiktok) },
      { name: "UGC", fit: "high", reason: c("First-time reactions are cheap to film and hard to fake.") },
      { name: "Influencers", fit: "medium", reason: c("Yoga and recovery creators fit well. No cost data was found.") },
      { name: "SEO", fit: "medium", reason: c("People search for the product by name, but review sites already rank for it.", F.volume) },
      { name: "Google Shopping", fit: "medium", reason: c("Captures buyers who already want a mat, in direct price comparison with budget sets.", F.prosource) },
      { name: "Affiliates", fit: "medium", reason: c("Many review sites already cover the category.") },
      { name: "TikTok Ads", fit: "medium", reason: c("Suited to the format. No reliable cost benchmark was found.") },
      { name: "Meta Ads", fit: "low", reason: c("The median cost per purchase of $40.53 is more than a single €69 mat can carry.", F.cpa) },
    ],
    angles: [c("The first five minutes: honest about the discomfort, then the calm.", F.health), c("The mat you can actually wash.", F.wash)],
    concepts: [{ title: "Minute by minute", hook: "Everyone hates minute one.", script: "A single shot of a first-time user, with a timer on screen and no music. The face goes from wince to calm." }, { title: "The pull test", hook: "Most spikes come off. Watch.", script: "Pull a spike on a glued mat, then on ours. Finish with the cover going into the machine." }, { title: "Desk to floor", hook: "Laptop closed. Phone in the other room.", script: "An evening routine filmed from above, ending on the mat. No health promise." }],
    demonstrations: [c("Close-up of spikes against skin."), c("Lifting a spike to show that it holds.")],
    objections: [{ objection: "Does it hurt?", response: "Yes, at first. Start with a T-shirt on and a few minutes." }, { objection: "Is it just a gimmick?", response: "It is a relaxation product. We do not promise to treat any condition." }],
    sellingPoints: [c("Machine-washable cover."), c("Fixed spikes."), c("Shipped from the EU, with no customs surprise.", F.pranaCustoms)],
    cacBenchmarks: [c("Median in health and wellness on Meta: $40.53.", F.cpa), c("Median across 17 independent brands: $59.44.", F.cpaDtc)],
    visual: c("Excellent. The product is understood in one second without sound.", F.tiktok),
  },
  risks: {
    list: [
      { category: "Advertising cost", severity: "high", description: c("Benchmarks of $40.53 to $59.44 per purchase exceed what one mat earns before ads.", F.cpa, F.cpaDtc), mitigation: "Prove organic video demand before ordering stock." },
      { category: "Health claims", severity: "high", description: c("Promising pain relief can turn a wellness item into a medical device in the eyes of regulators.", F.mdr), mitigation: "Sell relaxation only. Have a specialist review the shop and the ads." },
      { category: "User safety", severity: "medium", description: c("In one study nearly 10% of participants reacted badly enough to stop. Some conditions rule out use.", F.adverse, F.health), mitigation: "Clear warnings, a beginner layer and liability insurance." },
      { category: "Saturation", severity: "medium", description: c("The cheapest mats sell for $29.99.", F.prosource), mitigation: "Compete on washability and service, not price." },
      { category: "Returns", severity: "medium", description: c("European shops average 23.5% returns across categories. No figure for mats was found.", F.returnsAll), mitigation: "Set expectations about the first sessions before purchase." },
    ],
    certifications: [c("No accessible source addressed certification of acupressure mats directly. Whether the medical device rules apply depends on the claims made.", F.mdr)],
    dealBreakers: [c("Paid advertising alone does not work at this price: each order loses money in the base case.", F.cpa)],
  },
  swot: {
    strengths: [c("Stops the scroll on video.", F.tiktok), c("Simple product with a small first order.", F.factoryLow)], weaknesses: [c("One-time purchase with a small basket."), c("Bulky for its price.", F.parcel)],
    opportunities: [c("Fix the faults reviewers repeat.", F.glue, F.wash, F.quality), c("Year-end gifts.", F.season)], threats: [c("Budget sets at $29.99.", F.prosource), c("Rising ad costs, up 8.95% in a year.", F.cpa), c("Regulators and health claims.", F.mdr)],
  },
  brand: {
    failures: [c("Glued spikes.", F.glue), c("Cheap-feeling fabric.", F.quality), c("Hand-wash covers.", F.wash)], improvements: [c("Removable, machine-washable cover."), c("Moulded spikes."), c("A guided first week.")],
    underserved: [c("Beginners put off by the pain.", F.health)], extensions: [c("Foot mat."), c("Travel mat."), c("Replacement covers.")], loyalty: [c("Replacement covers and a referral gift are the only natural reasons to come back.")],
    longTerm: c("Possible as part of a wider home-recovery range. Weak as a single-product brand, because buyers rarely need a second mat."),
    concept: { name: "Minute Six", positioning: "The mat for people who gave up on the first one.", customer: "Stressed desk workers trying acupressure for the first time.", differentiation: "Washable cover, fixed spikes and a beginner layer.", pricing: "Mid-market set, with a larger bundle as the main offer." },
  },
  conclusion: {
    verdict: "avoid",
    summary: c("Demand looks real and the product is simple, but the numbers do not work for a small budget. At the median Meta cost per purchase, a €69 set loses about €12 on every order despite a gross margin of about 75%. We would only revisit it with proven organic reach or a much larger basket.", F.cpa),
    mainReason: c("Real demand, but the median cost of a customer is higher than what one mat earns.", F.cpa),
    answers: [
      c("Partly. Demand exists, but advertising takes more than the margin.", F.cpa), c("Probably. One publisher projects 7.1% a year, and nobody confirms it.", F.forecast),
      c("Yes for interest, less so for Europe: the best purchase signal we found is from Amazon US.", F.amazon), c("Hard. Known brands hold every price band.", F.prosource, F.bonPrice, F.pranaPrice),
      c("Not after advertising. Gross margin is about 75%, but the contribution is negative in the base case."), c("Mostly. It is one bulky item with no electronics, and health claims need care.", F.mdr),
      c("About €10,100 in the base case, mostly to cover first-year losses. That is twice this profile's budget limit."), c("Acquisition cost, health claims and cheap rivals.", F.cpa, F.mdr, F.prosource),
      c("A loss in the base case. Profit requires an acquisition cost below about €26 per order."), c("No, not at €69 with paid ads and this budget."),
    ].map((answer, i) => ({ question: QUESTIONS[i], answer })),
  },
  score, sources, facts,
  coverage: [
    { name: "Web search", status: "used", note: "Read as search excerpts. Pages were not opened." }, { name: "Trustpilot", status: "used", note: "Through web search" }, { name: "Made-in-China", status: "used", note: "Through web search" },
    { name: "Google Trends", status: "unavailable", note: "Not connected for this example" }, { name: "Google search volumes", status: "unavailable", note: "Not connected for this example" }, { name: "Reddit", status: "no_data", note: "Search returned no threads" }, { name: "Meta Ad Library", status: "no_data", note: "Not consulted" },
  ],
  audit: { sourcesRead: sources.length, factsKept: facts.length, factsRejected: 0, claimsRemoved: 0, unanswered: ["EU duty rate for customs code 9019 10 90", "Sea or rail freight per set", "Monthly search volume in European countries", "Return rate for acupressure mats", "Market shares by brand", "Regional split of the market"] },
};
