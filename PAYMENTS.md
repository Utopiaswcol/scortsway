# Scortsway — Sistema de Pagos y Retiros

Este documento describe la economía de tokens, la arquitectura de **Fase 1 (funcional)** y **Fase 2 (preparada)**, las tablas de base de datos, los endpoints/webhooks y los pasos exactos para activar las cuentas reales en producción (Render).

## Variables obligatorias para pagos reales

Sin estas variables el servidor **no** acredita tokens ni membresía por un pago real:

| Variable | Para qué |
| --- | --- |
| `NODE_ENV=production` | Bloquea el modo simulado |
| `SWAY_PAYMENT_PROVIDER=nowpayments` | Activa la Fase 1 |
| `SWAY_ALLOW_SIMULATED_PAYMENTS=0` | Impide acreditar sin webhook |
| `NOWPAYMENTS_API_KEY` | Crea la intención de pago |
| `NOWPAYMENTS_IPN_SECRET` | Valida la firma HMAC-SHA512 del webhook |
| `PUBLIC_BASE_URL` | URL pública que NOWPayments usa para el IPN |
| `NOWPAYMENTS_PAY_CURRENCY=usdttrc20` | Red USDT por defecto |

Webhook: `POST /api/sway/payments/webhook/nowpayments`. Si la firma falta o es inválida, la respuesta es 401 y no se toca el saldo. Estados intermedios (`waiting`, `confirming`, `sending`, `partially_paid`) dejan el pago en `pending`. Solo `confirmed` llama a `fulfillConfirmedPayment`, dentro de una transacción idempotente.

---

## 1. Economía obligatoria de Scortsway

| Concepto | Valor | Constante |
| --- | --- | --- |
| Compra usuario | **$0.10 USD por token** | `USER_USD_PER_TOKEN = 0.10` |
| Pago a acompañante | **$0.05 USD por token** | `CREATOR_USD_PER_TOKEN = 0.05` |
| Comisión plataforma | **$0.05 USD por token** | `usd_platform` en `token_ledger` |
| Mínimo de retiro | **$45 USD (900 tokens)** | `MIN_WITHDRAWAL_USD = 45` / `MIN_WITHDRAWAL_TOKENS = 900` |
| Fechas de corte | **Día 14 y último día del mes** | `getCurrentCutoffWindow()` |
| Tiempo de llegada | **2 a 5 días hábiles** (sin retiros diarios) | `PAYOUT_ETA_LABEL` |

- **Paquetes predefinidos** (100% consistentes a `$0.10 USD/token`):
  - `100 tokens` = `$10 USD`
  - `500 tokens` = `$50 USD`
  - `1.000 tokens` = `$100 USD`
  - `2.500 tokens` = `$250 USD`
  - Más **cantidad personalizada** (`1` a `50.000` tokens, respetando límites diarios y semanales de seguridad).
- **Separación estricta de saldos**:
  - Usuario: `balance` (tokens gastables) + `gift_tokens` (tokens de regalo de membresía, no transferibles ni retirables).
  - Acompañante: `earned_tokens` (`$0.05 USD/token`), solo retirable en fechas de corte con mínimo `$45 USD`.
- **Regla de oro**: **nunca** se acreditan tokens ni membresías sin confirmación real y firmada del webhook en producción (`simulated` queda bloqueado en producción salvo `SWAY_ALLOW_SIMULATED_PAYMENTS=1` para QA/staging).

---

## 2. Fase 1 (Funcional) — NOWPayments USDT + Retiros manuales

### 2.1 Recargas internacionales con USDT (NOWPayments)
- Archivo de configuración: `src/server/paymentConfig.ts`
- Proveedor: `src/server/paymentProvider.ts`
- Redes soportadas:
  - `usdttrc20` — Tron (TRC20, por defecto)
  - `usdterc20` — Ethereum (ERC20)
  - `usdtbsc` — BNB Smart Chain (BEP20)
- **Flujo completo**:
  1. El usuario elige un paquete (o cantidad personalizada) y la red USDT en `TokenWalletModal` (o plan de membresía).
  2. El backend registra la intención en `payments` (`status = 'pending'`) y llama a `POST /v1/payment` de NOWPayments con `price_amount` en USD, `price_currency: 'usd'`, `pay_currency`, `order_id` y `ipn_callback_url`.
  3. El frontend muestra un **código QR generado localmente en SVG** (`src/sway/qrSvg.ts`), la dirección USDT con botón **Copiar**, el monto exacto con botón **Copiar**, temporizador y polling automático cada 5s a `GET /api/sway/payments/:id/status`.
  4. NOWPayments envía el IPN a `POST /api/sway/payments/webhook/nowpayments` con cabecera `x-nowpayments-sig`.
  5. El backend verifica la firma oficial **HMAC-SHA512** ordenando recursivamente todas las llaves JSON alfabéticamente antes de firmar (`verifyNowPaymentsSignature`), registra el evento en `payment_events` y aplica las reglas de estado:
     - `finished` / `confirmed` → acreditación atómica e idempotente (`fulfillConfirmedPayment`), registro en `token_ledger` y creación de notificación en `notifications` (`Recarga confirmada: +X tokens acreditados`).
     - `waiting` / `confirming` / `sending` / `partially_paid` → permanece `pending` y queda registrado.
     - `failed` / `expired` / `refunded` → marca `failed` o `expired` sin acreditar jamás tokens.

