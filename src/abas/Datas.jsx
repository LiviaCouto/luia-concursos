import { gravar } from "../store.js";
import { bs, chaveData, cronograma, emDias, hoje, linkSeguro } from "../lib.js";
import { Cartao, Selo, Vazio, useApp } from "../ui.jsx";

export default function Datas() {
  const { items, cargo: c } = useApp(), h = hoje(), l = cronograma(c), site = linkSeguro(c.link);
  return (
    <Cartao titulo="Cronograma" texto={`${c.orgao}, ${c.cargo}. As datas podem mudar, confira no site da banca.`} acao={site && <a className="botao claro" href={site} target="_blank" rel="noopener noreferrer">Abrir site</a>}>
      {l.map((d) => {
        const k = chaveData(c, d.id), ok = !!items[k]?.ok, passou = d.ate < h, aberto = d.de <= h && !passou;
        return (
          <div className={ok || passou ? "data passou" : "data"} key={d.id}>
            <b>{bs(d.de)}{d.ate !== d.de && <small>a {bs(d.ate)}</small>}</b>
            <span>{d.t}{d.d && <small>{d.d}</small>}</span>
            <Selo tom={ok ? "ok" : aberto ? "alerta" : ""}>{ok ? "Feito" : aberto ? (d.ate === h ? "termina hoje" : "aberto") : emDias(d.de)}</Selo>
            {d.acao && <button type="button" className="botao claro" onClick={() => gravar({ [k]: ok ? null : { ok: true } })}>{ok ? "Desfazer" : "Já fiz"}</button>}
          </div>
        );
      })}
      {!l.length && <Vazio>{c.status === "aguardando" ? "O edital ainda não saiu, então não há datas." : "Nenhuma data cadastrada. Use Editar no Radar."}</Vazio>}
    </Cartao>
  );
}
