import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import CountUp from './reactbits/CountUp.jsx';
import { STR } from './strings.js';
import { amount, host, money, pick, planName, pname, tierPlans, vname } from './format.js';

if (typeof window !== 'undefined') gsap.registerPlugin(ScrollTrigger);

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;
const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MONO = new Set(['chatgpt', 'grok', 'cursor', 'copilot']);

function Icon({ id, base, size = 20 }) {
  return (
    <img
      className={`ic${MONO.has(id) ? ' ic--mono' : ''}`}
      src={`${base}icons/${id}.svg`}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      decoding="async"
    />
  );
}

function Amount({ a, S, lang, big }) {
  if (a.kind === 'free') return <span className="amt">{S.free}</span>;
  if (a.kind === 'none') return <span className="na">—</span>;
  if (a.kind === 'unv') return <span className="tag tag--unv">{S.unverified}</span>;
  return (
    <span className={`amt${big ? ' amt--big' : ''}`}>
      {a.approx ? <span className="approx">{S.approx} </span> : null}
      {money(a.value, a.cur, lang)}
      {a.approx ? <span className="orig">{money(a.orig.value, a.orig.cur, lang)}</span> : null}
    </span>
  );
}

function Items({ list, lang, S, max = 99 }) {
  if (!list.length) return <span className="na">—</span>;
  return (
    <ul className="items">
      {list.slice(0, max).map((i, k) => (
        <li key={k}>
          {i[lang]}
          {i.unverified ? <span className="tag tag--unv">{S.unverified}</span> : null}
          {i.source ? (
            <a className="isrc" href={i.source} target="_blank" rel="noopener nofollow" aria-label={`${S.win.source}: ${host(i.source)}`}>
              ↗
            </a>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Source({ plan, S }) {
  const r = plan.prices[0];
  const url = r ? r.source : plan.sources[0];
  const date = r ? r.verified : plan.verified;
  return (
    <span className="src">
      <a href={url} target="_blank" rel="noopener nofollow">
        {host(url)}
      </a>
      <span>
        {S.checked} {date}
      </span>
    </span>
  );
}

/* ---------- Nav ---------- */

function Nav({ S, lang, base }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          {S.skip}
        </a>
        <a className="logo" href="./">
          <span className="mark" aria-hidden="true" />
          {S.brand}
        </a>
        <nav className={`nav__links${open ? ' is-open' : ''}`} aria-label={S.brand}>
          <a href="#plans" onClick={() => setOpen(false)}>{S.nav.plans}</a>
          <a href="#ladder" onClick={() => setOpen(false)}>{S.nav.ladder}</a>
          <a href="#data" onClick={() => setOpen(false)}>{S.nav.data}</a>
          <a href="#faq" onClick={() => setOpen(false)}>{S.nav.faq}</a>
          <a href="https://github.com/LynShen-Team/ai-plans">GitHub</a>
          <a className="nav__lang" href={lang === 'en' ? 'zh/' : '../'} hrefLang={lang === 'en' ? 'zh-CN' : 'en'}>
            {S.other}
          </a>
        </nav>
        <a className="btn btn--primary nav__cta" href="#plans">
          {S.cta}
        </a>
        <button type="button" className="nav__toggle" aria-expanded={open} aria-label={S.nav.plans} onClick={() => setOpen((x) => !x)}>
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

/* ---------- Hero: the $20 tier in one window ---------- */

function TierRow({ p, S, lang, base, i }) {
  const r = p.prices[0];
  const a = amount(p, 'monthly', 'orig');
  return (
    <li className="tier__row" style={{ '--i': i }}>
      <Icon id={p.product} base={base} size={28} />
      <div className="tier__name">
        <b>
          {pname(p, lang)} <span>{planName(p, lang)}</span>
        </b>
        <span className="tier__line">{p.models[0]?.[lang] || p.limits[0]?.[lang] || ''}</span>
      </div>
      <div className="tier__limit">{p.limits[0]?.[lang] || ''}</div>
      <div className="tier__price">
        {a.kind === 'num' ? (
          <CountUp
            to={a.value}
            from={0}
            duration={1.1}
            delay={0.35 + i * 0.09}
            mode="roll"
            easing="expo"
            prefix={money(0, a.cur, lang).replace(/[\d.,\s]/g, '')}
            decimals={Number.isInteger(a.value) ? 0 : 2}
            trigger="load"
            className="tier__amt"
          />
        ) : (
          <Amount a={a} S={S} lang={lang} />
        )}
        <span className="tier__mo">{S.win.mo}</span>
        {r ? (
          <a className="tier__src" href={r.source} target="_blank" rel="noopener nofollow">
            {host(r.source)} ↗
          </a>
        ) : null}
      </div>
    </li>
  );
}

function Hero({ S, lang, base, data }) {
  const tier = useMemo(() => tierPlans(data.plans), [data]);
  const [tab, setTab] = useState('chat');
  const shown = tier.filter((p) => p.category === tab);
  const ref = useRef(null);
  useIso(() => {
    if (reduced()) return;
    const ctx = gsap.context(() => {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from('[data-enter] > *', { y: 18, opacity: 0, duration: 0.7, stagger: 0.08 })
        .from('.hero__frame', { y: 40, opacity: 0, duration: 0.9 }, 0.25);
    }, ref);
    return () => ctx.revert();
  }, []);
  useIso(() => {
    if (reduced() || !ref.current) return;
    gsap.fromTo(ref.current.querySelectorAll('.tier__row'), { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45, stagger: 0.07, ease: 'power2.out' });
  }, [tab]);
  const plans = data.plans.length;
  return (
    <section className="hero" ref={ref}>
      <div className="wrap hero__wrap">
        <div className="hero__text" data-enter>
          <p className="pill">{S.pill(data.generated_at.slice(0, 10), data.vendors.length, plans)}</p>
          <h1>{S.h1}</h1>
          <p className="hero__lead">{S.lead}</p>
          <div className="btn-row">
            <a className="btn btn--primary" href="#plans">
              {S.cta}
              <svg className="m-arrow" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
            <a className="btn btn--secondary" href={`${base}v1/plans.json`}>
              {S.json}
            </a>
          </div>
        </div>
        <div className="hero__frame">
          <div className="win" role="group" aria-label={S.win.tier}>
            <div className="win__bar">
              <span className="dots" aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className="win__title">
                {S.win.title} · {S.win.tier}
              </span>
              <div className="tabs" role="tablist">
                {['chat', 'coding'].map((c) => (
                  <button key={c} type="button" role="tab" aria-selected={tab === c} onClick={() => setTab(c)}>
                    {S.win[c]} <span>{tier.filter((p) => p.category === c).length}</span>
                  </button>
                ))}
              </div>
            </div>
            <ul className="tier">
              {shown.map((p, i) => (
                <TierRow key={p.key} p={p} S={S} lang={lang} base={base} i={i} />
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- All plans: the tool in an app window ---------- */

const PRICE_BANDS = { all: null, free: [0, 0], '0-10': [0.01, 10], '10-30': [10, 30], '30-100': [30, 100], '100-': [100, Infinity] };

function Seg({ name, value, options, onChange }) {
  return (
    <div className="seg" role="radiogroup" aria-label={name}>
      {options.map(([v, l]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}>
          {l}
        </button>
      ))}
    </div>
  );
}

function PlanRow({ p, S, lang, base, cur, fxDate }) {
  const note = [pick(p.note, lang), pick(p.prices[0]?.note, lang)].filter(Boolean).join(' ');
  const r = p.prices[0];
  const rest = p.prices.slice(1);
  return (
    <tr>
      <td className="c-prod">
        <div className="prod">
          <Icon id={p.product} base={base} size={22} />
          <div>
            <a className="prod__name" href={p.product_url} target="_blank" rel="noopener nofollow">
              {pname(p, lang)}
            </a>
            <span className="prod__vendor">{vname(p, lang)}</span>
          </div>
        </div>
      </td>
      <td className="c-plan">
        <b>{planName(p, lang)}</b>
        {p.audience === 'team' ? <span className="tag">{S.team}</span> : null}
        <span className={`cat cat--${p.category}`}>{S.f[p.category]}</span>
        {note ? <p className="note">{note}</p> : null}
        {rest.length ? (
          <details className="regions">
            <summary>{S.regions(rest.length)}</summary>
            <ul>
              {rest.map((x, k) => (
                <li key={k}>
                  <b>{S.regionName[x.region] || x.region}</b>{' '}
                  {typeof x.monthly === 'number' ? `${money(x.monthly, x.currency, lang)}${S.perMonth}` : ''}{' '}
                  {typeof x.annual === 'number' ? `${money(x.annual, x.currency, lang)}${S.perYear}` : ''}{' '}
                  <a href={x.source} target="_blank" rel="noopener nofollow">
                    {host(x.source)}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </td>
      <td className="c-price">
        <Amount a={amount(p, 'monthly', cur)} S={S} lang={lang} />
        {r?.per_seat ? <span className="unit">{S.perSeat}</span> : null}
        <Source plan={p} S={S} />
      </td>
      <td className="c-price">
        <Amount a={amount(p, 'annual', cur)} S={S} lang={lang} />
      </td>
      <td className="c-list">
        <Items list={p.models} lang={lang} S={S} />
      </td>
      <td className="c-list">
        <Items list={p.limits} lang={lang} S={S} />
      </td>
      <td className="c-list">
        <Items list={p.features} lang={lang} S={S} />
      </td>
    </tr>
  );
}

function Plans({ S, lang, base, data }) {
  const f = S.f;
  const [cat, setCat] = useState('all');
  const [market, setMarket] = useState('all');
  const [vendor, setVendor] = useState('all');
  const [band, setBand] = useState('all');
  const [cur, setCur] = useState('orig');
  const [sort, setSort] = useState('default');
  const [team, setTeam] = useState(false);
  useEffect(() => {
    try {
      const c = localStorage.getItem('ai-plans:cur');
      if (c) setCur(c);
    } catch {}
  }, []);
  const setCurrency = (c) => {
    setCur(c);
    try {
      localStorage.setItem('ai-plans:cur', c);
    } catch {}
  };
  const rows = useMemo(() => {
    let list = data.plans.filter((p) => {
      if (cat !== 'all' && p.category !== cat) return false;
      if (market !== 'all' && p.vendor_region !== market) return false;
      if (vendor !== 'all' && p.vendor !== vendor) return false;
      if (!team && p.audience === 'team') return false;
      const b = PRICE_BANDS[band];
      if (b) {
        const u = p.free ? 0 : p.monthly_usd_equiv;
        if (u === null || u === undefined) return false;
        if (band === 'free') return u === 0;
        if (u === 0) return false;
        if (u < b[0] || u >= b[1]) return false;
      }
      return true;
    });
    if (sort !== 'default') {
      const dir = sort === 'asc' ? 1 : -1;
      list = [...list].sort((a, b) => {
        const x = a.free ? 0 : a.monthly_usd_equiv;
        const y = b.free ? 0 : b.monthly_usd_equiv;
        if (x == null) return 1;
        if (y == null) return -1;
        return (x - y) * dir;
      });
    }
    return list;
  }, [data, cat, market, vendor, band, sort, team]);

  return (
    <section className="section" id="plans" style={{ '--h': 2 }}>
      <div className="wrap">
        <h2>
          {S.plansH} <span className="muted">{S.plansSub(data.plans.length)}</span>
        </h2>
        <div className="app">
          <aside className="app__side">
            <div className="ctl">
              <span className="ctl__label">{f.type}</span>
              <Seg name={f.type} value={cat} onChange={setCat} options={[['all', f.all], ['chat', f.chat], ['coding', f.coding]]} />
            </div>
            <div className="ctl">
              <span className="ctl__label">{f.market}</span>
              <Seg name={f.market} value={market} onChange={setMarket} options={[['all', f.all], ['intl', f.intl], ['cn', f.cn]]} />
            </div>
            <label className="ctl">
              <span className="ctl__label">{f.vendor}</span>
              <select value={vendor} onChange={(e) => setVendor(e.target.value)}>
                <option value="all">{f.allVendors}</option>
                {data.vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {lang === 'zh' ? v.name_zh : v.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="ctl">
              <span className="ctl__label">{f.price}</span>
              <select value={band} onChange={(e) => setBand(e.target.value)}>
                <option value="all">{f.any}</option>
                <option value="free">{f.free}</option>
                <option value="0-10">{f.lt10}</option>
                <option value="10-30">{f.p10}</option>
                <option value="30-100">{f.p30}</option>
                <option value="100-">{f.p100}</option>
              </select>
            </label>
            <div className="ctl">
              <span className="ctl__label">{f.cur}</span>
              <Seg name={f.cur} value={cur} onChange={setCurrency} options={[['orig', f.orig], ['USD', '$'], ['CNY', '¥'], ['EUR', '€']]} />
            </div>
            <label className="ctl">
              <span className="ctl__label">{f.sort}</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="default">{f.byVendor}</option>
                <option value="asc">{f.asc}</option>
                <option value="desc">{f.desc}</option>
              </select>
            </label>
            <label className="check">
              <input type="checkbox" checked={team} onChange={(e) => setTeam(e.target.checked)} /> {f.team}
            </label>
            <p className="app__count">{f.shown(rows.length, data.plans.length)}</p>
            {cur !== 'orig' ? <p className="app__fx">{S.converted(data.fx.date)}</p> : null}
          </aside>
          <div className="app__main" tabIndex={0} aria-label={S.plansH}>
            <table className="tbl">
              <thead>
                <tr>
                  <th>{S.col.product}</th>
                  <th>{S.col.plan}</th>
                  <th>{S.col.monthly}</th>
                  <th>{S.col.yearly}</th>
                  <th>{S.col.models}</th>
                  <th>{S.col.limits}</th>
                  <th>{S.col.features}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <PlanRow key={p.key} p={p} S={S} lang={lang} base={base} cur={cur} fxDate={data.fx.date} />
                ))}
              </tbody>
            </table>
            {!rows.length ? <p className="none">{f.none}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Price ladder: every individual plan by its monthly price ---------- */

const TICKS = [5, 10, 20, 50, 100, 200, 500];
function xOf(usd) {
  // 0 (free) sits at the left edge; paid plans on a log scale from $3 to $700.
  if (!usd) return 0;
  const lo = Math.log(3);
  const hi = Math.log(700);
  return 4 + ((Math.log(Math.max(usd, 3)) - lo) / (hi - lo)) * 94;
}

function Ladder({ S, lang, base, data }) {
  const ref = useRef(null);
  const lanes = ['chat', 'coding'].map((c) => {
    const list = data.plans
      .filter((p) => p.audience === 'individual' && p.category === c && (p.free || typeof p.monthly_usd_equiv === 'number'))
      .map((p) => ({ p, x: xOf(p.free ? 0 : p.monthly_usd_equiv) }))
      .sort((a, b) => a.x - b.x);
    // Stack marks that would overlap into rows.
    const rowsEnd = [];
    for (const m of list) {
      let r = rowsEnd.findIndex((end) => m.x - end > 4.2);
      if (r === -1) {
        r = rowsEnd.length;
        rowsEnd.push(-99);
      }
      rowsEnd[r] = m.x;
      m.row = r;
    }
    return { c, list, rows: Math.max(1, rowsEnd.length) };
  });
  useIso(() => {
    const el = ref.current;
    if (!el || reduced()) return;
    const ctx = gsap.context(() => {
      gsap.from('.lad__mark', {
        left: '0%',
        opacity: 0,
        duration: 1.1,
        ease: 'power3.out',
        stagger: 0.012,
        scrollTrigger: { trigger: el, start: 'top 70%', once: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <section className="section ground-surface" id="ladder">
      <div className="wrap">
        <h2>
          {S.ladderH} <span className="muted">{S.ladderSub}</span>
        </h2>
        <div className="lad" ref={ref}>
          <div className="lad__axis" aria-hidden="true">
            <span style={{ left: '0%' }}>{S.free}</span>
            {TICKS.map((t) => (
              <span key={t} style={{ left: `${xOf(t)}%` }}>
                ${t}
              </span>
            ))}
          </div>
          {lanes.map((lane) => (
            <div className="lad__lane" key={lane.c} style={{ '--rows': lane.rows }}>
              <span className="lad__name">{S.f[lane.c]}</span>
              <div className="lad__track">
                {TICKS.map((t) => (
                  <i key={t} className="lad__tick" style={{ left: `${xOf(t)}%` }} />
                ))}
                {lane.list.map(({ p, x, row }) => {
                  const a = amount(p, 'monthly', 'orig');
                  const label = `${pname(p, lang)} ${planName(p, lang)}: ${a.kind === 'num' ? money(a.value, a.cur, lang) : a.kind === 'free' ? S.free : S.unverified}`;
                  return (
                    <a key={p.key} className="lad__mark" href="#plans" style={{ left: `${x}%`, '--row': row }} aria-label={label} data-tip={label}>
                      <Icon id={p.product} base={base} size={22} />
                    </a>
                  );
                })}
              </div>
            </div>
          ))}
          <p className="lad__note">{S.ladderNote(data.fx.date)}</p>
        </div>
      </div>
    </section>
  );
}

/* ---------- Where the data comes from: three steps, the frame follows the step ---------- */

function StepFrame({ i, data, lang }) {
  const claude = data.plans.find((p) => p.key === 'anthropic/claude/pro');
  const r = claude?.prices[0];
  if (i === 0)
    return (
      <pre className="code" aria-hidden="true">
        <span className="c-k">- id:</span> pro{'\n'}
        <span className="c-k">  name:</span> Pro{'\n'}
        <span className="c-k">  prices:</span>{'\n'}
        <span className="c-k">    - currency:</span> {r?.currency}{'\n'}
        <span className="c-k">      monthly:</span> <span className="c-n">{r?.monthly}</span>{'\n'}
        <span className="c-k">      annual:</span> <span className="c-n">{r?.annual}</span>{'\n'}
        <span className="c-k">      source:</span> <span className="c-s">{r?.source}</span>{'\n'}
        <span className="c-k">      verified:</span> <span className="c-s">{r?.verified}</span>{'\n'}
        <span className="c-k">  limits:</span>{'\n'}
        <span className="c-k">    - text:</span> {claude?.limits[0]?.[lang]}
      </pre>
    );
  if (i === 1)
    return (
      <pre className="code" aria-hidden="true">
        <span className="c-c">### perplexity: www.perplexity.ai/pro</span>{'\n'}
        <span className="c-c">+2 −8 lines</span>{'\n\n'}
        <span className="c-del">-+$40 bonus Computer credits</span>{'\n'}
        {'  '}$17{'\n'}
        <span className="c-del">-+$350 bonus Computer credits</span>{'\n'}
        <span className="c-add">++4,000 bonus credits</span>{'\n'}
        {'  '}$167{'\n'}
        <span className="c-add">++35,000 bonus credits</span>{'\n\n'}
        <span className="c-c">page-change · reviewed, prices unchanged</span>
      </pre>
    );
  return (
    <pre className="code" aria-hidden="true">
      <span className="c-c">$</span> curl -s https://lynshen-team.github.io/ai-plans/v1/plans.json \{'\n'}
      {'    '}| jq '.plans[] | select(.key=="anthropic/claude/pro") | .prices[0]'{'\n\n'}
      {'{'}{'\n'}
      {'  '}<span className="c-k">"currency"</span>: <span className="c-s">"{r?.currency}"</span>,{'\n'}
      {'  '}<span className="c-k">"monthly"</span>: <span className="c-n">{r?.monthly}</span>,{'\n'}
      {'  '}<span className="c-k">"annual"</span>: <span className="c-n">{r?.annual}</span>,{'\n'}
      {'  '}<span className="c-k">"verified"</span>: <span className="c-s">"{r?.verified}"</span>,{'\n'}
      {'  '}<span className="c-k">"converted"</span>: {'{ "CNY": { "monthly": '}
      <span className="c-n">{r?.converted?.CNY?.monthly}</span>
      {' } }'}
      {'\n'}
      {'}'}
    </pre>
  );
}

function DataSteps({ S, lang, data }) {
  const [step, setStep] = useState(0);
  const refs = useRef([]);
  const frame = useRef(null);
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setStep(Number(e.target.dataset.step));
      },
      { rootMargin: '-45% 0px -45% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);
  useIso(() => {
    if (!frame.current || reduced()) return;
    gsap.fromTo(frame.current, { opacity: 0.2, y: 8 }, { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' });
  }, [step]);
  return (
    <section className="section" id="data" style={{ '--h': 2 }} data-moment="pinned-chapters">
      <div className="wrap">
        <h2>
          {S.dataH} <span className="muted">{S.dataSub}</span>
        </h2>
        <div className="steps">
          <ol className="steps__list">
            {S.steps.map((s, i) => (
              <li
                key={i}
                data-step={i}
                ref={(el) => (refs.current[i] = el)}
                className={step === i ? 'is-on' : ''}
                onClick={() => setStep(i)}
              >
                <span className="steps__n">{i + 1}</span>
                <h3>{s.t}</h3>
                <p>{s.b.replace('{pages}', data.pages)}</p>
              </li>
            ))}
          </ol>
          <div className="steps__frame">
            <div className="win win--code" ref={frame}>
              <div className="win__bar">
                <span className="dots" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="win__title">{['data/vendors/anthropic.yaml', 'issue · page-change', 'terminal'][step]}</span>
              </div>
              <StepFrame i={step} data={data} lang={lang} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- FAQ and the close ---------- */

function Faq({ S }) {
  return (
    <section className="section ground-surface" id="faq">
      <div className="wrap">
        <h2>{S.faqH}</h2>
        <dl className="faq">
          {S.faq.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Closing({ S, lang, base }) {
  const repo = 'https://github.com/LynShen-Team/ai-plans';
  return (
    <footer className="closing">
      <div className="wrap">
        <div className="close">
          <div className="close__head">
            <h2>{S.closeH}</h2>
            <a className="btn btn--primary" href="#plans">
              {S.cta}
              <svg className="m-arrow" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </a>
          </div>
          <p className="close__word" aria-hidden="true">
            AI Plans
          </p>
        </div>
        <div className="foot">
          <div className="foot__cols">
            <div>
              <h3>{S.links.data}</h3>
              <a href={`${base}v1/plans.json`}>plans.json</a>
              <a href={`${base}v1/plans.csv`}>plans.csv</a>
              <a href={`${base}v1/plans.schema.json`}>JSON Schema</a>
              <a href={`${base}llms.txt`}>llms.txt</a>
            </div>
            <div>
              <h3>{S.links.project}</h3>
              <a href={repo}>GitHub</a>
              <a href={`${repo}/issues/new`}>{S.links.issue}</a>
              <a href={`${repo}/blob/main/DATA_LICENSE.md`}>{S.links.license}</a>
            </div>
            <div>
              <h3>{S.links.lang}</h3>
              <a href={lang === 'en' ? './' : '../'} hrefLang="en">English</a>
              <a href={lang === 'en' ? 'zh/' : './'} hrefLang="zh-CN">中文</a>
            </div>
          </div>
          <p className="foot__legal">
            <span>{S.made}</span>
            <span>{S.legal}</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

export default function App({ lang, data, base }) {
  const S = STR[lang];
  return (
    <>
      <Nav S={S} lang={lang} base={base} />
      <main id="top">
        <Hero S={S} lang={lang} base={base} data={data} />
        <Plans S={S} lang={lang} base={base} data={data} />
        <Ladder S={S} lang={lang} base={base} data={data} />
        <DataSteps S={S} lang={lang} data={data} />
        <Faq S={S} />
      </main>
      <Closing S={S} lang={lang} base={base} />
    </>
  );
}
