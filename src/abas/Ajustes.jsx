import { useState } from "react";
import { exportar, gravar, importar, mudarCfg } from "../store.js";
import { DIAS, ehData, hoje, num, rotinaDe } from "../lib.js";
import { Campo, Cartao, useApp } from "../ui.jsx";

const ORDEM = [1, 2, 3, 4, 5, 6, 0];
export default function Ajustes() {
  const { items, cargo: c, cf, estado, avisar } = useApp();
  const [f, setF] = useState({ dias: cf.dias.map(String), iph: String(cf.iph), ini: cf.ini });
  const salvar = (e) => {
    e.preventDefault();
    const dias = f.dias.map((d) => Math.min(900, Math.round(num(d))));
    if (!dias.some(Boolean)) return avisar("Deixe pelo menos um dia de estudo");
    if (!ehData(f.ini)) return avisar("Escolha a data de começo");
    mudarCfg({ dias, iph: Math.round(num(f.iph)) || 20, ini: f.ini }); avisar("Tempo de estudo salvo");
  };
  const baixar = async () => { try { await exportar(`estudos-${hoje()}.json`); } catch (e) { if (e?.code !== "declined") avisar("Não consegui baixar agora"); } };
  const restaurar = async (e) => {
    const arq = e.target.files[0]; e.target.value = "";
    if (!arq) return;
    try { importar(await arq.text()); avisar("Dados restaurados"); } catch { avisar("Esse arquivo não é uma cópia deste app"); }
  };
  const rot = c ? rotinaDe(items, c, cf.dias) : [];
  const mudar = (d, id, on) => gravar({ ["rot-" + c.id]: { d: rot.map((l, i) => (i !== d ? l : on ? [...l, id] : l.filter((x) => x !== id))) } });
  return (
    <>
      <Cartao titulo="Tempo de estudo" texto="Minutos por dia, para qualquer cargo. Coloque 0 nos dias de folga.">
        <form className="grade" onSubmit={salvar}>
          {ORDEM.map((d) => <Campo nome={DIAS[d]} key={d}><input type="number" min="0" max="900" step="5" inputMode="numeric" value={f.dias[d]} onChange={(x) => setF({ ...f, dias: f.dias.map((v, i) => (i === d ? x.target.value : v)) })} /></Campo>)}
          <Campo nome="Questões por hora"><input type="number" min="1" inputMode="numeric" value={f.iph} onChange={(x) => setF({ ...f, iph: x.target.value })} /></Campo>
          <Campo nome="Começo do plano"><input type="date" value={f.ini} onChange={(x) => setF({ ...f, ini: x.target.value })} /></Campo>
          <button className="botao largo">Salvar tempo</button>
        </form>
      </Cartao>
      {c && c.materias.length > 0 && <Cartao titulo="Rotina da semana" texto={`Matérias de cada dia para ${c.orgao}, ${c.curto || c.cargo}. Toque em um dia para mudar.`} acao={items["rot-" + c.id] && <button type="button" className="botao claro" onClick={() => { gravar({ ["rot-" + c.id]: null }); avisar("Rotina padrão de volta"); }}>Usar a padrão</button>}>
        {ORDEM.map((d) => <details className="dia" key={d}>
          <summary><b>{DIAS[d]}</b><span>{!cf.dias[d] ? "Folga" : rot[d].map((id) => c.materias.find((e) => e.id === id).nome).join(", ") || "Livre"}</span></summary>
          <div className="opcoes">{c.materias.map((e) => <label key={e.id}><input type="checkbox" checked={rot[d].includes(e.id)} onChange={(x) => mudar(d, e.id, x.target.checked)} />{e.nome}</label>)}</div>
        </details>)}
      </Cartao>}
      <Cartao titulo="Cópia de segurança" texto={estado}>
        <div className="grade"><button type="button" className="botao claro" onClick={baixar}>Baixar meus dados</button><Campo nome="Restaurar de um arquivo"><input type="file" accept=".json,application/json" onChange={restaurar} /></Campo></div>
        <p className="mudo peq">Restaurar junta o arquivo com o que já está aqui. Se a mesma informação existir nos dois, vale a do arquivo.</p>
      </Cartao>
    </>
  );
}
