import { useCallback, useEffect, useState } from 'react';
import { buscarResumo, criarRequisicoes, excluirRequisicoes, limparCache, listarRequisicoes } from './services/api';
import './App.css';

function dataLocal(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString('pt-BR');
}

export default function App() {
  const [quantidade, setQuantidade] = useState(3);
  const [descricao, setDescricao] = useState('Análise de amostra');
  const [requisicoes, setRequisicoes] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [origem, setOrigem] = useState('postgres');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [busy, setBusy] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  const carregarDados = useCallback(async (source = origem) => {
    try {
      setErro('');
      const [lista, sumario] = await Promise.all([listarRequisicoes(source), buscarResumo()]);
      setRequisicoes(Array.isArray(lista) ? lista : lista?.requisicoes || []);
      setResumo(sumario);
    } catch (err) {
      setErro(err.response?.data?.message || 'Não foi possível conectar à API. Confira se o serviço está ativo em localhost:8081.');
    }
  }, [origem]);

  useEffect(() => { carregarDados(); }, [carregarDados]);
  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => carregarDados(), 5000);
    return () => clearInterval(timer);
  }, [autoRefresh, carregarDados]);

  async function executar(operacao, sucesso) {
    try {
      setBusy(true); setErro(''); setMensagem('');
      await operacao();
      setMensagem(sucesso);
      await carregarDados();
    } catch (err) {
      setErro(err.response?.data?.message || 'A operação não foi concluída. Verifique a conexão com a API.');
    } finally { setBusy(false); }
  }

  function enviar(event) {
    event.preventDefault();
    const qtd = Number(quantidade);
    if (!Number.isInteger(qtd) || qtd < 1 || qtd > 500) { setErro('Informe uma quantidade entre 1 e 500.'); return; }
    executar(() => criarRequisicoes({ quantidade: qtd, descricao }), `${qtd} requisição(ões) enviada(s) para processamento.`);
  }

  return <main className="app-shell">
    <header className="topbar"><a className="brand" href="#inicio"><span className="brand-mark">F</span> fila<span>lab</span></a><div className="api-state"><i /> API <b>{window.__APP_CONFIG__?.API_URL || import.meta.env.VITE_API_URL || 'localhost:8081'}</b></div></header>
    <section className="intro" id="inicio"><div className="eyebrow"><span /> PAINEL DE OPERAÇÕES</div><h1>Requisições,<br/><em>em movimento.</em></h1><p>Dispare tarefas e acompanhe o processamento em tempo real.</p></section>
    {erro && <div className="notice error" role="alert">{erro}<button onClick={() => setErro('')} aria-label="Fechar">×</button></div>}
    {mensagem && <div className="notice success" role="status">✓ &nbsp;{mensagem}<button onClick={() => setMensagem('')} aria-label="Fechar">×</button></div>}
    <section className="workspace">
      <div className="panel create-panel"><div className="panel-heading"><div><span className="step">01 / NOVA TAREFA</span><h2>Criar requisições</h2></div><span className="icon-badge">↗</span></div>
        <form onSubmit={enviar}><label htmlFor="descricao">Descrição <span>opcional</span></label><input id="descricao" value={descricao} onChange={e => setDescricao(e.target.value)} placeholder="Ex: Análise de amostra" maxLength={180}/>
          <label htmlFor="quantidade">Quantidade <span>máximo 500</span></label><div className="quantity-row"><button type="button" onClick={() => setQuantidade(String(Math.max(1, Number(quantidade) - 1)))} aria-label="Diminuir">−</button><input id="quantidade" type="number" min="1" max="500" value={quantidade} onChange={e => setQuantidade(e.target.value)}/><button type="button" onClick={() => setQuantidade(String(Math.min(500, Number(quantidade) + 1)))} aria-label="Aumentar">+</button></div>
          <button className="button primary submit" disabled={busy} type="submit">{busy ? 'Enviando…' : 'Enviar para processamento'} <span>↗</span></button>
        </form><div className="hint"><span>⌁</span> Processamento assíncrono via fila</div>
      </div>
      <div className="panel summary-panel"><div className="panel-heading"><div><span className="step">02 / VISÃO GERAL</span><h2>Resumo</h2></div><button className="icon-button" onClick={() => carregarDados()} aria-label="Atualizar resumo">↻</button></div>
        <div className="summary-content">{resumo && typeof resumo === 'object' ? Object.entries(resumo).filter(([key]) => key.toLowerCase() !== 'origem').slice(0, 4).map(([key, value]) => <div className="metric" key={key}><span>{key.replace(/([A-Z])/g, ' $1').replace(/_/g, ' ')}</span><strong>{typeof value === 'object' ? JSON.stringify(value) : value ?? '—'}</strong></div>) : <div className="summary-empty">Resumo indisponível</div>}</div>
        <div className="cache-note"><span className="cache-dot"/> Cache <strong>{resumo?.origem || 'Redis'}</strong></div>
      </div>
    </section>
    <section className="panel list-panel"><div className="list-header"><div><span className="step">03 / ACOMPANHAMENTO</span><h2>Requisições <span className="count">{requisicoes.length}</span></h2></div><div className="list-actions"><label className="refresh-toggle"><input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)}/> Atualização automática</label><button className="button secondary" disabled={busy} onClick={() => executar(limparCache, 'Cache do Redis removido.')}>Limpar cache</button><button className="button danger" disabled={busy} onClick={() => { if (window.confirm('Apagar todas as requisições do PostgreSQL?')) executar(excluirRequisicoes, 'Requisições removidas do PostgreSQL.'); }}>Apagar dados</button><button className="icon-button refresh" onClick={() => carregarDados()} aria-label="Atualizar lista">↻</button></div></div>
      <div className="table-tools"><div className="tabs"><button className={origem === 'postgres' ? 'active' : ''} onClick={() => setOrigem('postgres')}>PostgreSQL</button><button className={origem === 'redis' ? 'active' : ''} onClick={() => setOrigem('redis')}>Redis cache</button></div><span className="live"><i/> {autoRefresh ? 'ATUALIZA A CADA 5S' : 'ATUALIZAÇÃO MANUAL'}</span></div>
      <div className="table-wrap"><table><thead><tr><th>ID</th><th>DESCRIÇÃO</th><th>STATUS</th><th>CRIADO EM</th><th>PROCESSADO EM</th></tr></thead><tbody>{requisicoes.length ? requisicoes.map((item, i) => <tr key={item.id ?? i}><td className="id-cell">#{item.id}</td><td className="description-cell">{item.descricao || '—'}</td><td><span className={`status ${String(item.status || '').toLowerCase().replace(/\s/g, '-')}`}>{item.status || 'Pendente'}</span></td><td>{dataLocal(item.criadoEm)}</td><td>{dataLocal(item.processadoEm)}</td></tr>) : <tr><td colSpan="5" className="empty-state"><span>⌁</span><strong>Nenhuma requisição por aqui</strong><small>Crie uma tarefa para começar o acompanhamento.</small></td></tr>}</tbody></table></div>
      <footer className="list-footer"><span>Exibindo <b>{requisicoes.length}</b> requisições</span><span>Fonte: <b>{origem === 'redis' ? 'Redis' : 'PostgreSQL'}</b></span></footer>
    </section><footer className="page-footer"><span>FILALAB <i>•</i> PAINEL DE CONTROLE</span><span>PROCESSAMENTO ASSÍNCRONO</span></footer>
  </main>;
}
