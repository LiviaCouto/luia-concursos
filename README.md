# Luia Concursos

Sistema de estudos para vários concursos ao mesmo tempo. As matérias em comum são as mesmas em todos os cargos: um tópico marcado em um deles conta nos outros.

Feito com React e Vite. O login e o progresso ficam no Supabase.

## Rodar no computador

Você precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo.

```bash
npm install
npm run dev
```

Abra o endereço que aparece no terminal, normalmente http://localhost:5173.

## Publicar na Vercel

1. Em [vercel.com/new](https://vercel.com/new), escolha este repositório.
2. Clique em **Deploy**. O arquivo `vercel.json` já traz a configuração.

Se o repositório já está ligado à Vercel, cada envio para a branch `main` publica de novo.

## Login e dados

- O progresso fica na conta, na tabela `luia_dados` do Supabase, e aparece em qualquer aparelho depois do login. Sem internet, o app guarda no aparelho e envia depois.
- No primeiro login, o que já estava salvo naquele navegador sobe para a conta.
- Sem login, **Preferências > Baixar meus dados** gera uma cópia em arquivo. Com login, esse cartão não aparece: tudo já está na conta.

Para preparar um projeto novo no Supabase:

1. Rode `supabase/preparar.sql` no SQL Editor.
2. Crie o usuário em **Authentication > Users > Add user**. Desligue os novos cadastros em **Authentication > Sign In / Providers**.
3. Coloque a URL e a chave **pública** (`sb_publishable_`) em `.env.production`. Nunca coloque a chave secreta: ela dá acesso a tudo.

Com a chave vazia, o site funciona sem login e salva só no aparelho. Com `npm run dev`, copie os dois valores para `.env.local` se quiser testar o login.

## Cadastrar um concurso

Em **Radar > Novo concurso**. Reaproveite uma matéria que já existe ou crie uma nova. Em cada matéria, dá para colar os tópicos do edital, um por linha. Se o tópico já existe com o mesmo nome, o app reaproveita e o progresso vem junto.

Os concursos que já vêm no app podem ser editados e arquivados. As datas e os tópicos foram conferidos em 30/12/2026. Confira sempre o edital, principalmente onde aparece "Conferir tópicos no edital" ou "A confirmar no edital".

## Trocar a marca

| O que | Onde |
| --- | --- |
| Cores, fontes, tamanhos e espaços | `src/marca/tokens.css` |
| Logo do menu | `src/marca/logo-branca.svg` e `simbolo-branco.svg` |
| Ícones, imagem de compartilhamento e nome do app no celular | `public/` |
| Endereço das fontes, título e descrição da página | `index.html` |

A pasta `marca/` guarda o manual em PDF, todas as versões do logo, os ícones e os tokens em JSON. O desenho é gerado por `marca/gerador/logo.py`.

## Organização do código

| Arquivo | O que faz |
| --- | --- |
| `src/data/materias.js` e `anpd.js` | Biblioteca de matérias e tópicos |
| `src/data/cargos.js` | Concursos que já vêm cadastrados |
| `src/store.js` | Salvar, sincronizar, exportar e importar |
| `src/nuvem.js` | Login e acesso ao Supabase |
| `src/casca/` | Menu, troca de concurso, registro de estudo e login |
| `src/avisos.js` | Central de avisos. Lê `avisos.json` da branch `avisos`, que uma busca diária atualiza |
| `src/graficos.jsx` | Gráficos |
| `src/lib.js` | Datas, progresso e plano do dia |
| `src/abas/` | Uma tela por arquivo |

O progresso é salvo pela posição do tópico na lista. Em `materias.js`, acrescente tópicos só no fim e nunca mude a ordem.

`npm run build:unico` gera um único arquivo HTML em `dist-unico/`. É a versão usada dentro do Claude.
