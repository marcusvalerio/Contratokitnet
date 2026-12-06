# Kitnets Beth

Sistema de gestão das kitnets: inquilinos, contratos (PDF e assinatura pela Autentique), cobranças com lembrete no WhatsApp, avisos push e relatórios.

**Stack:** Next.js 15 (App Router) + Tailwind 4 + Neon Postgres, PWA instalável (Android/iPhone), hospedado na Vercel.

## Funcionalidades
- **Painel**: recebido/a receber no mês, atrasos, ocupação e lista "O que fazer agora" com botões **WhatsApp** (mensagem pronta) e **Recebi**.
- **Cobranças**: geradas automaticamente todo mês a partir de cada contrato (valor + dia de vencimento). Multa e juros calculados nos atrasos.
- **Inquilinos**: cadastro, histórico de pagamentos, pontualidade.
- **Contratos**: gerados a partir do cadastro, PDF, envio para assinatura (Autentique), reajuste, registro de saída.
- **Relatórios**: semana, mês, mês passado e ano, com KPIs, gráficos, ranking por kitnet e entradas/saídas. Dá para imprimir ou salvar em PDF.
- **Avisos**: push diário às 9h (Vercel Cron) com "aluguel de fulano vence amanhã". Tocar no aviso abre o WhatsApp com a mensagem.
- **Acessos**: administradora (edita) e leitor (só vê).

## Rodar localmente
```bash
cp .env.example .env.local   # preencha
npm install && npm run dev
```
Abra `/setup` no primeiro acesso para criar a conta da administradora. Esquema do banco: `db/schema.sql`.

## Instalar no celular
- **Android**: abra o site no Chrome → menu ⋮ → *Instalar app*. Para gerar um **APK**, use https://www.pwabuilder.com com a URL do site (Android → Download). O pacote sai assinado e pronto para instalar.
- **iPhone**: abra no Safari → Compartilhar → *Adicionar à Tela de Início*. As notificações funcionam no iOS 16.4 ou mais recente com o app instalado.

O código antigo (página única) está em `legacy/index.html`.
