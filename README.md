# Casa Certa Finanças

Projeto do bootcamp da DIO: um chat financeiro que leva o banco até onde o cliente já está.

App publicado: https://cris-casa-certa-finance-chat.lovable.app

Demonstração com dados fictícios. Nenhum banco real está conectado.

## Onde o cliente está

Escolhi colocar o assistente dentro do app de uma imobiliária (a Casa Certa, que é inventada).
A ideia é que a pessoa está procurando um imóvel para alugar e, ali mesmo, pode perguntar para a Cris como estão as contas dela antes de decidir se o aluguel cabe no orçamento.
Trabalho na área contábil de uma imobiliária, então esse cenário fez sentido para mim.

## O que a Cris responde

- quais contas a pessoa tem
- saldo atual e disponível de cada conta
- o que é dinheiro disponível, o que é dívida e o que é limite
- as últimas transações
- gastos por categoria
- um resumo das movimentações

Ela só consulta. Não faz pagamento, transferência nem nenhuma operação no banco.

## De onde vem cada dado

Os dados seguem o padrão da Plaid Sandbox, que é um ambiente de testes com dados inventados.
Usei uma amostra pequena com base nos resultados do guia da aula: 4 contas e 5 transações de 20/09 a 24/09/2026.
Os valores ficam em dólar (US$), sem converter para real.

Algumas regras que coloquei no pedido:
- na Plaid, valor positivo é saída e negativo é entrada
- saldo de cartão é dívida, não é dinheiro disponível
- pagamento de dívida não entra como consumo
- se não tiver dado para responder, a Cris avisa em vez de inventar

## Como configurar os MCPs da Pluggy e da Plaid

Pluggy (documentação):
- tipo: HTTP com streaming
- URL: https://mcp.pluggy.ai/mcp
- não precisa de chave

Plaid (dados de teste):
- tipo: STDIO
- comando: o caminho do uvx no computador
- argumento: mcp-server-plaid
- variáveis: PLAID_CLIENT_ID e PLAID_SECRET (as chaves de Sandbox do painel da Plaid)

Eu não configurei a Plaid na prática, porque fiz o projeto num computador em que não posso instalar programas (o uv).
Por isso fiz a Etapa 1 do guia: o chat funcionando com dados locais.
As chaves nunca devem ir no código nem no chat, só nos segredos do backend.

## O pedido para o Lovable

Usei a especificação das páginas 25 a 28 do guia e mudei:
- o nome do app (Casa Certa Finanças) e da assistente (Cris)
- o cenário da imobiliária
- a saudação: "Olá! Sou a Cris. O que você quer entender sobre suas finanças antes de escolher seu novo lar?"
- a melhoria escolhida

Na construção, o Lovable perguntou onde guardar o histórico das conversas e eu escolhi "só neste navegador", para não precisar de login.

## Melhoria escolhida

Gastos por categoria.
A Cris soma os gastos de cada categoria, mostra a porcentagem e deixa o pagamento de dívida separado, fora do consumo.
Conferi a conta: 500 + 500 + 500 + 6,33 = US$ 1.506,33.

## Prints

Contas:

![Contas](PRINT%201.png)

Gastos por categoria:

![Gastos por categoria](PRINT%202.png)

## O que ficou para depois

- conectar a Plaid de verdade por um backend (Etapa 2 do guia)
- quando acabam os créditos de IA do plano grátis do Lovable, a Cris responde no modo automático, mas os números continuam vindo dos mesmos dados

## Sobre mim

Sou formada em Ciências Contábeis, com pós em Auditoria Contábil e Controladoria, e estou estudando dados e IA.
