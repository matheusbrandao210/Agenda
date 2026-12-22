# Agenda da equipe (Node.js + React)

Agenda estilo Google Agenda com dois perfis:

- **Funcionário**: vê e gerencia somente a própria agenda.
- **Diretor**: vê a própria agenda e a de todos os funcionários (com filtro por pessoa) e pode criar compromissos na agenda de qualquer um.

## Jeito mais fácil (Windows)

Instale o Node.js (versão LTS, 22 ou superior) em https://nodejs.org e dê dois cliques em **`iniciar.bat`**. Ele instala o que faltar, liga a API e a interface e abre o navegador em http://localhost:5173. Para encerrar, feche as duas janelas pretas.

## Como rodar manualmente

Requer Node.js 22.13 ou superior (o banco SQLite usa o módulo `node:sqlite`, que já vem no Node; não precisa compilar nada). Abra dois terminais:

```bash
# Terminal 1 – API (porta 3001)
cd server
npm install
npm start

# Terminal 2 – Interface (porta 5173)
cd client
npm install
npm run dev
```

Acesse http://localhost:5173

## Usuários de exemplo (senha 123456)

| Perfil | E-mail |
|---|---|
| Diretor | diretor@exemplo.com |
| Funcionário | ana@exemplo.com |
| Funcionário | bruno@exemplo.com |

## Como o acesso é controlado

A regra fica no servidor (`server/index.js`, função `podeAcessar`): o front-end só esconde opções, quem protege os dados é a API. Toda rota exige token JWT, e um funcionário que peça a agenda de outra pessoa recebe lista vazia (consulta) ou erro 403 (edição).

## Próximos passos possíveis

- Tela para cadastrar/editar usuários (hoje eles são criados no seed do `index.js`)
- Diretor somente leitura nas agendas dos funcionários: em `carregarEvento`, bloquear PUT/DELETE quando `ev.usuario_id !== req.usuario.id`
- Trocar SQLite por PostgreSQL
- Eventos recorrentes e convidados
- Definir `JWT_SECRET` por variável de ambiente em produção
