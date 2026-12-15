import axios from 'axios';

const api = axios.create({
  baseURL: window.__APP_CONFIG__?.API_URL || import.meta.env.VITE_API_URL || 'http://localhost:8081',
  headers: { 'Content-Type': 'application/json' },
});

export async function criarRequisicoes({ quantidade, descricao }) {
  const body = descricao?.trim() ? { descricao: descricao.trim() } : {};
  const { data } = await api.post('/requisicoes', body, { params: { quantidade } });
  return data;
}

export async function listarRequisicoes(origem = 'postgres') {
  const { data } = await api.get(origem === 'redis' ? '/requisicoes/redis' : '/requisicoes');
  return data;
}

export async function buscarResumo() {
  const { data } = await api.get('/requisicoes/resumo');
  return data;
}

export async function limparCache() {
  const { data } = await api.delete('/requisicoes/cache');
  return data;
}

export async function excluirRequisicoes() {
  const { data } = await api.delete('/requisicoes');
  return data;
}
