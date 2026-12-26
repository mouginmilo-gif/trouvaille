import Link from "next/link";
import { PriceAnatomy } from "@/components/anatomy";
import { btn, Footer, Header } from "@/components/ui";
import { Tag } from "@/components/bits";
import { EXAMPLE as E } from "@/content/example";
import { CRITERIA } from "@/lib/research/scoring";
import { money, pct } from "@/lib/format";

const u = E.financials.model.base.unit;
const STEPS = [
  ["Tell us what you can work with", "Budget, markets, price range, how much complexity you accept. Seven questions, about a minute."],
  ["The engine researches in rounds", "It proposes 15 to 20 products, drops the weak ones, then investigates each survivor: demand, competitors, suppliers, costs, rules. Open questions trigger new searches."],
  ["You get three opportunities, or a warning", "Exactly three products, each with its own report and score. If the numbers do not hold, the report says so."],
];
const REPORT = [
  ["Market and demand", "Market size step by step from a published figure, growth, search trends and seasonality."], ["Competitors", "Prices, positioning, reviews and weaknesses of the brands you would face."],
  ["Customers", "What buyers praise, what they complain about, and how to use it."], ["Suppliers and landed cost", "Manufacturers with links, minimum orders, freight, duty and packaging."],
  ["Unit economics", "Three scenarios and a 12-month projection. Change any assumption and see the result."], ["Marketing, risks and brand", "Channels, ad concepts, regulation, SWOT and a brand concept."],
];
const RULES = [
  ["Every fact carries its quote", "The engine copies the exact words from the source. Software then checks that those words, and the number in them, really appear there. If not, the fact is thrown out."],
  ["Every figure needs a source", "Before publication, each sentence is scanned. A number that comes from neither a cited fact nor our own calculation is deleted."],
  ["Calculations are done by code", "The AI proposes inputs. Margins, break-even points, market sizing and projections are computed, so the arithmetic is right."],
  ["Doubt lowers the score", "Thin or one-sided evidence pulls a score down. It never lifts one."],
];
const FAQ = [
  ["Is this just a chatbot with product ideas?", "No. Recommendations are built from live web research done for your profile. The AI plans searches, reads and compares. It is not allowed to supply figures from memory."],
  ["How long does the research take?", "It depends on the depth of your plan and how quickly sources respond. Research runs in the background: you can close the page and come back."],
  ["Which sources do you use?", "Web search across marketplaces, brand sites, research publishers, forums, trade press and official bodies, plus data services such as Google Trends when the operator has connected them. Each report lists what was reached and what was not."],
  ["What if a figure cannot be found?", "The report says it is not available. If a cost is needed for the calculation, we use a planning value, label it as an assumption, and let you change it."],
  ["Will I succeed if a product scores well?", "Nobody can promise that. A high score means the evidence and the numbers look favourable today. Get supplier quotes and test demand before you commit real money."],
];
const h2 = "text-[30px] sm:text-[36px]";

