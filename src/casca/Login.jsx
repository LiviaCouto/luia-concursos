import { useState } from "react";
import logo from "../marca/logo-vertical.svg";
import { entrar, linkVencido, novaSenha, recuperar } from "../nuvem.js";
import { Campo, Icone } from "../ui.jsx";

// Formas em cor lisa, sem degradê nem textura.
const Arte = () => (
  <div className="login-arte">
    <svg viewBox="0 0 960 1080" preserveAspectRatio="xMinYMax slice" aria-hidden="true">
      <path fill="var(--salvia-clara)" d="M0 0h960v1080H0z" />
      <path fill="var(--terra-clara)" d="M960 250C800 215 610 285 535 420c-95 170-35 330 105 430 100 72 215 95 320 130z" />
      <path fill="#b9c9b6" d="M170 1080c-20-190 5-395 130-485 95-68 190-40 270 15 105 72 110 175 165 245 60 76 160 100 225 165v60z" />
      <path fill="var(--terra)" d="M960 905c-70-45-155-35-200 25-32 43-38 100-34 150h234z" />
      <path fill="var(--salvia)" d="M0 850c70-50 110-105 165-150 62-50 120 5 175 40 60 38 125 45 175 105 58 70 68 160 55 235H0z" />
    </svg>
    <p>Vários editais.<br />Um caminho só.</p>
  </div>
);
const Moldura = ({ titulo, texto, enviar, children }) => (
  <main className="login"><Arte /><form onSubmit={enviar}><img src={logo} alt="Luia Concursos" /><div><h1>{titulo}</h1><p className="mudo">{texto}</p></div>{children}</form></main>
);
function CampoSenha({ nome, valor, mudar, auto, acao }) {
  const [ver, setVer] = useState(false);
  return <div className="senha">{acao}<Campo nome={nome}><input type={ver ? "text" : "password"} autoComplete={auto} required minLength={auto === "new-password" ? 8 : undefined} value={valor} onChange={(e) => mudar(e.target.value)} /></Campo>
    <button type="button" className="olho" aria-label={ver ? "Esconder senha" : "Mostrar senha"} aria-pressed={ver} onClick={() => setVer(!ver)}><Icone nome={ver ? "olhoFechado" : "olho"} /></button></div>;
}

export default function Login() {
  const [f, setF] = useState({ email: "", senha: "" }), [erro, setErro] = useState(linkVencido ? "O link de senha venceu ou já foi usado. Peça outro em Esqueci minha senha." : ""), [indo, setIndo] = useState(false), [esqueci, setEsqueci] = useState(false), [ok, setOk] = useState(false);
  const enviar = async (e) => {
    e.preventDefault(); setErro(""); setIndo(true);
    const m = esqueci ? await recuperar(f.email.trim()) : await entrar(f.email.trim(), f.senha);
    if (m) setErro(m); else if (esqueci) setOk(true);
    if (m || esqueci) setIndo(false);
  };
  const modo = (v) => { setEsqueci(v); setErro(""); setOk(false); };
  return (
    <Moldura titulo={esqueci ? "Recuperar senha" : "Que bom ter você de volta"} texto={esqueci ? "Você recebe um link para criar outra senha." : "Entre para continuar seus estudos."} enviar={enviar}>
      <Campo nome="E-mail"><input type="email" autoComplete="username" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Campo>
      {!esqueci && <CampoSenha nome="Senha" auto="current-password" valor={f.senha} mudar={(senha) => setF({ ...f, senha })} acao={<button type="button" className="link" onClick={() => modo(true)}>Esqueci minha senha</button>} />}
      {erro && <p className="erro" role="alert">{erro}</p>}
      {ok && <p className="nota" role="status">Se este e-mail tem acesso, o link chega em alguns minutos. Confira também o spam.</p>}
      <button className="botao" disabled={indo}>{esqueci ? (indo ? "Enviando" : "Enviar link") : indo ? "Entrando" : "Entrar"}</button>
      {esqueci && <button type="button" className="link" onClick={() => modo(false)}>Voltar para a entrada</button>}
    </Moldura>
  );
}

export function NovaSenha() {
  const [s, setS] = useState(""), [erro, setErro] = useState(""), [indo, setIndo] = useState(false);
  const enviar = async (e) => { e.preventDefault(); setErro(""); setIndo(true); const m = await novaSenha(s); if (m) { setErro(m); setIndo(false); } };
  return (
    <Moldura titulo="Criar nova senha" texto="Use pelo menos 8 caracteres." enviar={enviar}>
      <CampoSenha nome="Nova senha" auto="new-password" valor={s} mudar={setS} />
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="botao" disabled={indo}>{indo ? "Salvando" : "Salvar senha"}</button>
    </Moldura>
  );
}
