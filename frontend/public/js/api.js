import { validateData } from './data.js';

export async function fetchResource(resource, config, fetcher = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);
  try {
    const response = await fetcher(`${config.apiUrl.replace(/\/$/, '')}/${resource}`, {
      method: 'GET', signal: controller.signal, cache: 'no-store', credentials: 'omit',
    });
    if (!response.ok) throw new Error(`Não foi possível consultar os dados (HTTP ${response.status}). Tente novamente.`);
    return validateData(resource, await response.json());
  } catch (error) {
    if (error.name === 'AbortError') throw new Error('A API demorou para responder. Tente novamente.');
    if (error instanceof TypeError) throw new Error('Não foi possível conectar à API. Verifique a conexão e tente novamente.');
    if (error instanceof SyntaxError) throw new Error('A resposta da API não pôde ser lida. Tente novamente.');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
