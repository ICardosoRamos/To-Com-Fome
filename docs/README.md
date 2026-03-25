# Analisys-To-Com-Fome

> Plataforma de pedidos com entregas “do próprio dono” (motoboys particulares cadastrados na loja) e pagamento 100% online.

## Resumo do Projeto

O objetivo do **Analisys-To-Com-Fome** é permitir que restaurantes/lanchonetes vendam pedidos via um ecossistema próprio (portal web da loja + apps para cliente/entregador), substituindo modelos que encarecem as operações por meio de mensalidades e/ou taxas por pedido e por entrega.

O diferencial principal é:

- **Mensalidade por tier da loja (sem taxa por pedido)**: a loja paga para usar o sistema e vender mais barato para o cliente.
- **Entrega gerida pela loja (motoboys particulares cadastrados)**: o dono define “é a vez de quem?” com base na regra operacional que fizer sentido para ele.
- **Pagamento 100% online** (PIX e cartão): não existe cobrança na entrega.
- **Menos burocracia operacional no dia a dia**: o motoboy abre o app dele e lê o **QR no cupom fiscal impresso** quando o pedido cai na plataforma da loja.

## Princípios e Não-Objetivos

### Princípios

- **Atribuição de entrega é operacionalmente simples**: o motoboy atribui ao escanear o QR (não há “aceitação” no sentido de app aceitar/recusar).
- **A loja controla a regra de distribuição**: disponibilidade, “ordem de vez”, motoboy único ou motoboy “do próprio dono”.
- **UX clara para reduzir erro humano**: o cliente enxerga o que está acontecendo (motoboy a caminho vs motoboy aguardando preparo).
- **Sem “taxa por pedido”** como promessa central do modelo comercial.
- **Pagamento online como padrão**: PIX e cartão, sem pagamento na entrega.

### Não-Objetivos (fica para depois)

- Discutir e implementar detalhamento de concorrência de QR (ex.: dois motoboys escanearem o mesmo QR quase simultaneamente).
- Otimizações avançadas de roteirização e “agendamento inteligente” em larga escala no MVP.
- Modelos complexos de precificação variável por item dentro do pedido (sem necessidade imediata).

## Público e Papéis

### Cliente final

- Descobre/seleciona a loja.
- Faz o pedido e paga **100% online**.
- Acompanha o status do pedido e a entrega.
- Abre o **chat dentro do pedido** para suporte.

### Loja (dona / operador)

- Cadastra/organiza cardápio e regras operacionais.
- Define tier e paga **mensalidade por tier** (sem taxa por pedido).
- Marca o pedido como **pronto** ou **não pronto** dentro do SLA operacional.
- Define a regra “**é a vez de quem?**” em situações com múltiplos motoboys.
- Pode cadastrar um perfil do “entregador próprio” (o próprio dono ou alguém que ele define) para entregas feitas por ele/da casa.

### Motoboy particular (da loja)

- Abre o app do motoboy quando estiver na loja/área definida.
- Lê o **QR no cupom fiscal impresso** que aparece quando o pedido cai para a plataforma da loja.
- Atribui o(s) pedido(s) à própria conta ao escanear o QR.
- Inicia a entrega e (opcionalmente) escolhe a ordem de rota considerando a regra e orientação da loja.
- Quando o pedido estiver pronto, o cliente passa a ver rastreio e status de “a caminho”.
- Conclui a entrega e volta ao fluxo operacional da loja (conforme regra da loja).

## Interface (Web + Apps Mobile)

- **Portal da loja (web)**: experiência focada em produtividade e operação (cadastros, regras, tier, visão de pedidos e status).
- **Apps Expo (mobile)**:
  - App do **cliente**: pedido, status, rastreio e chat.
  - App do **motoboy**: QR scan, status e início/conclusão de entrega.
- **UI/UX por papel**: mesma marca/mesmo ecossistema, mas comportamentos e telas mudam conforme o papel logado.

### Lib de UI/UX (preferência atual)

- Você já conhece **Tamagui** e **React Native Paper**.
- Recomendação de decisão (para encerrar rápido no time): escolher **um** como base principal, com consistência de design.
- No momento, fica como decisão aberta apenas o “qual escolher como padrão”, não a arquitetura do ecossistema.

## Fluxo do Pedido (Estados) — Visão “do produto”

