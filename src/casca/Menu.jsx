import { useMemo, useState } from "react";
import logo from "../marca/logo-branca.svg";
import simboloBranco from "../marca/simbolo-branco.svg";
import simbolo from "../marca/simbolo.svg";
import { dif, ehData, hoje, nomeCurto, noSeletor, normal, progresso, topicosDe } from "../lib.js";
import { Icone, Janela, NOMES, Voltar, useApp } from "../ui.jsx";
import { useTelaAberta, voltar } from "../rota.js";

export const prazo = (c) => {
  const n = ehData(c.prova) ? dif(hoje(), c.prova) : null;
  return n == null ? (c.status === "aguardando" ? "sem edital" : "sem data") : n < 0 ? "realizada" : n === 0 ? "é hoje" : n === 1 ? "1 dia" : `${n} dias`;
};

// Botão que mostra o concurso atual e abre a janela de troca.
function Atual() {
  const { cargo: c, setTroca } = useApp();
  return (
    <button type="button" className="atual" aria-haspopup="dialog" onClick={() => setTroca(true)}>
      <i className="ficha terra" aria-hidden="true"><Icone nome="radar" /></i>
      <span><b>{c ? c.orgao : "Nenhum concurso"}</b>{c && <em>{nomeCurto(c)}, {prazo(c)}</em>}</span>
      <Icone nome="troca" />
    </button>
  );
}
function Itens({ grupos, aoIr }) {
  const { aba, ir, revisar, avisos } = useApp(), conta = { revisoes: revisar, avisos: avisos.novos.length + avisos.mudancas.length };
  return grupos.map((g, i) => (
    <div className="grupo" key={i}>{g.map(([id, nome]) => (
      <button key={id} type="button" title={nome} aria-current={aba === id ? "page" : undefined} onClick={() => { aoIr?.(); ir(id); }}>
        <Icone nome={id} /><span>{nome}</span>{conta[id] > 0 && <i>{conta[id]}</i>}
      </button>))}
    </div>
  ));
}

export function Lateral({ grupos }) {
  const { sair } = useApp();
  const [curta, setCurta] = useState(() => { try { return localStorage.getItem("luia-menu") === "curto"; } catch { return false; } });
  const recolher = () => { setCurta(!curta); try { localStorage.setItem("luia-menu", curta ? "" : "curto"); } catch { /* vale só agora */ } };
  return (
    <aside className={curta ? "lateral curta" : "lateral"}>
      <div className="lateral-topo"><img src={curta ? simboloBranco : logo} alt="Luia Concursos" /><button type="button" aria-label={curta ? "Abrir menu" : "Recolher menu"} aria-expanded={!curta} onClick={recolher}><Icone nome="painel" /></button></div>
      <Atual />
      <nav aria-label="Menu"><Itens grupos={grupos} /></nav>
      {sair && <button type="button" className="sair" onClick={sair}><Icone nome="sair" /><span>Sair</span></button>}
    </aside>
  );
}

export function MenuCelular({ grupos }) {
  const { aba, ir, cargo, abrirRegistro, sair, revisar } = useApp();
  const [aberto, setAberto] = useState(false), principais = ["hoje", "conteudo", "revisoes"];
  const botao = (id, nome) => <button type="button" aria-current={aba === id ? "page" : undefined} onClick={() => ir(id)}><Icone nome={id} /><span>{nome}</span>{id === "revisoes" && revisar > 0 && <i>{revisar}</i>}</button>;
  return (
    <>
      <div className="barra-topo"><img src={simbolo} alt="Luia Concursos" /><Atual /></div>
      <nav className="rodape" aria-label="Menu principal">
        {botao("hoje", "Hoje")}{botao("conteudo", "Conteúdo")}
        <button type="button" className="mais" disabled={!cargo?.materias.length} onClick={() => abrirRegistro()}><Icone nome="mais" /><span>Registrar</span></button>
        {botao("revisoes", "Revisões")}
        <button type="button" aria-haspopup="dialog" aria-current={principais.includes(aba) ? undefined : "page"} onClick={() => setAberto(true)}><Icone nome="menu" /><span>Menu</span></button>
      </nav>
      {aberto && <Janela titulo="Menu" fechar={() => setAberto(false)}>
        <div className="menu-lista"><Itens grupos={grupos} aoIr={() => setAberto(false)} />{sair && <div className="grupo"><button type="button" onClick={sair}><Icone nome="sair" /><span>Sair</span></button></div>}</div>
      </Janela>}
    </>
  );
}

