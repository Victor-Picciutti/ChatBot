// ===========================
// NAVEGAÇÃO
// ===========================
function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

  document.getElementById('section-' + name).classList.add('active');
  document.querySelectorAll('.nav-btn').forEach(b => {
    if (b.getAttribute('onclick').includes(name)) b.classList.add('active');
  });

  // Carrega a tabela automaticamente ao entrar na seção
  if (name === 'listar')   carregarProdutos();
  if (name === 'buscar')   limparBusca();
  if (name === 'atualizar') carregarSelectAtualizar();
  if (name === 'excluir')  carregarSelectExcluir();
}

// ===========================
// CHATBOT
// ===========================
const chatBox   = document.getElementById('chatBox');
const chatInput = document.getElementById('chatInput');

function addMsg(texto, tipo) {
  const div = document.createElement('div');
  div.className = 'msg ' + tipo;

  const avatar = document.createElement('div');
  avatar.className = 'msg-avatar';
  avatar.textContent = tipo === 'bot' ? '⬡' : '●';

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.innerHTML = texto;

  div.appendChild(avatar);
  div.appendChild(bubble);
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function addTyping() {
  const div = document.createElement('div');
  div.className = 'msg bot';
  div.id = 'typing-indicator';
  div.innerHTML = `
    <div class="msg-avatar">⬡</div>
    <div class="msg-bubble" style="color:var(--text-muted);font-style:italic;">digitando...</div>
  `;
  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function removeTyping() {
  const t = document.getElementById('typing-indicator');
  if (t) t.remove();
}

async function enviarMensagem() {
  const texto = chatInput.value.trim();
  if (!texto) return;

  addMsg(texto, 'user');
  chatInput.value = '';
  addTyping();

  try {
    const res = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensagem: texto })
    });
    const data = await res.json();
    removeTyping();
    addMsg(data.resposta, 'bot');

    if (data.encerrar) {
      chatInput.disabled = true;
      document.getElementById('sendBtn').disabled = true;
      chatInput.placeholder = 'Conversa encerrada.';
    }
  } catch (err) {
    removeTyping();
    addMsg('⚠️ Erro ao conectar com o servidor.', 'bot');
  }
}

function quickSend(texto) {
  chatInput.value = texto;
  enviarMensagem();
}

chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') enviarMensagem();
});

// ===========================
// CADASTRAR PRODUTO
// ===========================
async function cadastrarProduto() {
  const nome      = document.getElementById('produtoNome').value.trim();
  const categoria = document.getElementById('produtoCategoria').value;
  const preco     = document.getElementById('produtoPreco').value;
  const estoque   = document.getElementById('produtoEstoque').value;
  const msg       = document.getElementById('cadastroMsg');

  if (!nome || !categoria || !preco || !estoque) {
    showMsg(msg, 'Preencha todos os campos.', 'error');
    return;
  }

  try {
    const res = await fetch('/produtos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome,
        categoria,
        preco: parseFloat(preco),
        estoque: parseInt(estoque)
      })
    });
    const data = await res.json();

    if (res.ok) {
      showMsg(msg, '✅ ' + data.mensagem, 'success');
      document.getElementById('produtoNome').value     = '';
      document.getElementById('produtoCategoria').value = '';
      document.getElementById('produtoPreco').value    = '';
      document.getElementById('produtoEstoque').value  = '';
    } else {
      showMsg(msg, '❌ ' + data.erro, 'error');
    }
  } catch {
    showMsg(msg, '❌ Erro ao conectar.', 'error');
  }
}

// ===========================
// LISTAR PRODUTOS
// ===========================
async function carregarProdutos() {
  const tbody = document.getElementById('tabelaProdutos');
  tbody.innerHTML = '<tr><td colspan="6" class="empty-row">Carregando...</td></tr>';

  try {
    const res  = await fetch('/produtos');
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="empty-row">Nenhum produto cadastrado.</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${p.nome}</td>
        <td>${p.categoria}</td>
        <td>R$ ${parseFloat(p.preco).toFixed(2)}</td>
        <td>${p.estoque}</td>
        <td>
         
        </td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="6" class="empty-row">Erro ao carregar.</td></tr>';
  }
}

// ===========================
// BUSCAR PRODUTO
// ===========================
function limparBusca() {
  document.getElementById('buscaNome').value = '';
  document.getElementById('tabelaBusca').innerHTML =
    '<tr><td colspan="5" class="empty-row">Digite um nome para buscar.</td></tr>';
}

