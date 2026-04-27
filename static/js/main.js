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
      document.getElementById('sendBtn').disabled = false;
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
// CLIENTES
// ===========================
async function cadastrarCliente() {
  const nome = document.getElementById('clienteNome').value.trim();
  const cpf  = document.getElementById('clienteCpf').value.trim();
  const msg  = document.getElementById('clienteMsg');

  if (!nome || !cpf) {
    showMsg(msg, 'Preencha todos os campos.', 'error');
    return;
  }

  try {
    const res = await fetch('/clientes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, cpf })
    });
    const data = await res.json();

    if (res.ok) {
      showMsg(msg, '✅ ' + data.mensagem, 'success');
      document.getElementById('clienteNome').value = '';
      document.getElementById('clienteCpf').value = '';
      carregarClientes();
    } else {
      showMsg(msg, '❌ ' + data.erro, 'error');
    }
  } catch {
    showMsg(msg, '❌ Erro ao conectar.', 'error');
  }
}

async function carregarClientes() {
  const tbody = document.getElementById('tabelaClientes');
  tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Carregando...</td></tr>';

  try {
    const res = await fetch('/clientes');
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Nenhum cliente cadastrado.</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(c => `
      <tr>
        <td>${c.id}</td>
        <td>${c.nome}</td>
        <td>${c.cpf}</td>
        <td><button class="btn-delete" onclick="excluirCliente(${c.id})">Excluir</button></td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Erro ao carregar.</td></tr>';
  }
}

async function excluirCliente(id) {
  if (!confirm('Excluir cliente #' + id + '?')) return;

  await fetch('/clientes/' + id, { method: 'DELETE' });
  carregarClientes();
}

// ===========================
// CARTÕES
// ===========================
async function cadastrarCartao() {
  const id_cliente   = document.getElementById('cartaoIdCliente').value;
  const numero_cartao = document.getElementById('cartaoNumero').value.trim();
  const limite       = document.getElementById('cartaoLimite').value;
  const msg          = document.getElementById('cartaoMsg');

  if (!id_cliente || !numero_cartao || !limite) {
    showMsg(msg, 'Preencha todos os campos.', 'error');
    return;
  }

  try {
    const res = await fetch('/cartoes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_cliente, numero_cartao, limite: parseFloat(limite) })
    });
    const data = await res.json();

    if (res.ok) {
      showMsg(msg, '✅ ' + data.mensagem, 'success');
      document.getElementById('cartaoIdCliente').value = '';
      document.getElementById('cartaoNumero').value = '';
      document.getElementById('cartaoLimite').value = '';
      carregarCartoes();
    } else {
      showMsg(msg, '❌ ' + data.erro, 'error');
    }
  } catch {
    showMsg(msg, '❌ Erro ao conectar.', 'error');
  }
}

async function carregarCartoes() {
  const tbody = document.getElementById('tabelaCartoes');
  tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Carregando...</td></tr>';

  try {
    const res = await fetch('/cartoes');
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Nenhum cartão cadastrado.</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(c => `
      <tr>
        <td>${c.id}</td>
        <td>${c.nome_cliente || '—'}</td>
        <td>${c.numero_cartao}</td>
        <td>R$ ${parseFloat(c.limite).toFixed(2)}</td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="4" class="empty-row">Erro ao carregar.</td></tr>';
  }
}

// ===========================
// FATURAS
// ===========================
async function cadastrarFatura() {
  const id_cartao   = document.getElementById('faturaIdCartao').value;
  const valor       = document.getElementById('faturaValor').value;
  const vencimento  = document.getElementById('faturaVencimento').value;
  const status      = document.getElementById('faturaStatus').value;
  const msg         = document.getElementById('faturaMsg');

  if (!id_cartao || !valor || !vencimento) {
    showMsg(msg, 'Preencha todos os campos.', 'error');
    return;
  }

  try {
    const res = await fetch('/faturas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_cartao, valor: parseFloat(valor), vencimento, status })
    });
    const data = await res.json();

    if (res.ok) {
      showMsg(msg, '✅ ' + data.mensagem, 'success');
      document.getElementById('faturaIdCartao').value = '';
      document.getElementById('faturaValor').value = '';
      document.getElementById('faturaVencimento').value = '';
      carregarFaturas();
    } else {
      showMsg(msg, '❌ ' + data.erro, 'error');
    }
  } catch {
    showMsg(msg, '❌ Erro ao conectar.', 'error');
  }
}

async function carregarFaturas() {
  const tbody = document.getElementById('tabelaFaturas');
  tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Carregando...</td></tr>';

  try {
    const res = await fetch('/faturas');
    const data = await res.json();

    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Nenhuma fatura cadastrada.</td></tr>';
      return;
    }

    tbody.innerHTML = data.map(f => `
      <tr>
        <td>${f.id}</td>
        <td>#${f.id_cartao}</td>
        <td>R$ ${parseFloat(f.valor).toFixed(2)}</td>
        <td>${f.vencimento}</td>
        <td><span class="badge ${f.status === 'paga' ? 'badge-paid' : 'badge-open'}">${f.status}</span></td>
      </tr>
    `).join('');
  } catch {
    tbody.innerHTML = '<tr><td colspan="5" class="empty-row">Erro ao carregar.</td></tr>';
  }
}

// ===========================
// UTILITÁRIOS
// ===========================
function showMsg(el, texto, tipo) {
  el.textContent = texto;
  el.className = 'form-msg ' + tipo;
  setTimeout(() => { el.className = 'form-msg'; }, 4000);
}