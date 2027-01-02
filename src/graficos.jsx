import { bs, diaSemana, dif, f1, hm, hoje, itens, soma, somaLogs } from "./lib.js";

// Colunas de uma série só, com eixo, valor ao passar o mouse ou focar e tabela para leitor de tela.
export function Colunas({ dados, cor = "salvia", nome, valor = (v) => f1(v), altura = 190, menor = 1 }) {
  const max = Math.max(...dados.map((d) => d.v), 0), passo = [.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2500, 5000].find((p) => p >= menor && max <= p * 4) || Math.ceil(max / 4);
  const topo = passo * Math.max(1, Math.ceil(max / passo)), marcas = Array.from({ length: topo / passo + 1 }, (_, i) => topo - i * passo), pular = Math.ceil(dados.length / 8);
  return (
    <figure className="grafico">
      <div className="plano" style={{ height: altura }} aria-hidden="true">
        <div className="eixo">{marcas.map((m) => <span key={m}>{valor(m)}</span>)}</div>
        <div className="colunas-g">{dados.map((d, i) => (
          <div key={d.r} className="coluna" data-dica={`${d.t || d.r}: ${valor(d.v)}`}><i className={cor} style={{ height: `${(100 * d.v) / topo}%` }} />{(dados.length - 1 - i) % pular === 0 && <span>{d.r}</span>}</div>))}</div>
      </div>
      <table className="so-leitor"><caption>{nome}</caption><tbody>{dados.map((d) => <tr key={d.r}><th>{d.t || d.r}</th><td>{valor(d.v)}</td></tr>)}</tbody></table>
    </figure>
  );
}
const horas = (v) => hm(v * 60);
export const GraficoHoras = ({ dados, altura }) => <Colunas nome="Horas de estudo" dados={dados.map((d) => ({ ...d, v: d.o.m / 60 }))} valor={horas} menor={.5} altura={altura} />;
export const GraficoQuestoes = ({ dados, altura }) => <Colunas nome="Questões resolvidas" cor="terra" dados={dados.map((d) => ({ ...d, v: itens(d.o) }))} valor={(v) => f1(v, 0)} altura={altura} />;

// Um ponto por dia até 31 dias; acima disso, um por semana.
export function porTempo(logs, de) {
  const h = hoje(), n = dif(de, h) + 1, passo = n > 31 ? 7 : 1, r = [];
  for (let fim = h; fim >= de; fim = soma(fim, -passo)) {
    const ini = soma(fim, 1 - passo) < de ? de : soma(fim, 1 - passo);
    r.unshift({ r: passo === 1 && fim === h ? "hoje" : bs(ini), t: passo === 1 ? bs(ini) : `${bs(ini)} a ${bs(fim)}`, o: somaLogs(logs.filter((l) => l.d >= ini && l.d <= fim)) });
  }
  return { dados: r, semanal: passo === 7 };
}

export function Rosca({ o, centro, legenda }) {
  const t = itens(o), R = 42, C = 2 * Math.PI * R, folga = [o.c, o.e, o.b].filter(Boolean).length > 1 ? 2.5 : 0;
  let ate = 0;
  const partes = [["Certas", o.c, "salvia"], ["Erradas", o.e, "terra"], ["Em branco", o.b, "neutro"]].filter((p) => p[1] > 0);
  return (
    <div className="rosca">
      <svg viewBox="0 0 100 100" role="img" aria-label={t ? partes.map((p) => `${p[0]}: ${p[1]}`).join(", ") : "Sem questões"}>
        {!t && <circle cx="50" cy="50" r={R} className="neutro" />}
        {partes.map(([n, v, cor]) => { const a = (C * v) / t, off = -ate; ate += a; return <circle key={n} cx="50" cy="50" r={R} className={cor} strokeDasharray={`${Math.max(.5, a - folga)} ${C}`} strokeDashoffset={off - folga / 2} transform="rotate(-90 50 50)"><title>{`${n}: ${v}`}</title></circle>; })}
        <text x="50" y="51">{centro}</text><text x="50" y="62" className="sub">{legenda}</text>
      </svg>
      {t > 0 && <ul>{partes.map(([n, v, cor]) => <li key={n}><i className={cor} />{n} <b>{v}</b></li>)}</ul>}
    </div>
  );
}

/* ---------- dashboard ---------- */
const CORES = ["#3f8a57", "#2f6fa8", "#a4492b", "#c08a1e", "#9a4f8f"], OUTRAS = "#aab0a5"; // validadas para daltonismo, nesta ordem
// Até 5 matérias; o resto vira "Outras". Cada matéria mantém a cor da posição dela em "ordem".
export function Pizza({ partes, ordem }) {
  const l = partes.slice(0, 5), resto = partes.slice(5), cor = new Map(), livres = [...CORES], t = partes.reduce((s, p) => s + p.v, 0);
  for (const p of l) { const c = CORES[ordem.indexOf(p.id)]; if (c && livres.includes(c)) { cor.set(p.id, c); livres.splice(livres.indexOf(c), 1); } }
  for (const p of l) if (!cor.has(p.id)) cor.set(p.id, livres.shift());
  const f = [...l.map((p) => ({ ...p, cor: cor.get(p.id) })), ...(resto.length ? [{ id: "outras", nome: resto.length === 1 ? resto[0].nome : `Outras ${resto.length}`, v: resto.reduce((s, p) => s + p.v, 0), cor: OUTRAS }] : [])];
  let ang = -Math.PI / 2;
  const pt = (a) => `${50 + 48 * Math.cos(a)} ${50 + 48 * Math.sin(a)}`, pct = (v) => Math.round((100 * v) / t);
  return (
    <div className="pizza">
      <svg viewBox="0 0 100 100" aria-hidden="true">{f.length === 1 ? <circle cx="50" cy="50" r="48" fill={f[0].cor} /> : f.map((p) => { const a = ang; ang += (2 * Math.PI * p.v) / t; return <path key={p.id} d={`M50 50L${pt(a)}A48 48 0 ${ang - a > Math.PI ? 1 : 0} 1 ${pt(ang)}Z`} fill={p.cor}><title>{`${p.nome}: ${hm(p.v)}, ${pct(p.v)}%`}</title></path>; })}</svg>
      <ul>{f.map((p) => <li key={p.id}><i style={{ background: p.cor }} /><span>{p.nome}<small>{hm(p.v)}</small></span><b>{pct(p.v)}%</b></li>)}</ul>
    </div>
  );
}