async function buscarProduto() {
  const termo = document.getElementById('buscaNome').value.trim();
  const tbody = document.getElementById('tabelaBusca');

  if (!termo) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Digite um nome para buscar.</td></tr>';
    return;
  }

  tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Buscando...</td></tr>';

  try {
    const res  = await fetch('/produtos/buscar?nome=' + encodeURIComponent(termo));
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Nenhum produto encontrado.</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(p => `
      <tr>
        <td>${p.id}</td>
        <td>${p.nome}</td>
        <td>${p.categoria}</td>
        <td>R$ ${parseFloat(p.preco).toFixed(2)}</td>
        <td>${p.estoque}</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Erro ao buscar.</td></tr>';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const buscaInput = document.getElementById('buscaNome');
  if (buscaInput) {
    buscaInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') buscarProduto();
    });
  }
});

// ===========================
// ATUALIZAR PRODUTO
// ===========================
async function carregarSelectAtualizar() {
  const select = document.getElementById('atualizarSelect');
  select.innerHTML = '<option value="">Carregando...</option>';

  try {
    const res  = await fetch('/produtos');
    const data = await res.json();

    if (!data.length) {
      select.innerHTML = '<option value="">Nenhum produto cadastrado</option>';
      return;
    }

    select.innerHTML = '<option value="">Selecione um produto...</option>' +
      data.map(p => `<option value="${p.id}">${p.id} — ${p.nome}</option>`).join('');
  } catch {
    select.innerHTML = '<option value="">Erro ao carregar</option>';
  }
}

async function preencherFormAtualizar() {
  const id = document.getElementById('atualizarSelect').value;
  if (!id) return;

  try {
    const res  = await fetch('/produtos/' + id);
    const p    = await res.json();

    document.getElementById('atualizarNome').value      = p.nome;
    document.getElementById('atualizarCategoria').value = p.categoria;
    document.getElementById('atualizarPreco').value     = p.preco;
    document.getElementById('atualizarEstoque').value   = p.estoque;
  } catch {
    showMsg(document.getElementById('atualizarMsg'), '❌ Erro ao carregar produto.', 'error');
  }
}

async function atualizarProduto() {
  const id        = document.getElementById('atualizarSelect').value;
  const nome      = document.getElementById('atualizarNome').value.trim();
  const categoria = document.getElementById('atualizarCategoria').value;
  const preco     = document.getElementById('atualizarPreco').value;
  const estoque   = document.getElementById('atualizarEstoque').value;
  const msg       = document.getElementById('atualizarMsg');

  if (!id) {
    showMsg(msg, 'Selecione um produto.', 'error');
    return;
  }
  if (!nome || !categoria || !preco || !estoque) {
    showMsg(msg, 'Preencha todos os campos.', 'error');
    return;
  }

  try {
    const res = await fetch('/produtos/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome,
        categoria,
        preco: parseFloat(preco),
        estoque: parseInt(estoque)
      })
    });
    const data = await res.json();

    if (res.ok) {
      showMsg(msg, '✅ ' + data.mensagem, 'success');
      carregarSelectAtualizar();
    } else {
      showMsg(msg, '❌ ' + data.erro, 'error');
    }
  } catch {
    showMsg(msg, '❌ Erro ao conectar.', 'error');
  }
}

// ===========================
// EXCLUIR PRODUTO
// ===========================
async function carregarSelectExcluir() {
  const select = document.getElementById('excluirSelect');
  select.innerHTML = '<option value="">Carregando...</option>';

  try {
    const res  = await fetch('/produtos');
    const data = await res.json();

    if (!data.length) {
      select.innerHTML = '<option value="">Nenhum produto cadastrado</option>';
      return;
    }

    select.innerHTML = '<option value="">Selecione um produto...</option>' +
      data.map(p => `<option value="${p.id}">${p.id} — ${p.nome}</option>`).join('');
  } catch {
    select.innerHTML = '<option value="">Erro ao carregar</option>';
  }
}

async function excluirProduto() {
  const id  = document.getElementById('excluirSelect').value;
  const msg = document.getElementById('excluirMsg');

  if (!id) {
    showMsg(msg, 'Selecione um produto.', 'error');
    return;
  }

  const nome = document.getElementById('excluirSelect').selectedOptions[0].text;
  if (!confirm(`Excluir "${nome}"?`)) return;

  await _deletarProduto(id, msg);
  carregarSelectExcluir();
}

async function excluirProdutoRapido(id, nome) {
  if (!confirm(`Excluir "${nome}"?`)) return;
  await _deletarProduto(id, null);
  carregarProdutos();
}

async function _deletarProduto(id, msgEl) {
  try {
    const res  = await fetch('/produtos/' + id, { method: 'DELETE' });
    const data = await res.json();
    if (msgEl) showMsg(msgEl, '✅ ' + data.mensagem, 'success');
  } catch {
    if (msgEl) showMsg(msgEl, '❌ Erro ao excluir.', 'error');
  }
}

// ===========================
// UTILITÁRIOS
// ===========================
function showMsg(el, texto, tipo) {
  el.textContent = texto;
  el.className = 'form-msg ' + tipo;
  setTimeout(() => { el.className = 'form-msg'; el.textContent = ''; }, 4000);
}