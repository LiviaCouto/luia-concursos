# Avisos do Luia Concursos

`avisos.json` alimenta a tela **Avisos** do site. Esta branch não tem o código do app, que fica na `main`, e não gera publicação na Vercel. O site lê o arquivo direto do GitHub, em poucos minutos.

O repositório é público: aqui só entram dados públicos de editais. Nada sobre a pessoa que usa o site, nem o que ela quis ou recusou.

## Regras do arquivo

- **Edital novo:** acrescente um item com `id` novo e sem `grupo`. Aparece como alerta, com Quero e Não quero.
- **Mudança em um item daqui:** corrija o mesmo item, sem trocar o `id`, e ponha a data de hoje em `data_aviso`. Se a pessoa já quis esse edital, a data muda sozinha no site.
- **Mudança em um concurso que já vem no site:** use um item com `id` próprio e o `grupo` dele. Só vale para todos os cargos do grupo. Grupos: `anpd`, `bc`, `crc`, `rfb`, `petro`, `extre`, `itait`, `uniao`, `vitoria`, `bnb`, `ifb`, `juazeiro`. Com `grupo`, o item não aparece como edital novo. Repita a data de hoje em `data_aviso` a cada mudança.
- **`data_aviso`** só muda quando o conteúdo muda. Mudança com data igual ou anterior à última edição no site é ignorada.
- **Não apague itens**, a não ser que a prova já tenha passado há mais de 60 dias.
- Datas em `AAAA-MM-DD`. Dado desconhecido fica de fora.
- `situacao` começa com "edital publicado" quando ele já saiu. Antes disso, use "previsão" ou "aguardando edital".
- `fonte_oficial` é o link do órgão, da banca ou do diário oficial. Sem ele, deixe o campo fora: o site mostra "Sem fonte oficial".

**Concurso:** `id`, `tipo`, `titulo`, `concurso`, `cargo`, `cidade` (lotação), `area`, `vagas`, `salario`, `requisitos`, `taxa`, `banca`, `inicio_inscricao`, `prazo_inscricao`, `data_prova`, `situacao`, `resumo`, `data_aviso`, `fonte_oficial`.

**Mestrado:** `id`, `tipo`, `titulo`, `instituicao`, `programa`, `area`, `linha_de_pesquisa`, `modalidade`, `cidade`, `formato_das_aulas`, `vagas`, `requisitos`, `etapas_selecao`, `inicio_inscricao`, `prazo_inscricao`, `taxa`, `bolsa`, `situacao`, `resumo`, `data_aviso`, `fonte_oficial`.

**Curso:** `id` (comece com `curso-`), `tipo` (`curso`), `titulo`, `instituicao`, `curso` (nome), `area` (`TI` ou `Educação`), `modalidade` (online, presencial ou híbrido), `cidade`, `carga_horaria`, `certificado`, `inicio_aulas` (texto), `vagas`, `requisitos`, `inicio_inscricao`, `prazo_inscricao`, `taxa` (preço ou "gratuito"), `bolsa`, `situacao` ("inscrições abertas" ou "inscrições contínuas"), `resumo`, `data_aviso`, `fonte_oficial`.

Antes de enviar, rode `node conferir.mjs`.
