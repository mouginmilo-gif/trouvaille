import type { Source } from "./types";

const OFFICIAL = /(^|\.)(gov|gouv\.fr|gov\.uk|europa\.eu|who\.int|oecd\.org|nih\.gov|insee\.fr|destatis\.de|census\.gov|ec\.europa\.eu|edu|ac\.uk)$/;
const ESTABLISHED = /(statista|grandviewresearch|mordorintelligence|euromonitor|mckinsey|bain|deloitte|pwc|kantar|nielsen|reuters|bloomberg|ft|lesechos|lemonde|bbc|nytimes|forbes|businessoffashion|fevad|ecommerce-europe|pubmed|mdpi|bmj|nature|amazon|decathlon|fnac|darty|zalando|target|walmart|alibaba|made-in-china|globalsources|faire|etsy|google|youtube|trustpilot)\./;
export const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, "");
export const tierOf = (domain: string): Source["tier"] => (OFFICIAL.test(domain) ? 1 : ESTABLISHED.test(domain + ".") ? 2 : 3);
