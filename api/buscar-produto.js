// api/buscar-produto.js
// Function gratuita (Vercel) que recebe um link do Mercado Livre e devolve
// nome, imagens, preço, descrição e categoria, usando a API pública oficial do ML.

export default async function handler(req, res) {
  // Libera chamadas vindas do seu site (ajuste o domínio depois de publicar, se quiser travar mais)
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const link = req.query.link;
  if (!link) {
    return res.status(400).json({ erro: "Envie o link do anúncio em ?link=" });
  }

  try {
    // 1. Segue o link (funciona também com links curtos /sec/, que redirecionam)
    // até chegar na URL final, pra extrair o ID do anúncio (formato MLB123456789)
    const respostaLink = await fetch(link, { redirect: "follow" });
    const urlFinal = respostaLink.url;

    const match = urlFinal.match(/MLB-?(\d+)/i);
    if (!match) {
      return res.status(422).json({ erro: "Não encontrei o ID do anúncio nesse link." });
    }
    const itemId = "MLB" + match[1];

    // 2. Busca os dados do item na API oficial do Mercado Livre
    const [respItem, respDescricao] = await Promise.all([
      fetch(`https://api.mercadolibre.com/items/${itemId}`),
      fetch(`https://api.mercadolibre.com/items/${itemId}/description`)
    ]);

    if (!respItem.ok) {
      return res.status(404).json({ erro: "Não encontrei esse anúncio na API do Mercado Livre." });
    }

    const item = await respItem.json();
    const descricaoJson = respDescricao.ok ? await respDescricao.json() : null;

    const descricaoTexto = descricaoJson?.plain_text
      || item.attributes?.find(a => a.id === "SHORT_DESCRIPTION")?.value_name
      || "";

    const dados = {
      nome: item.title || "",
      preco: item.price ?? "",
      imagem: item.pictures?.[0]?.url || item.thumbnail || "",
      imagens: (item.pictures || []).map(p => p.url),
      descricao: descricaoTexto.slice(0, 400),
      categoria: item.category_id || "",
      linkOriginal: item.permalink || urlFinal
    };

    return res.status(200).json(dados);
  } catch (erro) {
    return res.status(500).json({ erro: "Erro ao buscar o anúncio: " + erro.message });
  }
}
