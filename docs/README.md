# Analisys-To-Com-Fome

> Plataforma de pedidos com entregas “do próprio dono” (motoboys particulares cadastrados na loja) e pagamento 100% online.

---

## Resumo do Projeto

O objetivo do **Analisys-To-Com-Fome** é permitir que restaurantes/lanchonetes vendam pedidos via um ecossistema próprio (portal web da loja + apps para cliente/entregador), substituindo modelos com taxas por pedido e por entrega.

### Diferenciais

* **Mensalidade por tier (sem taxa por pedido)**
* **Entrega gerida pela loja** (motoboys próprios)
* **Pagamento 100% online** (PIX/cartão)
* **Operação simples via QR no cupom fiscal**

---

## Princípios

* Atribuição de entrega simples (via scan de QR)
* Loja controla regra operacional
* UX clara para reduzir erro humano
* Sem taxa por pedido
* Pagamento online como padrão

---

## Público e Papéis

### Cliente

* Faz pedido e paga online
* Acompanha status
* Usa chat do pedido
* **Limite: 2 pedidos ativos simultaneamente**

### Loja

* Gerencia cardápio e operação
* Define regras de entrega
* Marca pedido como pronto
* Controla cancelamentos

### Motoboy

* Escaneia QR
* Inicia e finaliza entregas
* Pode atuar em múltiplas lojas (com regra de sessão)

---

## 🛵 Motoboy Multi-Loja (Atualizado)

* Motoboy pode trabalhar para múltiplas lojas **apenas se estiver em sessão ativa**

### Sessão de trabalho (check-in)

* Motoboy inicia expediente com uma ou mais lojas
* Apenas lojas vinculadas na sessão podem fornecer pedidos
* Sessão pode:

  * expirar automaticamente
  * ser encerrada manualmente

### Regras

* Motoboy só pode escanear QR de lojas da sessão
* Lojas da sessão funcionam como um “grupo logístico”

---

## Interface

* Portal web (loja)
* App cliente
* App motoboy

### Autenticação (web e apps)

* **Um único modelo:** login/registro na API retorna **JWT**; cliente, portal da loja e app do motoboy usam o **mesmo contrato** (`Authorization: Bearer …`).
* O que muda entre plataformas é **onde guardar o token** (storage do browser, Keychain/SecureStore no mobile), não a forma de login na API.

---

## Fluxo do Pedido (Estados)

* CREATED
* PAID
* PREPARING
* READY
* ASSIGNED (QR escaneado)
* WAITING_AT_STORE (escaneado antes de pronto)
* PICKED_UP
* DELIVERING
* DELIVERED
* CANCELED

### Regra importante

Se motoboy escanear antes de pronto:

* Cliente vê: **“Motoboy aguardando na loja”**
* NÃO mostrar “a caminho”

---

## Fluxo Operacional

1. Cliente cria pedido
2. Pagamento confirmado
3. Pedido enviado à loja
4. Loja prepara
5. QR é ativado no momento correto
6. Motoboy escaneia
7. Pedido é atribuído
8. Entrega iniciada
9. Pedido concluído

### Como isso se traduz na arquitetura (produto + técnico)

* **Fonte da verdade:** todo pedido **persiste no banco** (Postgres), com `storeId`, itens, status, cliente, entregador (quando existir), etc.
* **Cliente → API:** o app cliente usa HTTP (ex.: criar pedido, pagar, acompanhar). Autenticação com **JWT** (`Authorization: Bearer …`).
* **Loja “vê o pedido chegando” (sem ficar só atualizando a página):** o portal da loja deve **conectar em WebSocket** e entrar numa **sala lógica** da própria loja (ex.: `store:<storeId>`). Quando um pedido relevante é criado ou muda de status, o **backend emite um evento** para essa sala — aí a UI pode **alertar com som** e atualizar a lista.
* **Payload dos eventos (recomendação para evoluir bem):** preferir eventos **“magros”** no WS (ex.: `orderId`, tipo de evento, `status`) e o front buscar o detalhe via **GET** da API; alternativa “gorda” é mandar o objeto completo no WS (mais rápido no curto prazo, mais acoplado depois).
* **Se a loja estiver offline:** o pedido **continua no banco**; ao reabrir o portal, a loja **sincroniza** pela API (lista/filtros). O WS é o canal de **tempo real**, não o único registro.
* **Filas (Redis/BullMQ, etc.):** **não são obrigatórias** para ter tempo real; servem mais para **trabalho assíncrono**, retries e escala. Podem entrar depois sem mudar a ideia “persistir + avisar por WS”.