1. **Pedido criado** (cliente)
2. **Pagamento online confirmado** (PIX/cartão)
3. **Envio para preparo da loja**
4. Loja prepara e marca:
   - **Pronto**
   - **Não pronto / ainda em preparo**
5. **Quando o pedido estiver no ponto em que deve virar “scanável”**, a loja gera/ativa o fluxo que leva o QR no cupom fiscal impresso.
6. **Motoboy escaneia o QR**:
   - O pedido passa a estar **vinculado ao motoboy** (pela conta do motoboy).
   - O cliente passa a ver que o motoboy está:
     - **a caminho** se já estiver pronto e habilitado para entrega
     - ou **aguardando preparo** (quando o motoboy já está vinculado, mas o item ainda não ficou pronto)
7. **Motoboy inicia a entrega**:
   - Pode ter mais de um QR/pedido escaneado (incluindo pedidos de lojas diferentes, se o motoboy estiver vinculado às duas).
   - A ordem de rota pode ser definida pelo motoboy em conjunto com a regra da loja.
   - O app deve exibir simultaneamente as entregas ativas vinculadas à conta do motoboy (mesmo que venham de lojas diferentes), permitindo acompanhar e iniciar cada entrega conforme a operação.
8. **Cliente acompanha rastreio** quando aplicável (“pronto” e entrega iniciada).
9. **Conclusão**: motoboy finaliza e o pedido fecha.

### Regra de atribuição do motoboy (forma atual do seu produto)

- **Não há atribuição automática pelo sistema.**
- **Atribuição acontece pelo scan**: o motoboy abre o app e lê o QR do cupom fiscal impresso.
- A loja pode definir “é a vez de quem?” conforme número de entregadores e se o entregador é o próprio dono/único dono.
- O motoboy pode escanear mais de um QR antes de iniciar todas as entregas (se a loja permitir/definir).
- Cenário de concorrência de scan simultâneo fica para depois (ver “Não-Objetivos”).

## Pagamentos (100% Online)

### Métodos

- **PIX**
- **Cartão**

### Regra operacional

- **Não existe pagamento na entrega.**
- O pedido é considerado com pagamento apenas após confirmação online.

### Estornos

- **Estornos serão feitos de forma normal para o método original (PIX/cartão).**
- A forma exata de quem “assume” o prejuízo em casos específicos (ex.: logística falhou, disputa sobre entrega, pedido errado) depende do modelo de relacionamento financeiro com PSP/adquirente e do contrato com as lojas. Isso será definido no jurídico-operacional mínimo (veja “Prioridades”).

> Observação: você confirmou que o objetivo comercial do modelo é a tarifa zero por pedido. Ainda assim, o funcionamento jurídico-financeiro de reembolsos/chargeback e reconciliação precisa ser amarrado com o PSP e com contratos.

## Receita e Mensalidades

- A loja paga **mensalidade variável por tier**.
- **Nunca** haverá taxa por pedido (promessa do negócio).
- O programa de indicação existe e as bonificações giram em torno de **cupons de desconto**.

## Estratégia Go-To-Market (Início em Blumenau SC)

### Geografia (MVP)

- Iniciar em **Blumenau (SC)**.
- Começar com **poucas lojas**, mas com a necessidade de haver **abrangência** para clientes finais.

### Oferta para lojas (B2B)

- Lojas no começo com **mensalidade bem reduzida**.
- Após validação do negócio, aumentar o valor conforme tier.
- O aumento **não** será percentual por pedido; continuará sendo **mensalidade por tier**.

### Aquisição (B2C)

- Indicação por cupons (antiabuso e regras a definir).
- Comunicação local alinhada com o argumento principal: lanches mais baratos porque o sistema remove taxas que eram repassadas.

## Prioridade de Execução (para destravar desenvolvimento)

O fluxo de produto que você descreveu precisa ser a base para todo o resto. Então a ordem recomendada é:

1. **Produto (MVP)**: transformar o fluxo de estados em requisitos do sistema (âncora para modelagem de dados e APIs).
2. **Jurídico-operacional mínimo**: termos, LGPD, políticas de cancelamento/estorno e principalmente a parte financeira amarrada ao PSP e contratos com lojas.
3. **Arquitetura baseline**: monorepo, backend NestJS, contrato OpenAPI e integração para web e mobile.

