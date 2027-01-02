// Concursos que já vêm cadastrados. Tudo aqui pode ser editado ou arquivado dentro do app.
//
// m(id, "0-16,adm:14", questões, conf, nome)
//   tópicos: posições na biblioteca; "adm:14" puxa o tópico 14 de outra matéria.
//   conf: "edital"   = tópicos lidos no edital
//         "conferir" = matéria do edital, tópicos resumidos ou montados para estudo
//         "provavel" = edital ainda não saiu
function m(id, lista, q = null, conf = "edital", nome = "") {
  const top = [];
  for (const parte of lista.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [mat, faixa] = parte.includes(":") ? parte.split(":") : [id, parte];
    const [a, b] = faixa.split("-").map(Number);
    for (let i = a; i <= (b ?? a); i++) top.push(`${mat}-${i}`);
  }
  return { id, nome, q, conf, top };
}

const LGPD = "dados:1-6";
const C = "conferir", P = "provavel";

const ANPD_BASICOS = [m("port", "0-19"), m("etica", "0-4"), m("reg", "0-17"), m("adm", "0-19"), m("dados", "0-24")];
const ANPD_DATAS = [
  { id: "foto", de: "2027-01-26", ate: "2027-01-27", t: "Conferir se a foto foi aceita", d: "Se não foi, reenvie nesse prazo, até as 18h de 27/1.", acao: true },
  { id: "isen", de: "2027-02-03", ate: "2027-02-05", t: "Resultado provisório da isenção", d: "Só para quem pediu. Recurso em 4 e 5/2 e resultado final em 17/2." },
  { id: "pag", de: "2027-02-19", ate: "2027-02-19", t: "Último dia para pagar a taxa de R$ 160", d: "", acao: true },
  { id: "loc", de: "2027-04-02", ate: "2027-04-02", t: "Edital que informa a consulta ao local de prova", d: "Consulte seu local no site do Cebraspe.", acao: true },
  { id: "gab", de: "2027-04-20", ate: "2027-04-23", t: "Gabarito preliminar e padrão de resposta", d: "A partir das 19h de 20/4. Recursos em 22 e 23/4." },
  { id: "obj", de: "2027-05-19", ate: "2027-05-19", t: "Resultado final da objetiva", d: "" },
  { id: "conv", de: "2027-06-04", ate: "2027-06-04", t: "Convocação para os procedimentos das cotas", d: "" },
  { id: "cota", de: "2027-06-13", ate: "2027-06-13", t: "Confirmação da autodeclaração de pretos e pardos", d: "Só para quem concorre por essa cota.", acao: true },
  { id: "disc", de: "2027-07-12", ate: "2027-07-12", t: "Resultado final das cotas e provisório da discursiva", d: "" },
];
const anpd = {
  grupo: "anpd", orgao: "ANPD", banca: "Cebraspe", status: "edital", saldo: true, salario: "R$ 17.726,42",
  inscDe: "2026-12-28", inscAte: "2027-01-25", prova: "2027-04-18",
  inscTxt: "Das 10h de 28/12 às 18h de 25/1. Inclui o pedido de isenção da taxa.",
  provaTxt: "À tarde, com 5 horas de duração. Leve caneta preta de material transparente.",
  link: "http://www.cebraspe.org.br/concursos/anpd_26", datas: ANPD_DATAS,
};

const BC_DATAS = [
  { id: "isen", de: "2027-01-04", ate: "2027-01-06", t: "Pedido de isenção da taxa", d: "Das 16h de 4/1 às 18h de 6/1.", acao: true },
  { id: "pag", de: "2027-02-05", ate: "2027-02-05", t: "Último dia para pagar a taxa", d: "", acao: true },
  { id: "loc", de: "2027-04-05", ate: "2027-04-05", t: "Divulgação dos locais de prova", d: "", acao: true },
];
const bc = {
  grupo: "bc", orgao: "Banco Central", banca: "FGV", area: "Qualquer formação", status: "edital",
  inscDe: "2027-01-04", inscAte: "2027-02-04", prova: "2027-04-11",
  inscTxt: "Das 16h de 4/1 às 18h de 4/2.", link: "https://conhecimento.fgv.br/concursos/bcb26", datas: BC_DATAS,
};
const BC_AUD_GERAIS = [
  m("port", "0-16", 10, C), m("ingles", "0-3", 8, C), m("rlm", "0-8", 6, C),
  m("etica", "5-7,0,adm:5,adm:14", 6, C, "Legislação e Ética"),
];