---

## QR Code (Atualizado)

* Atribuição acontece no scan

### Regras técnicas

* Lock no primeiro scan
* Registro auditável
* Prevenir múltiplos motoboys no mesmo pedido

---

## Pagamentos

* PIX e cartão
* 100% online

### Webhooks (PSP)

* O **provedor de pagamento** (PIX/cartão) normalmente **confirma** pagamento, falha, expiração ou estorno via **webhook** (HTTP `POST` para uma URL pública sua), em vez de o app ficar consultando em loop.
* Boas práticas: **validar assinatura** (ou segredo) do provedor, processar de forma **idempotente** (mesmo evento pode chegar duas vezes) e **atualizar pedido/pagamento** no banco de forma consistente.
* Em desenvolvimento pode existir um fluxo **mock**; em produção, substituir pela validação e mapeamento do PSP real.

### Estornos

* Executados automaticamente após cancelamento

---

## Cancelamento (Atualizado)

### Cliente

* Entra em contato com a loja via WhatsApp
* Loja decide e executa cancelamento

### Loja

* Pode cancelar diretamente
* Deve informar motivo

### Regras

* Apenas loja cancela
* Estorno automático

---

## Receita

* Mensalidade por tier
* Sem taxa por pedido

---

## Go-To-Market

### Fase 1

* Ferramenta para lojas (B2B)

### Fase 2

* Campanhas para usuários finais
* App para descoberta de lojas

---

## Arquitetura

* Monorepo
* React (web)
* Expo (mobile)
* NestJS backend (`/api/v1` como prefixo da API REST)
* Postgres
* **Prisma ORM** (URL direta `postgresql://…` para app + ferramentas; client gerado em `@prisma/client`)
* **OpenAPI / Swagger** (no backend Nest: UI em `/api/v1/docs` e especificação em `/api/v1/docs-json`, com health fora do prefixo em `/health`)
* **Tempo real (planejado / em evolução):** WebSocket com **salas** por loja (e opcionalmente por pedido/usuário) para alertas e atualização de status sem depender só de polling

### Infraestrutura (nota)

* Custos **AWS** vs **VPS + orquestrador tipo Dokploy** variam muito (tráfego, RDS, balanceadores, NAT, etc.). Para MVP costuma ser mais previsível um **servidor único**; AWS escala e serviços gerenciados com mais camadas de custo.

---

## Roadmap Técnico

1. Monorepo
2. ~~OpenAPI~~ (Swagger/OpenAPI disponível no backend Nest)
3. ~~Modelagem banco~~ (schema Prisma + migrações; seed inicial de usuários por migration)
4. Mock fluxo
5. Integração pagamento
6. QR scan
7. Rastreamento
8. Chat
9. Portal loja
10. Observabilidade
11. WebSocket (salas por loja / pedido; alertas no portal)

---

## Pontos Críticos

* Controle de QR (lock obrigatório)
* Sessão de motoboy multi-loja
* Estados claros
* Cancelamento centralizado
* Limite de pedidos por cliente
* **Tempo real no portal da loja** (som + evento ao criar/atualizar pedido), sem confundir WS com persistência: **banco sempre é a verdade**

---

## Próximo Passo

* Implementar **gateway WebSocket** no Nest (salas `store:<id>`, auth na conexão) e emitir eventos após criar/atualizar pedido
* Completar **integração com PSP real** (checkout + webhooks + idempotência)
* Evoluir **portal da loja** (React) consumindo API + WS
