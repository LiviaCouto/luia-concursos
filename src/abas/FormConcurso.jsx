import { useState } from "react";
import { gravar } from "../store.js";
import { AREAS, STATUS, ehData, hoje, linkSeguro, normal, novoId } from "../lib.js";
import { NOMES_PARTES } from "../data/cargos.js";
import { useCamada } from "../rota.js";
import { Campo, Cartao, SairSemSalvar, Selo, useApp } from "../ui.jsx";

const VAZIO = { orgao: "", cargo: "", curto: "", area: "TI", status: "edital", banca: "", vagas: "", salario: "", inscDe: "", inscAte: "", prova: "", link: "", obs: "", saldo: false, disc: false, datas: [], materias: [] };

export default function FormConcurso({ inicial, fechar }) {
  const { items, bib, trocar, avisar } = useApp();
  const [f, setF] = useState(() => ({ ...VAZIO, ...inicial }));
  // Matérias e tópicos criados aqui só são gravados ao salvar.
  const [novas, setNovas] = useState({});          // id da matéria -> { n?, t: [{id, t}] }
  const [nome, setNome] = useState(""), [aberta, setAberta] = useState(null);
  const agora = JSON.stringify([f, novas, nome]), [original] = useState(agora), camada = useCamada({ tela: true, fechar, sujo: () => agora !== original });
  const set = (o) => setF((x) => ({ ...x, ...o }));
  const texto = (rot, k, extra = {}) => <Campo nome={rot} largo={extra.largo}><input value={f[k] || ""} type={extra.type || "text"} maxLength={extra.type ? undefined : 300} placeholder={extra.ex} onChange={(x) => set({ [k]: x.target.value })} /></Campo>;

  const topicosMat = (id) => [...(bib.mapa.get(id)?.topicos || []), ...(novas[id]?.t || [])].map((t) => ({ k: `${id}-${t.id}`, t: t.t }));
  const nomeTopico = (k) => { const i = k.indexOf("-"); return bib.topicos.get(k)?.t || novas[k.slice(0, i)]?.t.find((t) => t.id === k.slice(i + 1))?.t || ""; };
  const livres = [...bib.mapa.values()].filter((m) => !f.materias.some((e) => e.id === m.id)).sort((a, b) => a.nome.localeCompare(b.nome));
  const incluir = (e) => { set({ materias: [...f.materias, e] }); setAberta(e.id); };
  const conf = f.status === "aguardando" ? "provavel" : "edital";
  const usar = (id) => id && incluir({ id, nome: bib.mapa.get(id).nome, q: null, conf, top: topicosMat(id).map((t) => t.k) });
  const criar = () => {
    const n = nome.trim(); if (!n) return avisar("Escreva o nome da matéria");
    const igual = [...bib.mapa.values()].find((m) => normal(m.nome) === normal(n));
    if (igual) { if (f.materias.some((e) => e.id === igual.id)) return avisar("Essa matéria já está no concurso"); usar(igual.id); avisar("Essa matéria já existia, então reaproveitei"); }
    else if (Object.values(novas).some((m) => m.n && normal(m.n) === normal(n))) return avisar("Essa matéria já está no concurso");
    else { const id = "u" + novoId(); setNovas({ ...novas, [id]: { n, t: [] } }); incluir({ id, nome: n, q: null, conf, top: [] }); }
    setNome("");
  };
  const mudarMat = (id, o) => set({ materias: f.materias.map((e) => (e.id === id ? { ...e, ...o } : e)) });
  // Uma linha por tópico. Se o tópico já existe em alguma matéria, reaproveita e o progresso vem junto.
  const colar = (e, txt) => {
    const linhas = [...new Set(txt.split("\n").map((s) => s.replace(/^[\s•·*-]+/, "").replace(/^\d+(\.\d+)*[.)]?\s+/, "").trim().slice(0, 300)).filter(Boolean))];
    if (!linhas.length) return false;
    const mesma = new Map(topicosMat(e.id).map((t) => [normal(t.t), t.k])), todas = new Map([...bib.topicos].map(([k, t]) => [normal(t.t), k]));
    const criados = [], chaves = [];
    let reuso = 0;
    linhas.forEach((t) => {
      const n = normal(t), k = mesma.get(n) || todas.get(n);
      if (k) { chaves.push(k); reuso++; } else { const id = "x" + novoId(); criados.push({ id, t }); chaves.push(`${e.id}-${id}`); }
    });
    if (criados.length) setNovas({ ...novas, [e.id]: { ...novas[e.id], t: [...(novas[e.id]?.t || []), ...criados] } });
    mudarMat(e.id, { top: [...new Set([...e.top, ...chaves])] });
    avisar(`${criados.length} novos e ${reuso} reaproveitados`);
    return true;
  };
  const salvar = (ev) => {
    ev.preventDefault();
    const v = { ...f };
    for (const k of ["orgao", "cargo", "curto", "banca", "vagas", "salario", "obs"]) v[k] = (v[k] || "").trim();
    if (!v.orgao) return avisar("Escreva o nome do órgão");
    if (!v.cargo) return avisar("Escreva o cargo");
    if (v.link && !(v.link = linkSeguro(v.link))) return avisar("Esse link não parece válido");
    if (ehData(v.inscDe) && ehData(v.inscAte) && v.inscDe > v.inscAte) return avisar("A inscrição termina antes de começar");
    const m = {};
    v.datas = v.datas.filter((d) => ehData(d.de) && d.t.trim()).map((d) => ({ ...d, t: d.t.trim(), ate: ehData(d.ate) && d.ate >= d.de ? d.ate : d.de }));
    // Textos que falavam da data antiga deixam de valer quando ela muda.
    if (inicial && inicial.prova !== v.prova) v.provaTxt = "";
    if (inicial && (inicial.inscAte !== v.inscAte || inicial.inscDe !== v.inscDe)) v.inscTxt = "";
    for (const [id, x] of Object.entries(novas)) {
      if (!v.materias.some((e) => e.id === id || e.top.some((k) => k.startsWith(id + "-")))) continue;
      const antes = items["mat-" + id] || {};
      m["mat-" + id] = { ...antes, ...(x.n ? { n: x.n } : {}), t: [...(antes.t || []), ...x.t] };
    }
    const id = inicial?.id || "c" + novoId();
    v.grupo = v.grupo || id;
    v.dm = hoje();
    delete v.id; delete v.pronto;
    m["conc-" + id] = v;
    gravar(m);
    if (!inicial) trocar(id);
    avisar(inicial ? "Concurso atualizado" : "Concurso criado e selecionado");
    fechar();
  };
  const mudarData = (i, o) => set({ datas: f.datas.map((d, j) => (j === i ? { ...d, ...o } : d)) });

  return (
    <form onSubmit={salvar}>
      <SairSemSalvar camada={camada} />
      <Cartao titulo={inicial ? "Editar concurso" : "Novo concurso"} texto="Só órgão e cargo são obrigatórios." acao={<button type="button" className="botao claro" onClick={camada.sair}>Cancelar</button>}>
        <div className="grade">
          {texto("Órgão", "orgao", { ex: "Ex.: Banco Central" })}{texto("Cargo", "cargo", { ex: "Ex.: Analista de TI" })}
          <Campo nome="Área"><select value={f.area} onChange={(x) => set({ area: x.target.value })}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Campo>
          <Campo nome="Status"><select value={f.status} onChange={(x) => set({ status: x.target.value })}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Campo>
          {texto("Vagas", "vagas", { ex: "Ex.: 10 vagas + CR" })}{texto("Salário", "salario")}
          {texto("Inscrição de", "inscDe", { type: "date" })}{texto("Inscrição até", "inscAte", { type: "date" })}
          {texto("Data da prova", "prova", { type: "date" })}{texto("Banca", "banca")}
          {texto("Nome curto no seletor", "curto", { ex: "Opcional" })}{texto("Link do edital", "link")}
          <Campo nome="Observações" largo><textarea value={f.obs || ""} maxLength={1000} onChange={(x) => set({ obs: x.target.value })} /></Campo>
          <label className="marca largo"><input type="checkbox" checked={!!f.saldo} onChange={(x) => set({ saldo: x.target.checked })} />Cada erro desconta um acerto (estilo Cebraspe)</label>
          <label className="marca largo"><input type="checkbox" checked={!!f.disc} onChange={(x) => set({ disc: x.target.checked })} />Tem prova discursiva ou redação</label>
        </div>
      </Cartao>
      <Cartao titulo="Outras datas" texto="Isenção, pagamento, local de prova, resultado." acao={<button type="button" className="botao claro" onClick={() => set({ datas: [...f.datas, { id: "d" + novoId(), de: "", ate: "", t: "", d: "", acao: true }] })}>Incluir data</button>}>
        {f.datas.map((d, i) => <div className="grade caixa" key={d.id}>
          <Campo nome="O que acontece" largo><input value={d.t} maxLength={200} onChange={(x) => mudarData(i, { t: x.target.value })} /></Campo>
          <Campo nome="De"><input type="date" value={d.de} onChange={(x) => mudarData(i, { de: x.target.value })} /></Campo>
          <Campo nome="Até"><input type="date" value={d.ate} onChange={(x) => mudarData(i, { ate: x.target.value })} /></Campo>
          <button type="button" className="botao claro perigo" onClick={() => set({ datas: f.datas.filter((_, j) => j !== i) })}>Tirar data</button>
        </div>)}
      </Cartao>
      <Cartao titulo="Matérias e tópicos" texto="Reaproveite uma matéria que já existe para levar junto o que você já estudou.">
        {f.materias.map((e) => {
          const on = aberta === e.id, opcoes = [...new Set([...topicosMat(e.id).map((t) => t.k), ...e.top])];
          return <div className="caixa" key={e.id}>
            <button type="button" className="cabeca" aria-expanded={on} onClick={() => setAberta(on ? null : e.id)}><span><b>{e.nome}</b><small>{e.top.length} tópicos</small></span>{e.conf === "provavel" && <Selo tom="terra">A confirmar</Selo>}<i aria-hidden="true">{on ? "−" : "+"}</i></button>
            {on && <>
              <div className="grade">
                <Campo nome="Nome neste edital"><input value={e.nome} maxLength={120} onChange={(x) => mudarMat(e.id, { nome: x.target.value })} /></Campo>
                <Campo nome="Parte da prova"><select value={e.parte || ""} onChange={(x) => mudarMat(e.id, { parte: x.target.value })}><option value="">Não informada</option>{NOMES_PARTES.map((p) => <option key={p}>{p}</option>)}</select></Campo>
                <Campo nome="Questões na prova"><input type="number" min="0" inputMode="numeric" value={e.q ?? ""} onChange={(x) => mudarMat(e.id, { q: x.target.value ? Math.round(+x.target.value) : null })} /></Campo>
                <Campo nome="Situação dos tópicos"><select value={e.conf || "edital"} onChange={(x) => mudarMat(e.id, { conf: x.target.value })}><option value="edital">Conferidos no edital</option><option value="conferir">Conferir no edital</option><option value="provavel">A confirmar no edital</option></select></Campo>
              </div>
              {opcoes.length > 0 && <div className="acoes"><button type="button" className="botao claro" onClick={() => mudarMat(e.id, { top: opcoes })}>Marcar todos</button><button type="button" className="botao claro" onClick={() => mudarMat(e.id, { top: [] })}>Desmarcar todos</button></div>}
              <div className="opcoes">{opcoes.map((k) => <label key={k}><input type="checkbox" checked={e.top.includes(k)} onChange={(x) => mudarMat(e.id, { top: x.target.checked ? opcoes.filter((o) => o === k || e.top.includes(o)) : e.top.filter((o) => o !== k) })} />{nomeTopico(k)}</label>)}</div>
              <Colar aoIncluir={(t) => colar(e, t)} />
              <button type="button" className="botao claro perigo" onClick={() => { set({ materias: f.materias.filter((x) => x.id !== e.id) }); if (novas[e.id]) { const { [e.id]: _, ...r } = novas; setNovas(r); } }}>Tirar matéria deste concurso</button>
            </>}
          </div>;
        })}
        <div className="grade">
          <Campo nome="Usar matéria existente" largo><select value="" onChange={(x) => usar(x.target.value)}><option value="">Escolha para incluir</option>{livres.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}</select></Campo>
          <Campo nome="Ou criar uma nova"><input value={nome} maxLength={120} onChange={(x) => setNome(x.target.value)} onKeyDown={(x) => { if (x.key === "Enter") { x.preventDefault(); criar(); } }} /></Campo>
          <button type="button" className="botao claro" onClick={criar}>Criar matéria</button>
        </div>
      </Cartao>
      <div className="salvar"><button className="botao">{inicial ? "Salvar alterações" : "Criar concurso"}</button><button type="button" className="botao claro" onClick={camada.sair}>Cancelar</button></div>
    </form>
  );
}

function Colar({ aoIncluir }) {
  const [t, setT] = useState("");
  return <div className="grade"><Campo nome="Incluir tópicos, um por linha (pode colar do edital)" largo><textarea value={t} onChange={(x) => setT(x.target.value)} /></Campo><button type="button" className="botao claro" onClick={() => aoIncluir(t) && setT("")}>Incluir tópicos</button></div>;
}