const crc = {
  grupo: "crc", orgao: "CRC-PE", banca: "Quadrix", area: "TI", status: "edital", salario: "R$ 4.908,39",
  inscDe: "2026-12-08", inscAte: "2027-01-19", prova: "2027-04-04", inscTxt: "Até as 23h de 19/1.",
  provaTxt: "De manhã, no Recife.",
  link: "https://dhg1h5j42swfq.cloudfront.net/2026/12/07145124/edital-crc-pe-estrategia-concursos.pdf",
  obs: "Os tópicos vêm de um resumo do edital. Confira o item 19 do edital.",
  datas: [{ id: "loc", de: "2027-03-30", ate: "2027-03-30", t: "Divulgação dos locais e horários de prova", d: "", acao: true }],
};
const CRC_GERAIS = [
  m("port", "0-16,20", null, C), m("rlm", "0-8,14-16", null, C), m("ingles", "0-3", null, C),
  m("crc", `0-1,etica:7,adm:14-15,adm:17,${LGPD}`, 10, C, "Legislação e Ética na Administração Pública"),
];

const TI_PROVAVEL = [
  m("bd", "0-5", null, P), m("dev", "0-5,7-8", null, P), m("redes", "0-4", null, P),
  m("seg", "0-8", null, P), m("infra", "1-6", null, P), m("gti", "0-3", null, P),
];
const prof = { area: "Educação", cargo: "Professor de Língua Portuguesa" };
const LP = "0-14";

