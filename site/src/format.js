// Formatting and data helpers shared by the server render and the browser.
export const TIER = [15, 25];
export const CURRENCIES = ['orig', 'USD', 'CNY', 'EUR'];

export function money(v, cur, lang) {
  const whole = Math.abs(v - Math.round(v)) < 0.005;
  return new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : 'en-US', {
    style: 'currency',
    currency: cur,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(v);
}

export const symbol = (cur, lang) =>
  new Intl.NumberFormat(lang === 'zh' ? 'zh-CN' : 'en-US', { style: 'currency', currency: cur, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0)
    .find((p) => p.type === 'currency')?.value || cur;

export const pick = (o, lang) => (o ? o[lang] : '');
export const pname = (p, lang) => (lang === 'zh' ? p.product_name_zh : p.product_name);
export const planName = (p, lang) => (lang === 'zh' ? p.plan_name_zh : p.plan_name);
export const vname = (p, lang) => (lang === 'zh' ? p.vendor_name_zh : p.vendor_name);

// Amount shown for a plan's main price row in the chosen display currency.
// Returns { kind: 'num'|'free'|'none'|'unv', value, cur, approx, orig }.
export function amount(plan, field, display) {
  const r = plan.prices[0];
  if (!r) return plan.free ? { kind: 'free' } : { kind: 'unv' };
  const v = r[field];
  if (v === 'unverified') return { kind: 'unv' };
  if (v === null || v === undefined) return { kind: 'none' };
  if (v === 0) return { kind: 'free' };
  if (display === 'orig' || display === r.currency) return { kind: 'num', value: v, cur: r.currency, approx: false };
  const c = r.converted[display]?.[field];
  if (typeof c !== 'number') return { kind: 'num', value: v, cur: r.currency, approx: false };
  return { kind: 'num', value: c, cur: display, approx: true, orig: { value: v, cur: r.currency } };
}

export function host(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export function tierPlans(plans) {
  const inTier = plans.filter(
    (p) => p.audience === 'individual' && typeof p.monthly_usd_equiv === 'number' && p.monthly_usd_equiv >= TIER[0] && p.monthly_usd_equiv <= TIER[1],
  );
  // One subscription listed under a chat and a coding product (ChatGPT Plus and Codex) is one row.
  const twin = (p) => inTier.find((q) => q !== p && q.vendor === p.vendor && q.plan === p.plan && q.monthly_usd_equiv === p.monthly_usd_equiv && q.category !== p.category);
  return inTier
    .filter((p) => !(p.category === 'coding' && twin(p)))
    .map((p) => ({ ...p, twin: twin(p) || null }))
    .sort((a, b) => (a.category === b.category ? 0 : a.category === 'chat' ? -1 : 1));
}

// The page needs only part of plans.json; this keeps the embedded copy small.
export function slim(dataset) {
  return {
    generated_at: dataset.generated_at,
    fx: { date: dataset.fx.date },
    pages: dataset.vendors.reduce((n, v) => n + v.pages.length, 0),
    vendors: dataset.vendors.map((v) => ({ id: v.id, name: v.name, name_zh: v.name_zh, region: v.region })),
    plans: dataset.plans.map((p) => ({
      key: p.key,
      vendor: p.vendor,
      vendor_name: p.vendor_name,
      vendor_name_zh: p.vendor_name_zh,
      vendor_region: p.vendor_region,
      product: p.product,
      product_name: p.product_name,
      product_name_zh: p.product_name_zh,
      product_url: p.product_url,
      category: p.category,
      plan: p.plan,
      plan_name: p.plan_name,
      plan_name_zh: p.plan_name_zh,
      audience: p.audience,
      free: p.free,
      monthly_usd_equiv: p.monthly_usd_equiv,
      prices: p.prices.map((r) => ({
        region: r.region,
        currency: r.currency,
        monthly: r.monthly,
        annual: r.annual,
        per_seat: r.per_seat,
        note: r.note,
        source: r.source,
        verified: r.verified,
        converted: r.converted,
      })),
      models: p.models,
      limits: p.limits,
      features: p.features,
      note: p.note,
      sources: p.sources,
      verified: p.verified,
    })),
  };
}
