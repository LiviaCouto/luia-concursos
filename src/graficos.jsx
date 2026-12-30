import { bs, dif, f1, hoje, itens, soma, somaLogs } from "./lib.js";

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
const horas = (v) => `${f1(v)}h`;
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