// Uma coluna por semana, de segunda a domingo. A cor compara o dia com a meta dele.
export function Calendario({ porDia, meta }) {
  const h = hoje(), seg = soma(h, -((diaSemana(h) + 6) % 7)), sems = Array.from({ length: 26 }, (_, i) => soma(seg, -7 * (25 - i)));
  const nivel = (d) => { const m = porDia.get(d); if (m == null) return 0; const x = m / (meta[diaSemana(d)] || 120); return x >= 1.4 ? 4 : x >= 0.95 ? 3 : x >= 0.45 ? 2 : 1; };
  const com = [...porDia.keys()].filter((d) => d >= sems[0]).length;
  return (
    <>
      <div className="calendario" role="img" aria-label={`Estudo em ${com} dias nas últimas 26 semanas`}>
        <div className="cal-dias"><span /><span>seg</span><span /><span>qua</span><span /><span>sex</span><span /><span>dom</span></div>
        {sems.map((s, i) => <div className="cal-sem" key={s}><span>{i === 0 || s.slice(5, 7) !== sems[i - 1].slice(5, 7) ? MESES[+s.slice(5, 7) - 1] : ""}</span>
          {Array.from({ length: 7 }, (_, j) => soma(s, j)).map((d) => <i key={d} className={d > h ? "futuro" : `n${nivel(d)}${d === h ? " hj" : ""}`} data-dica={d > h ? undefined : `${bs(d)}: ${porDia.has(d) ? hm(porDia.get(d)) : "sem estudo"}`} />)}</div>)}
      </div>
      <p className="legenda cal-leg">Menos<i className="n0" /><i className="n1" /><i className="n2" /><i className="n3" /><i className="n4" />Mais</p>
    </>
  );
}
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

// O nome curto do tópico é o que vem antes dos dois-pontos, cortado em uma palavra inteira.
const curto = (t) => { const s = t.split(/[:(;]/)[0].trim(); if (s.length <= 30) return s; const c = s.slice(0, 30); return c.slice(0, c.lastIndexOf(" ")).replace(/[\s,]+(e|de|da|do|das|dos|a|o|em|com|para|por)?$/i, ""); };
export function Nuvem({ palavras }) {
  const max = palavras[0].v, min = palavras.at(-1).v;
  // As maiores no meio: as posições pares entram no fim e as ímpares no começo.
  const l = palavras.reduce((a, p, i) => (i % 2 ? [p, ...a] : [...a, p]), []);
  return <ul className="nuvem">{l.map((p) => { const x = max === min ? 0.6 : Math.sqrt((p.v - min) / (max - min)), i = palavras.indexOf(p); return <li key={p.k} title={`${p.t}: ${hm(p.v)}`} style={{ "--t": x }} className={["terra", "", "forte"][i % 3]}>{curto(p.t)}<span className="so-leitor">, {hm(p.v)}</span></li>; })}</ul>;
}

// Linha de percentuais de 0 a 100. Semanas sem questões ficam sem ponto.
export function Linha({ dados, minimo }) {
  const n = dados.length - 1, x = (i) => (100 * i) / n, com = dados.map((d, i) => ({ ...d, i })).filter((d) => d.v != null), ult = com.at(-1);
  return (
    <figure className="grafico">
      <div className="plano" style={{ height: 210 }}>
        <div className="eixo" aria-hidden="true">{[100, 75, 50, 25, 0].map((v) => <span key={v}>{v}%</span>)}</div>
        <div className="linha-g" aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="meta" d={`M0 ${100 - minimo}H100`} /><path d={com.map((d, j) => `${j ? "L" : "M"}${x(d.i)} ${100 - d.v}`).join("")} /></svg>
          {com.map((d) => <i key={d.r} className={d.i < 3 ? "esq" : d.i > n - 3 ? "dir" : ""} style={{ left: `${x(d.i)}%`, bottom: `${d.v}%` }} data-dica={`${d.t}: ${d.v}% em ${d.n} questões`}>{d === ult && <b>{d.v}%</b>}</i>)}
          {dados.map((d, i) => (n - i) % 3 === 0 && <span key={d.r} style={{ left: `${x(i)}%` }}>{d.r}</span>)}
        </div>
      </div>
      <table className="so-leitor"><caption>Acertos por semana</caption><tbody>{com.map((d) => <tr key={d.r}><th>{d.t}</th><td>{d.v}% em {d.n} questões</td></tr>)}</tbody></table>
    </figure>
  );
}