const LISTA = [
  { ...anpd, id: "anpd3", cargo: "Especialista em Regulação, Qualquer Formação", curto: "Qualquer Formação", area: "Qualquer formação", vagas: "10 vagas, até 62 aprovados",
    materias: [...ANPD_BASICOS, m("riscos", "0-13"), m("metod", "0-19"), m("ppd", "0-10"), m("gestao", "0-20"), m("const", "0-5", null, "edital", "Direito Constitucional e Administrativo")],
    rotina: [["port"], ["dados"], ["gestao"], ["adm", "const"], ["riscos", "ppd"], ["reg", "etica"], ["metod"]] },
  { ...anpd, id: "anpd1", cargo: "Especialista em Regulação, Dados e Regulação", curto: "Dados e Regulação", area: "TI", vagas: "10 vagas, até 66 aprovados",
    materias: [...ANPD_BASICOS, m("estat", "0-12", null, "edital", "Estatística, programação e análise de dados"), m("ia", "1-3,5-7,10-15", null, "edital", "Aprendizado de máquina e IA"), m("cdados", "0-9,bd:0-2,bd:4,bd:6-9", null, "edital", "Ciência de dados"), m("econ", "0-7"), m("regu", "0-5,reg:5-8,reg:11-12", null, "edital", "Regulação (específicos)")] },
  { ...bc, id: "bcdados", cargo: "Auditor, Inteligência de Dados", curto: "Auditor, Dados", area: "TI", vagas: "38 vagas", salario: "R$ 20.000,00",
    provaTxt: "Objetiva das 8h às 13h e discursiva das 16h às 20h.", obs: "Matérias e pontos são do edital. Os tópicos foram montados para estudo, confira no Anexo I.",
    materias: [...BC_AUD_GERAIS, m("bd", "0-6,9", 10, C, "Fundamentos, arquitetura, modelagem e bancos de dados"), m("dev", "0-1,5,7-8", 6, C, "Programação e engenharia de software para dados"), m("engd", "0-3,bd:7-8,infra:9", 8, C, "Engenharia, integração e processamento de dados"), m("estat", "0-7,13", 10, C, "Probabilidade, estatística, econometria e inferência"), m("cdados", "3,5", 6, C, "Análise, BI e visualização de dados"), m("ia", "0-3,5-7,10-14", 8, C, "Aprendizado de máquina, ciência de dados e IA"), m("gdados", `0-2,cdados:6-7,ia:8,${LGPD}`, 6, C, "Qualidade, governança, privacidade e IA responsável"), m("idec", "0-2", 6, C, "Inteligência de decisão, setor público e contexto")] },
  { ...bc, id: "bcseg", cargo: "Auditor, Segurança Cibernética", curto: "Auditor, Segurança", area: "TI", vagas: "15 vagas, Brasília", salario: "R$ 20.000,00",
    provaTxt: "Objetiva das 8h às 13h e discursiva das 16h às 20h.", obs: "Matérias e pontos são do edital. Os tópicos foram montados para estudo, confira no Anexo I.",
    materias: [...BC_AUD_GERAIS, m("amea", "0-2,seg:7", 8, C, "Gestão de ameaças, vulnerabilidades e riscos"), m("defe", "0-2,seg:2,seg:6", 8, C, "Defesa cibernética e resposta a incidentes"), m("sapp", "0-2,ia:14,ia:16", 8, C, "Segurança de aplicações, desenvolvimento seguro e IA"), m("snuv", "0-2,infra:4,infra:9", 8, C, "Segurança de nuvem, contêineres e orquestração"), m("sred", "0-2,redes:0-3,seg:1,seg:3,infra:1-2", 8, C, "Segurança de redes, identidades e sistemas operacionais"), m("scri", "0-2,seg:4", 8, C, "Criptografia, chaves e acessos privilegiados"), m("sarq", "0-2", 6, C, "Arquitetura e avaliação de controles"), m("sgov", "0-2,seg:8,dados:8", 6, C, "Governança, normas e maturidade")] },
  { ...bc, id: "bctec", cargo: "Técnico", curto: "Técnico", vagas: "50 vagas", salario: "R$ 8.300,00",
    datas: BC_DATAS, obs: "O link abre a página do concurso na FGV.",
    materias: [m("port", "0-16", 10), m("rlm", "0-13,28", 6), m("bd", "0-5,seg:0-2,seg:3-6,seg:9,dados:1-3,ia:0-2,ia:4-9", 10, "edital", "Letramento em Tecnologia"), m("etica", "5-7,0,adm:5,adm:14", 4, "edital", "Cidadania"), m("const", "11-13,5,15,adm:2-3,adm:5", 10, "edital", "Noções de Direito Constitucional e Administrativo"), m("gpub", "0-9", 8, "edital", "Gestão Pública"), m("gpes", "0-7", 8), m("glog", "0-10", 8), m("gorc", "0-13,gestao:11", 8), m("sinst", "0-4,seg:7", 8)] },
  { id: "rfb", grupo: "rfb", orgao: "Receita Federal", cargo: "Analista-Tributário", curto: "Analista-Tributário", banca: "FGV", area: "Qualquer formação", status: "edital", vagas: "116 vagas", salario: "R$ 12.735,99",
    inscDe: "2026-12-21", inscAte: "2027-02-04", prova: "2027-03-21", inscTxt: "Até as 16h de 4/2.", provaTxt: "Básicos e discursiva das 8h às 12h. Específicos das 15h às 19h.",
    link: "https://conhecimento.fgv.br/concursos/rfb26", obs: "Os tópicos vêm da versão provisória que a Receita divulgou em novembro. Confira com o edital.",
    datas: [
      { id: "isen", de: "2026-12-21", ate: "2027-01-05", t: "Pedido de isenção da taxa", d: "", acao: true },
      { id: "pag", de: "2027-02-05", ate: "2027-02-05", t: "Último dia para pagar a taxa de R$ 130", d: "", acao: true },
      { id: "loc", de: "2027-03-15", ate: "2027-03-15", t: "Divulgação dos locais de prova", d: "", acao: true },
    ],
    materias: [m("port", "0-2,5-11,13-15,20,22,24-25", 10, C), m("ingles", "0", 8, C), m("rlm", "0-2,4-9,14-23", 8, C, "Raciocínio Lógico-Matemático e Estatística"), m("const", "4-21", 8, C), m("adm", `1-3,5-15,17,20-26,gestao:11,${LGPD}`, 8, C), m("gpub", "9-17,ppd:0", 8, C, "Administração e Finanças Públicas"), m("cdados", "0,3,6-7,10,dev:5,bd:0,bd:4,bd:7,infra:4,ia:0,ia:5,ia:8,ia:12,ia:16,seg:0,seg:2,seg:4", 10, C, "Fluência em Dados"), m("cont", "0-13", 16, C), m("trib", "0-18,prev:0-10", 20, C, "Direito Tributário e Previdenciário"), m("ltrib", "0-9", 22, C), m("laduan", "0-9", 22, C)] },
  { ...crc, id: "crcsup", cargo: "Analista de Suporte", curto: "Suporte", vagas: "1 vaga + 49 CR",
    materias: [...CRC_GERAIS, m("infra", "0-2,7-8", null, C), m("redes", "0-5", null, C), m("seg", "0-6", null, C), m("gti", "0", null, C), m("bd", "0,4", null, C, "Noções de bancos de dados")] },
  { ...crc, id: "crcti", cargo: "Analista de TI", curto: "TI", vagas: "40 CR",
    materias: [...CRC_GERAIS, m("infra", "1-6", null, C), m("redes", "0-4", null, C), m("seg", "0-6,10", null, C), m("dev", "4-6", null, C, "Implantação de sistemas"), m("gti", "2", null, C, "Contratações de TI")] },
  { id: "petro", grupo: "petro", orgao: "Câmara de Petrolina", cargo: "Analista Legislativo, TI", curto: "Analista TI", banca: "IDECAN", area: "TI", status: "edital", vagas: "1 vaga + 3 CR", salario: "R$ 4.553,94",
    inscDe: "2026-12-08", inscAte: "2027-01-11", prova: "2027-02-28", provaTxt: "À tarde. Uma fonte diz que mudou para 14/3, confira no site do IDECAN.", link: "https://www.idecan.org.br",
    obs: "Data da prova divergente entre as fontes. Confira no IDECAN e corrija em Editar, se precisar.",
    datas: [{ id: "pag", de: "2027-01-12", ate: "2027-01-12", t: "Último dia para pagar a taxa", d: "", acao: true }],
    materias: [m("port", "0-1,3-11", 10, C), m("info", "0-4,6-9", 5, C), m("petro", `0-2,etica:7,adm:1,adm:17,${LGPD}`, 5, C, "Legislação e Ética no Serviço Público"), m("infra", "1-4", null, C), m("redes", "0-3", null, C), m("seg", "0-4,8", null, C), m("dev", "1-5", null, C), m("bd", "0-4", null, C), m("gti", "2,ppd:2,gestao:11,ia:0,ia:5", null, C, "Governo digital, contratações e IA")] },
  { ...prof, id: "extremoz", grupo: "extre", orgao: "Extremoz/RN", curto: "Português", banca: "Instituto Seleção", status: "edital", vagas: "26 vagas + 4 CR", salario: "R$ 5.130,63",
    inscDe: "2026-12-10", inscAte: "2027-01-08", prova: "2027-02-28", link: "https://institutoselecao.selecao.net.br/informacoes/39/", obs: "Exige licenciatura em Letras com habilitação em Português.",
    datas: [{ id: "gab", de: "2027-03-01", ate: "2027-03-01", t: "Gabarito preliminar da objetiva", d: "" }, { id: "obj", de: "2027-03-25", ate: "2027-03-25", t: "Resultado final da objetiva", d: "" }, { id: "disc", de: "2027-04-20", ate: "2027-04-20", t: "Resultado final da discursiva", d: "" }, { id: "hom", de: "2027-05-14", ate: "2027-05-14", t: "Homologação", d: "" }],
    materias: [m("port", "0-3,5-13,20-22,25", 10), m("info", "0-6,10", 5), m("extre", "0-7,etica:7,adm:1", 10, "edital", "Conhecimentos gerais e do município"), m("pedag", "0-6"), m("lp", LP)] },
  { ...prof, id: "itaitinga", grupo: "itait", orgao: "Itaitinga/CE", curto: "Português", banca: "IDIB", status: "edital", vagas: "20 vagas + 20 CR (40h) e 4 vagas (20h)", salario: "R$ 5.217,56 (40h)",
    inscDe: "2026-12-24", inscAte: "2027-01-25", prova: "2027-03-21", provaTxt: "20h de manhã e 40h à tarde.", link: "https://carreiraseducacao.com.br/noticias/concurso-itaitinga-ce-2026-edital-161-vagas-professor-idib/", obs: "Exige licenciatura na área. Os tópicos específicos ainda precisam ser conferidos no Anexo II.",
    datas: [], materias: [m("port", "0,2,5,8-12,20,23-24", 20), m("rlm", "0-6,8,14-17,19,24-27", 5), m("itait", "0-7", 5), m("pedag", "0-6", null, C), m("lp", LP, null, C)] },
  { ...prof, id: "uniao", grupo: "uniao", arq: true, orgao: "União/PI", curto: "Português", banca: "COPESE/UFPI", status: "edital", vagas: "5 vagas + CR", salario: "R$ 6.156,76",
    inscDe: "2027-01-06", inscAte: "2027-01-30", prova: "2027-04-25", link: "https://s3.ufpi.br/copese/concursos/documentos/00_-_VERSAO_ATUAL_-_v32_-_Regulamento_Geral_SimPIAUI_-_23-12-2026.pdf", obs: "Exige licenciatura na área. Os tópicos precisam ser conferidos no Anexo IV do regulamento.",
    datas: [{ id: "loc", de: "2027-04-12", ate: "2027-04-12", t: "Convocação e locais de prova", d: "", acao: true }, { id: "gab", de: "2027-04-27", ate: "2027-04-29", t: "Gabarito preliminar e recursos", d: "Recursos em 28 e 29/4." }],
    materias: [m("port", "0-16", 10, C), m("pedag", "0-6", 10, C), m("lp", LP, 30, C)] },
  { ...prof, id: "vitoria", grupo: "vitoria", orgao: "Vitória de Santo Antão/PE", curto: "Português", banca: "Instituto ADM&TEC", status: "aguardando", vagas: "43 vagas previstas", salario: "R$ 4.872,60", datas: [],
    link: "https://carreiraseducacao.com.br/noticias/concurso-vitoria-de-santo-antao-pe-2026-banca-instituto-adm-tec/",
    materias: [m("port", "0-16", null, P), m("munic", "0-2", null, P), m("pedag", "0-6", null, P), m("lp", LP, null, P)] },
  { id: "bnb", grupo: "bnb", orgao: "BNB", cargo: "Analista de Sistema", curto: "Analista de Sistema", banca: "FGV", area: "TI", status: "aguardando", vagas: "110 vagas + 330 CR", salario: "A partir de R$ 7.584,43", datas: [], link: "https://www.bnb.gov.br/imprensa/noticias/-/asset_publisher/QGdgGhxvRtMv/content/banco-do-nordeste-anuncia-concurso-p%C3%BAblico-para-provimento-de-vagas-de-n%C3%ADveis-m%C3%A9dio-e-superior/44540",
    materias: [m("port", "0-16", null, P), m("rlm", "0-9", null, P), m("ingles", "0-3", null, P), ...TI_PROVAVEL] },
  { id: "ifban", grupo: "ifb", orgao: "IFB", cargo: "Analista de TI", curto: "Analista de TI", banca: "Fundatec", area: "TI", status: "aguardando", vagas: "", datas: [], link: "https://concursos.estrategia.com/portal/concurso-ifb/",
    materias: [m("port", "0-16", null, P), m("etica", "0-2,adm:5,adm:15", null, P, "Legislação do serviço público"), ...TI_PROVAVEL] },
  { id: "ifbtec", grupo: "ifb", orgao: "IFB", cargo: "Técnico de TI", curto: "Técnico de TI", banca: "Fundatec", area: "TI", status: "aguardando", vagas: "", datas: [], link: "https://concursos.estrategia.com/portal/concurso-ifb/",
    materias: [m("port", "0-16", null, P), m("etica", "0-2,adm:5,adm:15", null, P, "Legislação do serviço público"), m("infra", "0-7", null, P), m("redes", "0-4", null, P), m("seg", "0-6", null, P), m("bd", "0-4", null, P), m("dev", "0,2", null, P)] },
  { id: "juazeiro", grupo: "juazeiro", orgao: "Juazeiro do Norte/CE", cargo: "Cargo a definir", curto: "A definir", banca: "", area: "Qualquer formação", status: "aguardando", vagas: "1.952 vagas em 78 cargos", link: "https://www.juazeirodonorte.ce.gov.br/informa?id=33136", obs: "A prefeitura prevê o edital em abril e as provas em julho de 2027. Escolha o cargo em Editar quando o edital sair.",
    datas: [{ id: "edital", de: "2027-04-01", ate: "2027-04-30", t: "Previsão de publicação do edital", d: "Previsão da prefeitura, pode mudar." }],
    materias: [m("port", "0-16", null, P), m("rlm", "0-8,14-16", null, P), m("info", "0-9", null, P), m("munic", "0-2", null, P)] },
];

