import { useEffect, useMemo, useRef, useState } from "react";
import { App as Contexto } from "./ui.jsx";
import { conectar, gravar, mudarCfg, useDados } from "./store.js";
import { comLogin, sair as sairDaConta, useSessao } from "./nuvem.js";
import { de, fecharTela, irPara, pedir, useVoltar } from "./rota.js";
import { central, useAvisos } from "./avisos.js";
import { useVersaoNova } from "./versao.js";
import { biblioteca, concursos, configuracao, filaRevisao, hoje, noSeletor } from "./lib.js";
import { Cabecalho, Lateral, MenuCelular, TrocarConcurso } from "./casca/Menu.jsx";
import { Cronometro, RegistrarEstudo, guardarCronometro, lerCronometro } from "./casca/Registrar.jsx";
import Login, { NovaSenha } from "./casca/Login.jsx";
import Hoje from "./abas/Hoje.jsx";
import Dashboard from "./abas/Dashboard.jsx";
import Conteudo from "./abas/Conteudo.jsx";
import Planejamento from "./abas/Planejamento.jsx";
import Revisoes from "./abas/Revisoes.jsx";
import Historico from "./abas/Historico.jsx";
import Desempenho from "./abas/Desempenho.jsx";
import Datas from "./abas/Datas.jsx";
import Avisos from "./abas/Avisos.jsx";
import Radar from "./abas/Radar.jsx";
import Preferencias from "./abas/Ajustes.jsx";

const GRUPOS = [
  [["hoje", "Hoje", Hoje], ["dashboard", "Dashboard", Dashboard]],
  [["conteudo", "Conteúdo", Conteudo], ["planejamento", "Planejamento", Planejamento], ["revisoes", "Revisões", Revisoes], ["historico", "Histórico", Historico], ["desempenho", "Desempenho", Desempenho], ["datas", "Datas", Datas]],
  [["avisos", "Avisos", Avisos], ["radar", "Radar", Radar], ["ajustes", "Preferências", Preferencias]],
];
const ABAS = GRUPOS.flat(), GERAIS = ["dashboard", "avisos", "radar", "ajustes"];
const TEXTOS = {
  hoje: "Seu dia de estudo em um só lugar", conteudo: "Tópicos do edital e o que já foi estudado", planejamento: "Quanto e o que estudar em cada dia", revisoes: "Cada estudo volta na hora certa",
  historico: "Tudo o que você já registrou", desempenho: "Acompanhe sua evolução nos estudos", datas: "Prazos e etapas do concurso", dashboard: "Como você está estudando", avisos: "Novidades e mudanças de data", radar: "Seus concursos, mestrados e cursos", ajustes: "Seu nome, suas metas e seus dados",
};
const abaDoLink = () => { const h = location.hash.slice(1); return ABAS.some((a) => a[0] === h) ? h : "hoje"; };

export default function Sistema() {
  const sessao = useSessao();
  if (sessao === "abrindo") return <p className="vazio carregando">Abrindo</p>;
  if (sessao === "nova") return <NovaSenha />;
  return sessao === "fora" ? <Login /> : <Painel />;
}

function Painel() {
  const { items, estado } = useDados();
  const [aba, setAba] = useState(abaDoLink), [pedido, setPedido] = useState(null), [aviso, setAviso] = useState(""), [dia, setDia] = useState(hoje);
  const [troca, setTroca] = useState(false), [trocou, setTrocou] = useState(false), [registro, setRegistro] = useState(null), [cron, mudarCron] = useState(lerCronometro);
  const t = useRef(), nova = useVersaoNova();
  useEffect(() => { conectar(); }, []);
  const [antes, setAntes] = useState(de);
  useVoltar(() => { const v = abaDoLink(); if (v !== aba) setPedido(null); setAba(v); setAntes(de()); });
  // Vira o dia mesmo com o app aberto.
  useEffect(() => { const i = setInterval(() => setDia(hoje()), 60000); return () => clearInterval(i); }, []);

  const bib = useMemo(() => biblioteca(items), [items]);
  const chegou = useAvisos(), avisos = useMemo(() => central(items, concursos(items, bib), chegou.avisos), [items, bib, dia, chegou]);
  const todos = avisos.todos;
  const cf = configuracao(items), ativos = todos.filter((c) => !c.arq);
  const cargo = (!trocou && ativos.find((c) => c.id === cf.inicial)) || ativos.find((c) => c.id === cf.sel) || ativos.find(noSeletor) || ativos[0] || null;
  const revisar = cargo ? filaRevisao(items, cargo).hoje.length : 0;

  const avisar = (m) => { setAviso(m); clearTimeout(t.current); t.current = setTimeout(() => setAviso(""), 2800); };
  // Tocar no menu da própria tela fecha o formulário que estiver aberto nela.
  const ir = (v, p = null) => {
    if (v === aba && !p) { fecharTela(); return scrollTo(0, 0); }
    pedir(() => { if (v !== aba) { irPara(v, aba); setAntes(aba); } setAba(v); setPedido(p); scrollTo(0, 0); });
  };
  const trocar = (id) => { setTrocou(true); mudarCfg({ sel: id }); };
  const marcar = (k, x, v) => gravar({ ["top-" + k]: { ...items["top-" + k], [x]: v } });
  const setCron = (o) => { guardarCronometro(o); mudarCron(o); };
  const abrirRegistro = (d = {}) => setRegistro(d);
  const sair = comLogin ? async () => { if (!(await sairDaConta())) avisar("Ainda há dados para enviar. Confira a internet e tente de novo."); } : null;
  const [, nome, Tela] = ABAS.find((a) => a[0] === aba);

  return (
    <Contexto.Provider value={{ items, estado, bib, todos, ativos, cargo, cf, aba, pedido, revisar, avisos, antes, limparPedido: () => setPedido(null), cron, setCron, avisar, ir, trocar, marcar, setTroca, abrirRegistro, sair }}>
      <Lateral grupos={GRUPOS} />
      <MenuCelular grupos={GRUPOS} />
      <main>
        <Cabecalho titulo={aba === "hoje" && cf.nome ? `Olá, ${cf.nome.split(" ")[0]}` : nome} texto={TEXTOS[aba]} />
        {nova && <div className="faixa-alerta novidade"><span>O site tem uma versão nova. Salve o que estiver aberto e atualize. O cronômetro continua contando.</span><button type="button" className="botao claro" onClick={() => location.reload()}>Atualizar</button></div>}
        {cargo || GERAIS.includes(aba) ? <Tela key={GERAIS.includes(aba) ? aba + (pedido || "") : `${aba}-${cargo?.id}`} /> : <p className="vazio">Todos os concursos estão arquivados. Abra o Radar para trazer um de volta.</p>}
      </main>
      <Cronometro />
      {troca && <TrocarConcurso />}
      {registro && cargo?.materias.length > 0 && <RegistrarEstudo key={cargo.id} dados={registro} fechar={() => setRegistro(null)} />}
      <div className={aviso ? "aviso on" : "aviso"} role="status" popover="manual" ref={(e) => { if (e?.showPopover) { if (e.matches(":popover-open")) e.hidePopover(); if (aviso) e.showPopover(); } }}>{aviso}</div>
    </Contexto.Provider>
  );
}
