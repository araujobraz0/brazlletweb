# Brazllet (site)

Site em React + Vite. Usa o mesmo login e os mesmos dados do app antigo (Supabase).

## Rodar no computador

```
npm install
npm run dev
```

## Publicar

1. Crie um repositório novo no GitHub (por exemplo `brazllet-web`) e envie esta pasta inteira (sem `node_modules`).
2. Na Vercel: **Add New → Project**, escolha o repositório e clique em **Deploy**. Nada para configurar: o Vite é reconhecido sozinho.
3. No Supabase: **Authentication → URL Configuration → Redirect URLs**, adicione `https://SEU-SITE.vercel.app/**`. Sem isso, o login com Google e os links de e-mail não voltam para o site novo.

## Onde fica cada coisa

- `src/pages/` uma tela por arquivo (Home, Variaveis, Fixos, Cartoes, Ajustes, Login...)
- `src/components/home/` as partes da tela inicial (saldo, anel de categorias, calendário de calor)
- `src/state/finance.tsx` carrega e salva os dados no Supabase, com desfazer e refazer
- `src/state/stats.ts` as contas (saldo, acumulado, faturas)
- `src/styles/` cores (`tokens.css`) e visual (`components.css`)

## Atalho do iPhone (toque duplo nas costas)

Atalhos → Abrir URLs → `https://SEU-SITE.vercel.app/?novo=gasto`. Depois, em Ajustes → Acessibilidade → Toque → Toque nas Costas, escolha o atalho.

## Atenção

O app antigo e o site gravam na mesma conta. Use um de cada vez: quem gravar por último vence.
