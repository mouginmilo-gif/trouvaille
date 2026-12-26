/** Questionnaire answers. Kept free of dependencies because the browser loads this file. */
export const BUDGETS = { under_500: "Under €500", "500_2000": "€500–€2,000", "2000_5000": "€2,000–€5,000", "5000_10000": "€5,000–€10,000", over_10000: "More than €10,000" } as const;
export const MARKETS = { france: "France", europe: "Europe", us: "United States", worldwide: "Worldwide", other: "Other" } as const;
export const MODELS = { dropshipping: "Dropshipping", private_label: "Private label / building my own brand", resale: "Buying and reselling existing products", any: "No preference" } as const;
export const CATEGORIES = { beauty: "Beauty and personal care", home: "Home and lifestyle", sports: "Sports and fitness", tech: "Technology and accessories", pets: "Pet products", fashion: "Fashion and accessories", health: "Health and wellness", any: "No preference" } as const;
export const PRICES = { under_25: "Under €25", "25_50": "€25–€50", "50_100": "€50–€100", "100_150": "€100–€150", over_150: "More than €150", any: "No preference" } as const;
export const OBJECTIVES = { quick_revenue: "Generate revenue quickly", profitability: "Maximize profitability", brand: "Build a long-term brand", scalable: "Develop a scalable business" } as const;
export const COMPLEXITY = { simple: "Very simple products only", moderate: "Moderate complexity", any: "No particular limitation" } as const;

