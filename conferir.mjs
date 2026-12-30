// Confere avisos.json antes de enviar: node conferir.mjs
import { readFileSync } from "node:fs";
const o = JSON.parse(readFileSync(new URL("./avisos.json", import.meta.url), "utf8")), erros = [], ids = new Set();
const CAMPOS = new Set("id tipo grupo titulo concurso cargo area resumo data_aviso inicio_inscricao prazo_inscricao data_prova situacao fonte_oficial banca vagas salario taxa requisitos cidade instituicao programa linha_de_pesquisa modalidade formato_das_aulas etapas_selecao bolsa curso carga_horaria certificado inicio_aulas".split(" "));
const data = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v)) && new Date(v).toISOString().slice(0, 10) === v;
if (!data(o.atualizado_em)) erros.push("atualizado_em inválido");
for (const a of o.avisos) {
  const e = (m) => erros.push(`${a.id || a.titulo}: ${m}`);
  if (!/^[a-z0-9-]{3,120}$/.test(a.id || "")) e("id inválido");
  if (ids.has(a.id)) e("id repetido"); ids.add(a.id);
  if (!["concurso", "mestrado", "curso"].includes(a.tipo)) e("tipo inválido");
  if (a.tipo === "curso" && !(a.instituicao && a.curso && ["TI", "Educação"].includes(a.area))) e("curso precisa de instituicao, curso e area TI ou Educação");
  if (!a.titulo) e("sem titulo");
  if (!data(a.data_aviso)) e("data_aviso inválida");
  for (const k of ["inicio_inscricao", "prazo_inscricao", "data_prova"]) if (a[k] && !data(a[k])) e(k + " inválida");
  for (const [k, v] of Object.entries(a)) { if (!CAMPOS.has(k)) e("campo desconhecido: " + k); if (typeof v !== "string") e(k + " precisa ser texto"); }
  if (a.fonte_oficial && !/^https?:\/\/\S+$/.test(a.fonte_oficial)) e("fonte_oficial inválida");
}
console.log(erros.length ? erros.join("\n") : `ok, ${o.avisos.length} avisos`); process.exit(erros.length ? 1 : 0);
