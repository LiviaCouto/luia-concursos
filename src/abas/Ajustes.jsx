import { useState } from "react";
import { exportar, importar, mudarCfg } from "../store.js";
import { hm, hoje, nomeCurto, num } from "../lib.js";
import { Campo, Cartao, useApp } from "../ui.jsx";

export default function Preferencias() {
  const { cf, ativos, estado, avisar, sair, ir } = useApp();
  const [f, setF] = useState({ nome: cf.nome, inicial: cf.inicial, minimo: String(cf.minimo), maxRev: String(cf.maxRev), frase: cf.frase }), set = (o) => setF((x) => ({ ...x, ...o }));
  const salvar = (e) => { e.preventDefault(); mudarCfg({ nome: f.nome.trim().slice(0, 60), inicial: f.inicial, minimo: Math.min(100, Math.round(num(f.minimo))), maxRev: Math.min(100, Math.round(num(f.maxRev))) || 8, frase: f.frase }); avisar("Preferências salvas"); };
  const baixar = async () => { try { await exportar(`estudos-${hoje()}.json`); } catch (e) { if (e?.code !== "declined") avisar("Não consegui baixar agora"); } };
  const restaurar = async (e) => {
    const arq = e.target.files[0]; e.target.value = "";
    if (!arq) return;
    try { importar(await arq.text()); avisar("Dados restaurados"); } catch { avisar("Esse arquivo não é uma cópia deste app"); }
  };
  const semana = cf.dias.reduce((a, b) => a + b, 0);
  return (
    <>
      <Cartao titulo="Perfil e exibição">
        <form className="grade pref" onSubmit={salvar}>
          <Campo nome="Seu nome"><input value={f.nome} maxLength={60} autoComplete="name" onChange={(e) => set({ nome: e.target.value })} /></Campo>
          <Campo nome="Concurso que abre primeiro"><select value={ativos.some((c) => c.id === f.inicial) ? f.inicial : ""} onChange={(e) => set({ inicial: e.target.value })}><option value="">O último que usei</option>{ativos.map((c) => <option key={c.id} value={c.id}>{c.orgao}, {nomeCurto(c)}</option>)}</select></Campo>
          <Campo nome="Avisar quando uma matéria ficar abaixo de (%)"><input type="number" min="0" max="100" inputMode="numeric" value={f.minimo} onChange={(e) => set({ minimo: e.target.value })} /></Campo>
          <Campo nome="Máximo de revisões por dia"><input type="number" min="1" max="100" inputMode="numeric" value={f.maxRev} onChange={(e) => set({ maxRev: e.target.value })} /></Campo>
          <label className="marca largo"><input type="checkbox" checked={f.frase} onChange={(e) => set({ frase: e.target.checked })} />Mostrar a frase do dia em Hoje</label>
          <button className="botao">Salvar preferências</button>
        </form>
      </Cartao>
      <Cartao titulo="Metas e rotina" texto={`${hm(semana)} e ${Math.round((semana * cf.iph) / 60)} questões por semana.`} acao={<button type="button" className="botao claro" onClick={() => ir("planejamento")}>Mudar</button>} />
      {/* Com login, tudo fica na conta. A cópia em arquivo só faz sentido sem ela. */}
      {!sair && <Cartao titulo="Cópia de segurança" texto={estado}>
        <div className="grade"><button type="button" className="botao claro" onClick={baixar}>Baixar meus dados</button><Campo nome="Restaurar de um arquivo"><input type="file" accept=".json,application/json" onChange={restaurar} /></Campo></div>
        <p className="mudo peq">Restaurar junta o arquivo com o que já está aqui. Se a mesma informação existir nos dois, vale a do arquivo.</p>
      </Cartao>}
      {sair && <Cartao titulo="Conta" texto={`${estado.replace(/\.$/, "")}. Seu progresso aparece em qualquer aparelho em que você entrar.`} acao={<button type="button" className="botao claro" onClick={sair}>Sair da conta</button>} />}
    </>
  );
}
