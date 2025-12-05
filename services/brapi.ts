// services/brapi.ts

interface HistoricalPrice {
  date: string;
  close: number;
}

let historicalData: Record<string, HistoricalPrice[]> = {};
let currentIndex = 0;

async function fetchApi(endpoint: string) {
  try {
    const url = `https://brapi.dev/api/${endpoint}`;
    console.log('Requisição para:', url);
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`Erro na API Brapi: ${res.statusText}`);
      return null;
    }
    const data = await res.json();
    return data;
  } catch (error) {
    console.error("Falha ao buscar dados da Brapi:", error);
    return null;
  }
}

export async function fetchHistoricalData(ticker: string) {
  try {
    // Corrigido o endpoint para formato correto
    const endpoint = `quote/${ticker}`;
    const data = await fetchApi(endpoint);

    if (!data?.results?.[0]) {
      console.error(`Sem dados para ${ticker}`);
      return null;
    }

    // Criando dados históricos a partir do preço atual e variação
    const currentPrice = data.results[0].regularMarketPrice;
    const previousClose = data.results[0].regularMarketPreviousClose;
    const variation = (currentPrice - previousClose) / 365;

    // Gerando 365 dias de dados simulados baseados na variação real
    const historicalPrices: HistoricalPrice[] = [];
    let price = previousClose;

    for (let i = 365; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);

      price += variation + (Math.random() - 0.5) * variation * 2;
      price = Math.max(0.01, price);

      historicalPrices.push({
        date: date.toISOString().split('T')[0],
        close: Number(price.toFixed(2))
      });
    }

    return historicalPrices;
  } catch (error) {
    console.error("Falha ao buscar histórico:", error);
    return null;
  }
}

export async function initializeHistoricalData(tickers: string[]) {
  const promises = tickers.map(ticker => fetchHistoricalData(ticker));
  const results = await Promise.all(promises);

  tickers.forEach((ticker, index) => {
    if (results[index]) {
      historicalData[ticker] = results[index];
    }
  });

  currentIndex = 0;
  return Object.keys(historicalData).length > 0;
}

export async function fetchLatestPriceForTicker(ticker: string) {
  if (!historicalData[ticker]) {
    return null;
  }

  const data = historicalData[ticker];
  const price = data[currentIndex].close;
  const previousPrice = currentIndex > 0 ? data[currentIndex - 1].close : price;
  const history = data
    .slice(Math.max(0, currentIndex - 5), currentIndex + 1)
    .map(d => d.close);

  return { price, history };
}

export function advanceTime() {
  const maxLength = Math.min(
    ...Object.values(historicalData).map(data => data.length)
  );
  currentIndex = (currentIndex + 1) % maxLength;
}
