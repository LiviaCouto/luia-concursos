import { useState } from "react";
import { aproveitamento, br, bs, chaveData, constancia, cronograma, DIAS, diaSemana, dif, emDias, hm, hoje, itens, lista, pertence, pertenceMateria, pl, progresso, resumo, semanaAtual, soma, somaLogs } from "../lib.js";
import { Barra, Cartao, Ficha, Vazio, useApp } from "../ui.jsx";
import { GraficoHoras, GraficoQuestoes, porTempo } from "../graficos.jsx";
import { INICIO_FRASES, fraseDoDia } from "../data/frases.js";

const parte = (a, b) => (b ? Math.min(100, Math.round((100 * a) / b)) : 0);

// Painel de números do Hoje. O que vem dentro (matérias do dia e revisões) fica entre os resumos e a tabela.
export default function Numeros({ children }) {
  const { items, cf, cargo: c, ir } = useApp(), h = hoje(), r = resumo(items, c), n = r.dias, sem = semanaAtual(items, r.logs), cons = constancia(items), frase = fraseDoDia(dif(INICIO_FRASES, h));
  const feito = somaLogs(lista(items, "log").filter((l) => l.d === h).filter(pertence(c)));
  const datas = cronograma(c).filter((d) => d.ate >= h && !items[chaveData(c, d.id)]?.ok).slice(0, 4), nota = aproveitamento(r.total, false);
  const [ver, setVer] = useState("m"), dias7 = porTempo(r.logs, soma(h, -6)).dados;
  return (
    <>
      <div className="indicadores">
        <section className="indicador prova-ind"><h2>{c.orgao}</h2>
          <p className="valor">{n == null ? (c.status === "aguardando" ? "Aguardando edital" : "Sem data") : n > 1 ? <>{n} <small>dias para a prova</small></> : n === 1 ? "A prova é amanhã" : n === 0 ? "A prova é hoje" : "Prova realizada"}</p>
          <p>{n == null ? "A contagem começa quando houver data." : `${br(c.prova)}, ${DIAS[diaSemana(c.prova)].toLowerCase()}`}</p></section>
        <section className="indicador"><h2>Progresso no edital</h2><Ficha nome="livro" /><p className="valor">{r.prog.p1}%</p><p className="mudo">{r.prog.c1} de {r.prog.n} tópicos, {r.prog.p2}% revisado</p></section>
        <section className="indicador"><h2>Tempo de estudo</h2><Ficha nome="relogio" tom="terra" /><p className="valor">{hm(r.total.m)}</p><p className="mudo">{feito.m ? `${hm(feito.m)} hoje` : "Nada registrado hoje"}</p></section>
        <section className="indicador"><h2>Desempenho</h2><Ficha nome="alvo" /><p className="valor">{nota == null ? "—" : `${nota}%`}</p><p className="mudo">{nota == null ? "Sem questões ainda" : `de acerto em ${pl(itens(r.total), "questão", "questões")}`}</p></section>
      </div>

      <div className={cf.frase ? "faixa com-frase" : "faixa"}>
        <Cartao titulo="Constância" icone="chama" tom="terra" texto={cons.seq ? `${pl(cons.seq, "dia seguido", "dias seguidos")} de estudo, sem contar as folgas.` : "Registre um estudo hoje para começar uma sequência."} acao={<b className="total">{cons.total} em 30 dias</b>}>
          <div className="constancia" role="img" aria-label={`Estudo em ${cons.total} dos últimos 30 dias`}>{cons.dias.map((d) => <i key={d.d} className={d.s} title={`${bs(d.d)}: ${{ sim: "estudou", nao: "sem estudo", folga: "folga", hoje: "hoje", antes: "antes do plano" }[d.s]}`} />)}</div>
          <p className="legenda"><i className="sim" />Estudou<i className="nao" />Sem estudo<i className="folga" />Folga ou antes do plano</p>
        </Cartao>
        {cf.frase && <figure className="frase"><blockquote>{frase.f}</blockquote><figcaption><b>{frase.a}</b><cite>{frase.o}</cite></figcaption></figure>}
      </div>

      {children}

      <div className="painel">
        <div>
          <Cartao titulo="Matérias" acao={<button type="button" className="botao claro" onClick={() => ir("conteudo")}>Ver tópicos</button>}>
            <table className="materias"><thead><tr><th>Matéria</th><th>Horas</th><th>Questões</th><th>{c.saldo ? "Saldo" : "Acerto"}</th><th>Estudado</th></tr></thead>
              <tbody>{c.materias.map((e) => { const o = somaLogs(r.logs.filter(pertenceMateria(e))), g = progresso(items, e.top), a = aproveitamento(o, c.saldo); return <tr key={e.id}><td>{e.nome}{e.parte && <small>{e.parte}</small>}</td><td>{hm(o.m)}</td><td>{itens(o)}</td><td>{a == null ? "—" : `${a}%`}</td><td><span className="mini"><span className="trilho"><i style={{ width: `${g.p1}%` }} /></span>{g.p1}%</span></td></tr>; })}</tbody></table>
          </Cartao>
        </div>
        <div>
          <Cartao titulo="Metas da semana" acao={<button type="button" className="botao claro" onClick={() => ir("planejamento")}>Mudar</button>}>
            <div className="barras"><Barra nome="Horas de estudo" detalhe={`${hm(sem.feito.m)} de ${hm(sem.meta)}`} pct={parte(sem.feito.m, sem.meta)} /><Barra nome="Questões" tom="terra" detalhe={`${itens(sem.feito)} de ${sem.itens}`} pct={parte(itens(sem.feito), sem.itens)} /></div>
          </Cartao>
          <Cartao titulo="Estudo semanal" acao={<div className="segmentos mini-seg" role="group"><button type="button" aria-pressed={ver === "m"} onClick={() => setVer("m")}>Tempo</button><button type="button" aria-pressed={ver === "q"} onClick={() => setVer("q")}>Questões</button></div>}>
            {ver === "m" ? <GraficoHoras dados={dias7} altura={150} /> : <GraficoQuestoes dados={dias7} altura={150} />}
          </Cartao>
          <Cartao titulo="Próximas datas" acao={<button type="button" className="botao claro" onClick={() => ir("datas")}>Ver todas</button>}>
            {datas.map((d) => { const aberto = d.de <= h && d.ate > h; return <div className="linha" key={d.id}><span>{d.t}<small>{aberto ? `aberta até ${bs(d.ate)}` : emDias(d.de > h ? d.de : d.ate)}</small></span><b className="total">{bs(d.de > h ? d.de : d.ate)}</b></div>; })}
            {!datas.length && <Vazio>{c.status === "aguardando" ? "O edital ainda não saiu." : "Nenhuma data pela frente."}</Vazio>}
          </Cartao>
        </div>
      </div>
    </>
  );
}
