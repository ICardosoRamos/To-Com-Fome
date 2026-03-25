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
* NestJS backend
* Postgres
* **Prisma ORM**

---

## Roadmap Técnico

1. Monorepo
2. OpenAPI
3. Modelagem banco
4. Mock fluxo
5. Integração pagamento
6. QR scan
7. Rastreamento
8. Chat
9. Portal loja
10. Observabilidade

---

## Pontos Críticos

* Controle de QR (lock obrigatório)
* Sessão de motoboy multi-loja
* Estados claros
* Cancelamento centralizado
* Limite de pedidos por cliente

---

## Próximo Passo

* Modelar schema Prisma
* Iniciar desenvolvimento do MVP