export default function Landing() {
  return <><Header marketing /><main>
    <section className="wrap grid items-center gap-12 pt-14 pb-20 lg:grid-cols-[1.02fr_1fr] lg:gap-16 lg:pt-24">
      <div>
        <h1 className="text-[42px] leading-[1.06] tracking-[-0.03em] sm:text-[58px]">Discover your next winning <span className="whitespace-nowrap">e-commerce</span> product.</h1>
        <p className="mt-6 max-w-[34rem] text-[19px]">AI-powered market intelligence that identifies the three best product opportunities based on your budget, goals and market.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/start" className={btn("accent", "lg")}>Find my 3 products</Link><a href="#how" className={btn("quiet", "lg")}>Explore how it works</a></div>
        <p className="mt-5 text-[15px]">Already have an idea? <Link href="/start?mode=direct" className="font-semibold text-accent underline underline-offset-3">Research one product</Link></p>
      </div>
      <figure className="card p-5 shadow-[0_18px_50px_-28px_rgba(11,23,48,.35)] sm:p-7">
        <figcaption className="mb-5"><p className="text-[20px] font-semibold text-ink">{pct(u.grossMargin)} gross margin. {money(-u.contribution, "EUR", 0)} lost on every order.</p><p className="mt-1.5 text-[15px]">An acupressure mat at {money(u.priceInclVat, "EUR", 0)}, from our example report. Most product tools stop at the gross margin.</p></figcaption>
        <PriceAnatomy unit={u} currency="EUR" compact />
        <p className="mt-5 border-t border-line pt-4 text-[14px] text-muted">Base-case projection from published prices and ad benchmarks. <Link href="/example#financials" className="text-accent underline underline-offset-3">See each assumption and source</Link></p>
      </figure>
    </section>

    <section id="how" className="scroll-mt-16 border-y border-line bg-mist py-20"><div className="wrap">
      <h2 className={h2}>From your situation to three researched products</h2>
      <ol className="mt-10 grid gap-10 md:grid-cols-3">{STEPS.map(([t, d], i) => <li key={t} className="border-t-2 border-ink pt-5"><span className="num text-[15px] font-semibold text-accent">Step {i + 1}</span><h3 className="mt-2 text-[20px]">{t}</h3><p className="mt-2">{d}</p></li>)}</ol>
    </div></section>

    <section className="wrap grid gap-12 py-24 lg:grid-cols-[1fr_1.35fr]">
      <div><h2 className={h2}>A real report, including the bad news</h2>
        <p className="mt-4">We researched acupressure mats for Europe on 26 December 2026. Demand looks real and the product is simple. The verdict is still negative.</p>
        <p className="mt-4">This example was researched through search excerpts only, so its evidence confidence is {E.score.confidenceLabel.toLowerCase()}. Live reports also open the pages.</p>
        <Link href="/example" className={`${btn("primary", "lg")} mt-7`}>Read the full example</Link></div>
      <div className="card divide-y divide-line">
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6"><div><h3 className="text-[19px]">{E.name}</h3><p className="mt-1 text-[15px]">{E.conclusion.mainReason.text}</p></div><div className="text-right"><div className="num text-[34px] leading-none font-semibold text-ink">{E.score.total}</div><div className="text-[14px] text-muted">out of 100</div></div></div>
        <div className="p-5 sm:p-6"><table className="w-full text-[15px]"><thead className="text-left text-muted"><tr><th className="pb-2 font-medium">Criterion</th><th className="pb-2 text-right font-medium">Rating</th><th className="pb-2 text-right font-medium">Points</th></tr></thead>
          <tbody>{E.score.rows.map((r) => <tr key={r.criterion} className="border-t border-line"><td className="py-2 pr-3">{CRITERIA[r.criterion].label}</td><td className="py-2 text-right">{Math.round(r.raw)}</td><td className="py-2 text-right font-semibold text-ink">{r.points.toFixed(1)} / {r.weight}</td></tr>)}</tbody></table></div>
      </div>
    </section>

    <section className="border-y border-line bg-mist py-20"><div className="wrap">
      <h2 className={`${h2} max-w-2xl`}>What you can decide with it</h2>
      <dl className="mt-10 grid gap-x-12 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{REPORT.map(([t, d]) => <div key={t}><dt className="text-[18px] font-semibold text-ink">{t}</dt><dd className="mt-1.5">{d}</dd></div>)}</dl>
    </div></section>

    <section id="method" className="wrap scroll-mt-16 py-24"><div className="grid gap-12 lg:grid-cols-[1fr_1.6fr]">
      <div><h2 className={h2}>How we keep the AI honest</h2><p className="mt-4">Language models are good at reading and bad at admitting they do not know. So the model never has the last word on a number.</p>
        <ul className="mt-7 space-y-3 text-[15px]"><li><Tag tone="good">Verified</Tag><span className="ml-2">Read directly at the source</span></li><li><Tag tone="warn">Estimated</Tag><span className="ml-2">A third party&apos;s estimate</span></li><li><Tag tone="accent">Projection</Tag><span className="ml-2">Calculated from stated assumptions</span></li></ul></div>
      <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2">{RULES.map(([t, d]) => <div key={t} className="border-t border-line pt-4"><dt className="text-[18px] font-semibold text-ink">{t}</dt><dd className="mt-1.5">{d}</dd></div>)}</dl>
    </div></section>

    <section id="faq" className="wrap max-w-[820px] scroll-mt-16 pb-6"><h2 className={h2}>Questions</h2>
      <div className="mt-8 divide-y divide-line border-y border-line">{FAQ.map(([q, a]) => <details key={q} className="group py-5"><summary className="flex list-none justify-between gap-4 text-[18px] font-semibold text-ink [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="text-muted transition-transform group-open:rotate-45">+</span></summary><p className="mt-3 max-w-2xl">{a}</p></details>)}</div>
    </section>
    <section className="wrap pt-16"><div className="rounded-card bg-ink px-6 py-12 text-center sm:py-16"><h2 className="text-[30px] text-white sm:text-[38px]">Find out before you buy stock.</h2><Link href="/start" className={`${btn("quiet", "lg")} mt-7`}>Find my 3 products</Link></div></section>
  </main><Footer /></>;
}