## Roadmap Técnico de Desenvolvimento (passo a passo)

Abaixo está um roteiro prático, do mais “construtivo” para iniciar o projeto sem cair em especulação.

1. **Estruturar o monorepo**
   - Organizar `apps/*` e `packages/*`.
   - Definir padrão de lint/format e scripts base.
2. **Fechar o contrato do backend (OpenAPI)**
   - Modelar endpoints e autenticação por papel (cliente/loja/motoboy) de forma conceitual.
   - Consumir o mesmo contrato tanto no portal web quanto nos apps mobile via geração de cliente (SDK).
3. **Modelar o banco (Postgres) e entidades do produto**
   - Entidades mínimas para suportar o fluxo: `Order`, `OrderState`, `Store`, `Customer`, `Courier`, `CourierScan`, `Payment`, `ChatThread`, etc. (nomes exatos a definir).
4. **Implementar o fluxo ponta a ponta em modo “mock”**
   - Criar/alterar estados do pedido.
   - Simular etapas sem integração real de pagamento/PSP e sem GPS.
   - Validar UX: cliente acompanha “aguardando preparo” vs “a caminho” quando aplicável.
5. **Integrar pagamento (PIX/cartão) com confirmação via webhooks**
   - Garantir consistência: pedido muda de estado apenas quando pagamento for confirmado.
   - Lidar com recusas/estornos de forma conceitual (antes de detalhar disputa).
6. **Integrar QR no cupom fiscal impresso + endpoint de scan**
   - Endpoint para motoboy escanear QR e vincular pedidos à sua conta.
   - Loja controla a ativação do QR no momento correto do fluxo.
7. **Implementar rastreio e status para o cliente**
   - Rastreio pode ser inicialmente “status + localização simplificada” para MVP.
   - Cliente vê status coerente com estados do pedido e “entrega iniciada”.
8. **Implementar chat do pedido**
   - Inicialmente: mensagens loja <-> cliente.
   - Evolução futura: interceptação/monitoramento por você se necessário.
9. **Implementar portal da loja**
   - Cadastros básicos.
   - Regras operacionais do motoboy (“é a vez de quem?”).
   - Visão de pedidos e ações de “pronto/não pronto”.
10. **Observabilidade e piloto controlado**
   - Logs estruturados, métricas básicas, alertas.
   - Piloto local em Blumenau com poucos restaurantes.

## Checklist de Validações de Produto (antes de “código grande”)

- Loja: confirmar regra de “é a vez de quem?” e limites práticos de operação.
- Loja: confirmar como o QR vai aparecer no cupom fiscal e em qual estado do pedido.
- Operação: validar cenário de 2 lojas online com o mesmo motoboy e 2 QR, garantindo entregas simultâneas aparecendo no app (1 por pedido).
- Operação: validar o que o cliente vê em cada transição (principalmente “aguardando preparo” vs “a caminho”).
- Pagamentos/estornos: confirmar com PSP/contratos como o reembolso “sobe” e como o custo é tratado em casos reais.

## Decisões de Stack (conforme sua intenção atual)

- **Monorepo**: sim
- **Frontend web (portal loja)**: React (UI lib a definir; foco em portal e operação)
- **Apps mobile**: Expo (React Native)
- **Backend**: NestJS + Swagger + OpenAPI
- **Banco**: Postgres
- **ORM**: Sequelize (conforme sua decisão atual)

## Próximas Dependências (o que você deve decidir logo)

Mesmo sem entrar em concorrência do QR (fica para depois), existem 3 dependências que travam o desenvolvimento:

- Modelo financeiro com PSP/adquirente (recebedor, liquidação, reconciliação e quem assume em estorno/disputa).
- Regras de estados do pedido (quando QR está ativo e quando o cliente passa a ver “a caminho”).
- Modelagem mínima de operação de motoboy (quando o motoboy escaneia vários pedidos antes de iniciar).

## Encerramento

Este documento é sua “versão final de produto” para servir de norte no desenvolvimento.
A próxima etapa prática é transformar o fluxo de estados em uma especificação funcional (MVP) e, em seguida, começar a implementar as primeiras APIs e o banco para sustentar o ciclo pedido->pagamento->loja->QR->entrega->conclusão.
