import { useState } from "react";
import { gravar } from "../store.js";
import { aproveitamento, br, bs, chaveData, cicloDe, constancia, cronograma, DIAS, diaSemana, dif, emDias, hm, hoje, itens, lista, novaVolta, pertence, pertenceMateria, pl, planoDoDia, progresso, resumo, semanaAtual, soma, somaLogs } from "../lib.js";
import { Barra, Cartao, Ficha, Icone, Onde, Vazio, useApp } from "../ui.jsx";
import { GraficoHoras, GraficoQuestoes, porTempo } from "../graficos.jsx";
import { CartaoCronometro } from "../casca/Registrar.jsx";
import { FASES, passosDoBloco } from "../metodo.js";
import { FRASES } from "../data/frases.js";

const parte = (a, b) => (b ? Math.min(100, Math.round((100 * a) / b)) : 0);

export default function Hoje() {
  const { avisos, items, bib, cf, cargo: c, ir, abrirRegistro, revisar, cron, setCron, avisar } = useApp();
  const h = hoje(), r = resumo(items, c), n = r.dias, p = planoDoDia(items, c, bib), sem = semanaAtual(items, r.logs), cons = constancia(items);
  const feito = somaLogs(lista(items, "log").filter((l) => l.d === h).filter(pertence(c)));
  const datas = cronograma(c).filter((d) => d.ate >= h && !items[chaveData(c, d.id)]?.ok).slice(0, 4), nota = aproveitamento(r.total, false);
  const [ver, setVer] = useState("m"), dias7 = porTempo(r.logs, soma(h, -6)).dados;
  const comecar = (s) => { setCron({ c: c.id, e: s.e.id, k: s.k, marca: !s.k ? "" : s.rev ? "c2" : "c1", t: s.tipo || "", alvo: s.m || 0, acc: 0, ini: Date.now() }); avisar("Cronômetro iniciado"); };
  const vez = p.sug.find((s) => !s.ok), registrar = (s) => abrirRegistro({ e: s.e.id, k: s.k, marca: !s.k ? "" : s.rev ? "c2" : "c1", t: s.tipo || (s.rev ? "revisao" : "teoria") });
  const cic = cf.modo === "ciclo" ? cicloDe(items, c) : null;
  if (!c.materias.length) return <Cartao titulo={c.orgao} texto={c.cargo}><Vazio>Este concurso ainda não tem matérias. <button type="button" className="link" onClick={() => ir("radar")}>Abra o Radar e toque em Editar</button> para incluir.</Vazio></Cartao>;
  return (
    <>
      {(avisos.novos.length > 0 || avisos.mudancas.length > 0) && <div className="faixa-alerta novidade"><Icone nome="avisos" /><span>{[avisos.novos.length && pl(avisos.novos.length, "novidade", "novidades"), avisos.mudancas.length && pl(avisos.mudancas.length, "mudança de data", "mudanças de data")].filter(Boolean).join(" e ")}</span><button type="button" className="botao claro" onClick={() => ir("avisos")}>Ver avisos</button></div>}
      {!p.acabou && <CartaoCronometro sugestao={p.sug.find((s) => !s.ok) || p.sug[0]} />}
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
        {cf.frase && <blockquote className="frase">{FRASES[Math.abs(dif("2026-12-28", h)) % FRASES.length]}</blockquote>}
      </div>

      <div className="painel">
        <div>
          <Cartao titulo="Estudar hoje" texto={p.acabou ? "" : p.antes ? `O plano começa em ${br(p.dia)}. Se quiser, já adiante.` : p.min ? `${p.fases.length ? `${FASES[p.fase].nome}. ` : ""}${hm(feito.m)} de ${hm(p.min)} e ${itens(feito)} de ${p.itens} questões.` : "Hoje é folga na sua rotina."} acao={<button type="button" className="botao claro" onClick={() => ir("planejamento")}>Ver plano</button>}>
            {p.acabou ? <Vazio>A prova já passou. Acompanhe os resultados em Datas.</Vazio> : p.misto ? <DiaMisto x={p.misto} /> : <>
            {cic && !p.antes && p.divisao && <div className="linha passo ponta"><span><b>Revisão</b><small>{hm(p.divisao.rev)}, {revisar ? `${pl(revisar, "item", "itens")} na fila` : "nada na fila hoje, comece pelo bloco 1"}</small></span>{revisar > 0 && <button type="button" className="botao claro" onClick={() => ir("revisoes")}>Revisar</button>}</div>}
            {p.sug.map((s, i) => <div className={s.ok ? "linha passo ok" : "linha passo"} key={s.k || s.e.id}>{s.alvo > 0 && <b className="n">{s.ok ? "✓" : i + 1}</b>}<span><Onde e={s.e} />{s.ok ? "Feito hoje" : s.t}<small>{[s.alvo && (s.f ? `${hm(s.f)} de ${hm(s.alvo)}` : hm(s.alvo)), s.ok ? "" : s.nota || (s.rev && "revisão")].filter(Boolean).join(", ")}</small></span>
              {!s.ok && <div className="acoes">{!cron && <button type="button" className="botao claro quadrado" aria-label={`Iniciar cronômetro: ${s.t}`} onClick={() => comecar(s)}><Icone nome="tocar" /></button>}<button type="button" className="botao claro" onClick={() => registrar(s)}>Registrar</button></div>}
              {s === vez && s.alvo >= 15 && <ol className="roteiro" aria-label="Como fazer este bloco">{passosDoBloco(s.alvo, s.tipo, p.fase).map(([m, t]) => <li key={t}><b>{m} min</b>{t}</li>)}</ol>}</div>)}
            {cic && p.divisao && <div className="linha passo ponta"><span><b>Fechamento</b><small>{hm(p.divisao.fim)}, registrar o que fez e olhar os erros do dia</small></span></div>}
            {p.por && <p className="mudo peq">{p.por}</p>}</>}
            {!p.acabou && cic?.fim && <Vazio>Você fechou a volta {cic.v} do ciclo. <button type="button" className="link" onClick={() => gravar(novaVolta(items, c))}>Começar a próxima</button></Vazio>}
            {!p.acabou && !cic && !p.sug.length && <Vazio>Você já revisou o edital inteiro.</Vazio>}
            {!p.acabou && !p.misto && cic && !cic.fim && <p className="mudo peq">Se pular um dia, você continua daqui.</p>}
            {p.ritmo && p.fase === "base" && <p className="mudo peq">Com {pl(p.ritmo.dia, "tópico novo", "tópicos novos")} por dia, {p.ritmo.cabe === false ? "nem todo o edital cabe antes da prova. O plano dá mais espaço às matérias de maior peso." : `você fecha a primeira passada até ${bs(p.ritmo.ate)}.${p.ritmo.previsto < p.ritmo.ate ? " Junte tópicos curtos no mesmo bloco para adiantar." : ""}`}</p>}
          </Cartao>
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
          <Cartao titulo="Revisões de hoje" icone="revisoes" tom="terra" texto={revisar ? `${pl(revisar, "item espera", "itens esperam")} você na fila.` : "Nada para revisar hoje."} acao={<button type="button" className="botao claro" onClick={() => ir("revisoes")}>{revisar ? "Revisar" : "Abrir"}</button>} />
          <Cartao titulo="Próximas datas" acao={<button type="button" className="botao claro" onClick={() => ir("datas")}>Ver todas</button>}>
            {datas.map((d) => { const aberto = d.de <= h && d.ate > h; return <div className="linha" key={d.id}><span>{d.t}<small>{aberto ? `aberta até ${bs(d.ate)}` : emDias(d.de > h ? d.de : d.ate)}</small></span><b className="total">{bs(d.de > h ? d.de : d.ate)}</b></div>; })}
            {!datas.length && <Vazio>{c.status === "aguardando" ? "O edital ainda não saiu." : "Nenhuma data pela frente."}</Vazio>}
          </Cartao>
        </div>
      </div>
    </>
  );
}

