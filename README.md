# Luia Concursos

Sistema de estudos para vários concursos ao mesmo tempo. As matérias em comum são as mesmas em todos os cargos: um tópico marcado em um deles conta nos outros.

Feito com React e Vite, sem servidor.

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

## Onde ficam os dados

- O progresso fica no navegador (localStorage). **Celular e computador não sincronizam sozinhos.**
- Para passar de um aparelho para outro, use **Ajustes > Baixar meus dados** e depois **Restaurar de um arquivo**.
- Limpar os dados do navegador apaga o progresso. Baixe uma cópia de vez em quando.
- A cópia baixada do app antigo da ANPD também funciona aqui.

## Cadastrar um concurso

Em **Radar > Novo concurso**. Reaproveite uma matéria que já existe ou crie uma nova. Em cada matéria, dá para colar os tópicos do edital, um por linha. Se o tópico já existe com o mesmo nome, o app reaproveita e o progresso vem junto.

Os concursos que já vêm no app podem ser editados e arquivados. As datas e os tópicos foram conferidos em 30/12/2026. Confira sempre o edital, principalmente onde aparece "Conferir tópicos no edital" ou "A confirmar no edital".

## Trocar a marca

| O que | Onde |
| --- | --- |
| Cores e fontes | `src/marca/cores.css` |
| Logo do topo | `src/marca/logo.svg` |
| Ícone da aba | `public/favicon.svg` |
| Endereço das fontes e título da página | `index.html` |

## Organização do código

| Arquivo | O que faz |
| --- | --- |
| `src/data/materias.js` e `anpd.js` | Biblioteca de matérias e tópicos |
| `src/data/cargos.js` | Concursos que já vêm cadastrados |
| `src/store.js` | Salvar, exportar e importar |
| `src/lib.js` | Datas, progresso e plano do dia |
| `src/abas/` | Uma tela por arquivo |

O progresso é salvo pela posição do tópico na lista. Em `materias.js`, acrescente tópicos só no fim e nunca mude a ordem.

`npm run build:unico` gera um único arquivo HTML em `dist-unico/`. É a versão usada dentro do Claude.