### 2.2 Retiros de acompañantes (Fase 1 — Manual)
- Proveedor: `ManualPayoutProvider` en `src/server/payoutProvider.ts`.
- Solo cuentas con `profile_kind = 'acompanante'` pueden configurar método de retiro y solicitar pagos (`POST /api/sway/withdrawals`).
- Validaciones estrictas:
  - Mínimo `$45 USD` (`900 tokens`).
  - Solo en fecha de corte (**día 14** o **último día del mes**).
  - Máximo una solicitud activa (`pending` / `approved`) por ciclo de corte (sin retiros diarios).
- Ciclo de estados gestionado por Super Admin (`POST /api/sway/admin/withdrawals/:id`):
  - `pending` (Pendiente) → `approved` (Aprobado) → `paid` (Pagado)
  - o `rejected` (Rechazado, devuelve automáticamente los tokens al saldo `earned_tokens` de la acompañante y notifica).

---

## 3. Fase 2 (Preparada, desactivada por defecto)

### 3.1 Tarjetas internacionales (CCBill / Segpay) + Facturación discreta
- Controlado por `CARD_PAYMENTS_ENABLED=0` y `SWAY_CARD_PROVIDER=ccbill|segpay`.
- Adaptadores listos en `src/server/paymentProvider.ts`: `createCardCheckoutSession()` y `verifyCardWebhook()`.
- Webhook stub listo en `POST /api/sway/payments/webhook/card`.
- Descriptor discreto configurable mediante `SWAY_BILLING_DESCRIPTOR` (por defecto `SWAY DIGITAL SERVICES`).

### 3.2 Retiros automáticos internacionales (Pandablue)
- Controlado por `PAYOUT_AUTO_ENABLED=0`.
- Adaptador listo en `src/server/payoutProvider.ts`: `PandabluePayoutProvider` con validación de destino, envío de lotes (`POST /v1/payouts/batches`) y verificación HMAC-SHA256 de webhooks.
- Webhook stub listo en `POST /api/sway/payouts/webhook/pandablue`.

### 3.3 Contabilidad y futura App de Administración (Super Admin)
- `GET /api/sway/admin/accounting/summary` — Totales consolidados de recargas, membresías, gastos por tipo, comisiones de plataforma (`usd_platform`), retiros por estado y pasivos/saldos separados (usuarios vs acompañantes).
- `GET /api/sway/admin/accounting/export?type=recharges|spends|withdrawals|commissions|events&format=csv|json` — Exportación limpia en CSV (RFC-4180 con BOM UTF-8 para Excel) o JSON.

---

## 4. Tablas de base de datos clave

- `payments`: intenciones y pagos confirmados (`pay_address`, `pay_amount`, `pay_currency`, `expires_at`, `billing_descriptor`, `country_code`, `confirmed_at`, `fulfilled_at`, `ledger_id`).
- `payment_events`: auditoría completa de inicios de pago, webhooks recibidos, firmas válidas/inválidas y errores.
- `token_wallets`: separación de `balance`, `gift_tokens` y `earned_tokens`.
- `token_ledger`: libro mayor contable con `tokens`, `usd_user`, `usd_creator`, `usd_platform`.
- `token_withdrawals`: historial de solicitudes de retiro (`pending`, `approved`, `paid`, `rejected`).
- `notifications`: notificaciones persistidas al usuario/acompañante (integradas también en `/api/sway/notices`).

---

## 5. Activación en Render (Producción)

1. Crea tu cuenta en **NOWPayments** (o usa Sandbox para pruebas iniciales con `NOWPAYMENTS_SANDBOX=1`).
2. En el panel de NOWPayments → *Store Settings*, genera:
   - **API Key** → `NOWPAYMENTS_API_KEY`
   - **IPN Secret Key** → `NOWPAYMENTS_IPN_SECRET`
3. Configura en Render (*Environment Variables*):
   ```env
   NODE_ENV=production
   SWAY_PAYMENT_PROVIDER=nowpayments
   SWAY_ALLOW_SIMULATED_PAYMENTS=0
   PUBLIC_BASE_URL=https://scortsway.com
   SWAY_BILLING_DESCRIPTOR=SWAY DIGITAL SERVICES
   NOWPAYMENTS_API_KEY=tu_api_key_real
   NOWPAYMENTS_IPN_SECRET=tu_ipn_secret_real
   NOWPAYMENTS_PAY_CURRENCY=usdttrc20
   NOWPAYMENTS_SANDBOX=0
   CARD_PAYMENTS_ENABLED=0
   PAYOUT_AUTO_ENABLED=0
   ```
4. Verifica el endpoint de salud `GET /api/sway/health` y revisa `paymentGateway.realGatewayReady: true` y `webhookSecretConfigured: true` en `/api/sway/wallet` (o `/api/sway/admin/accounting/summary`).
5. Cuando estén listas las credenciales de **CCBill/Segpay** o **Pandablue**, solo activa `CARD_PAYMENTS_ENABLED=1` o `PAYOUT_AUTO_ENABLED=1` junto con sus claves en Render.