export function TrocarConcurso() {
  const { ativos, cargo, items, trocar, ir, setTroca } = useApp();
  const [b, setB] = useState(""), fechar = () => setTroca(false), h = hoje();
  const progs = useMemo(() => new Map(ativos.map((c) => [c.id, progresso(items, topicosDe(c)).p1])), [ativos, items]);
  const l = ativos.filter((c) => noSeletor(c) && normal(`${c.orgao} ${c.cargo} ${c.curto || ""} ${c.banca || ""}`).includes(normal(b)));
  const grupos = [["Com prova marcada", l.filter((c) => ehData(c.prova) && c.prova >= h)], ["Sem data de prova", l.filter((c) => !ehData(c.prova))], ["Prova realizada", l.filter((c) => ehData(c.prova) && c.prova < h)]].filter((g) => g[1].length);
  return (
    <Janela titulo="Trocar de concurso" fechar={fechar} rodape={<>
      <button type="button" className="botao claro" onClick={() => { fechar(); ir("radar"); }}>Ver todos no Radar</button>
      <button type="button" className="botao claro" onClick={() => { fechar(); ir("radar", "novo"); }}>Novo concurso</button></>}>
      <input type="search" placeholder="Buscar por órgão, cargo ou banca" aria-label="Buscar concurso" value={b} onChange={(e) => setB(e.target.value)} />
      {grupos.map(([nome, lista]) => <div className="troca" key={nome}><h3>{nome}</h3>
        {lista.map((c) => <button key={c.id} type="button" aria-pressed={c.id === cargo?.id} onClick={() => { trocar(c.id); fechar(); }}>
          <span><b>{c.orgao}</b><small>{c.cargo}</small></span>
          <span className="lado"><b>{prazo(c)}</b><small>{progs.get(c.id)}% estudado</small></span>
        </button>)}</div>)}
      {!l.length && <p className="vazio">Nenhum concurso encontrado.</p>}
    </Janela>
  );
}

export function Cabecalho({ titulo }) {
  const { cargo, cf, ir, abrirRegistro, aba, antes, cron } = useApp(), tela = useTelaAberta(), emHoje = aba === "hoje";
  // Dentro de um formulário, volta para a tela dele. Nas telas, para a anterior ou para Hoje.
  const volta = tela ? <Voltar para={NOMES[aba]} aoTocar={tela.sair} /> : !emHoje && <Voltar para={NOMES[antes] || NOMES.hoje} aoTocar={() => (antes ? voltar() : ir("hoje"))} />;
  return (
    <>{volta}<header className={emHoje ? "cabecalho em-hoje" : "cabecalho"}>
      <h1>{titulo}</h1>
      {cargo?.materias.length > 0 && <div className={emHoje ? "botoes" : "botoes so-pc"}>{!cron && <button type="button" className="botao claro" aria-label="Cronômetro" onClick={() => ir("hoje", "cron")}><Icone nome="timer" /><span className="so-pc">Cronômetro</span></button>}
        {emHoje ? <button type="button" className="botao" onClick={() => ir("hoje", "outra")}><Icone nome="mais" />Estudar outra matéria</button> : <button type="button" className="botao" onClick={() => abrirRegistro()}><Icone nome="mais" />Registrar</button>}</div>}
      <button type="button" className="pessoa" aria-label="Preferências" onClick={() => ir("ajustes")}>
        {cf.nome && <span><b>{cf.nome}</b></span>}<i aria-hidden="true">{cf.nome ? iniciais(cf.nome) : <Icone nome="ajustes" />}</i>
      </button>
    </header></>
  );
}
const iniciais = (n) => { const p = n.trim().split(/\s+/); return (p[0][0] + (p.length > 1 ? p.at(-1)[0] : "")).toUpperCase(); };