// Parte da prova de cada matéria, com o nome que o edital usa. "resto" vale para as matérias que não foram citadas.
// Sem confirmação no edital, a matéria fica sem essa informação.
const BAS = "Conhecimentos Básicos", GER = "Conhecimentos Gerais", COM = "Conhecimentos Complementares", ESP = "Conhecimentos Específicos";
const partes = (resto, grupos) => (id) => Object.keys(grupos).find((g) => grupos[g].split(" ").includes(id)) || resto;
const anpdP = partes(ESP, { [BAS]: "port etica reg adm dados" }), audP = partes(ESP, { [GER]: "port ingles rlm etica" }), crcP = partes(ESP, { [BAS]: "port rlm ingles", [COM]: "crc" });
const PARTES = {
  anpd3: anpdP, anpd1: anpdP, bcdados: audP, bcseg: audP, bctec: partes(ESP, { [GER]: "port rlm bd etica" }), crcsup: crcP, crcti: crcP,
  rfb: partes(ESP, { [BAS]: "port ingles rlm const adm gpub cdados" }), petro: partes(ESP, { [GER]: "port info petro" }),
  extremoz: partes("", { [ESP]: "pedag lp" }), itaitinga: partes("", { [ESP]: "pedag lp" }), uniao: partes("", { [ESP]: "lp" }),
};
export const NOMES_PARTES = [BAS, GER, COM, ESP];
// Provas com discursiva, para o dia misto incluir uma redação.
const DISCURSIVA = "anpd3 anpd1 bcdados bcseg bctec rfb crcsup crcti extremoz".split(" ");
export const CARGOS = LISTA.map((x) => ({ ...x, disc: DISCURSIVA.includes(x.id) })).map((c) => (PARTES[c.id] ? { ...c, materias: c.materias.map((e) => ({ ...e, parte: PARTES[c.id](e.id) })) } : c));