// Um dia a cada seis estudados, sem matéria nova.
function DiaMisto({ x }) {
  const { bib, cargo: c, abrirRegistro, ir, revisar } = useApp(), port = c.materias.find((e) => /portugu/i.test(e.nome)) || c.materias[0];
  const o = {
    mistas: ["Questões misturadas da semana", x.mats.length ? x.mats.map((e) => e.nome).join(", ") : "Uma lista com todas as matérias", { caderno: true }],
    fracos: ["Pontos fracos", x.fracos.length ? x.fracos.map((f) => `${bib.topicos.get(f.k).t} (${f.a}%)`).join("; ") : "Ainda não há tópico abaixo de 80%. Use o tempo no caderno de erros", x.fracos[0] ? { e: x.fracos[0].e.id, k: x.fracos[0].k, t: "questoes" } : null],
    redacao: ["Redação", "Um texto no formato da discursiva do edital. Registre em Português, sem tópico", { e: port.id, t: "questoes" }],
  };
  return (
    <>
      <p className="nota">Dia misto: você fez seis dias de estudo, então hoje não entra matéria nova.</p>
      <div className="linha passo ponta"><span><b>Revisão</b><small>{hm(x.rev)}, {revisar ? `${pl(revisar, "item", "itens")} na fila` : "nada na fila hoje"}</small></span>{revisar > 0 && <button type="button" className="botao claro" onClick={() => ir("revisoes")}>Revisar</button>}</div>
      {x.partes.map(([k, m], i) => <div className="linha passo item-misto" key={k}><b className="n">{i + 1}</b><span><b>{o[k][0]}</b><small>{hm(m)}. {o[k][1]}.</small></span><div className="acoes"><button type="button" className="botao claro" onClick={() => (o[k][2] ? abrirRegistro(o[k][2]) : ir("revisoes"))}>{o[k][2] ? "Registrar" : "Ver erros"}</button></div></div>)}
      <div className="linha passo ponta"><span><b>Fechamento</b><small>{hm(x.fim)}, registrar o que fez e olhar os erros do dia</small></span></div>
    </>
  );
}
