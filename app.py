from flask import Flask, render_template, request, jsonify
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
import pandas as pd
import sqlite3

app = Flask(__name__)

# ==============================
# 🗄️ BANCO DE DADOS
# ==============================
def get_db():
    conn = sqlite3.connect('banco.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""CREATE TABLE IF NOT EXISTS clientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, nome TEXT, cpf TEXT UNIQUE)""")
    cursor.execute("""CREATE TABLE IF NOT EXISTS cartoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT, id_cliente INTEGER,
        numero_cartao TEXT, limite REAL, FOREIGN KEY (id_cliente) REFERENCES clientes(id))""")
    cursor.execute("""CREATE TABLE IF NOT EXISTS faturas (
        id INTEGER PRIMARY KEY AUTOINCREMENT, id_cartao INTEGER,
        valor REAL, vencimento TEXT, status TEXT, FOREIGN KEY (id_cartao) REFERENCES cartoes(id))""")
    conn.commit()
    conn.close()

init_db()

# ==============================
# 🤖 CHATBOT ML
# ==============================
perguntas = pd.read_csv('data/perguntas.csv')
frases = perguntas['frase'].astype(str).tolist()
categorias = perguntas['categoria'].astype(str).tolist()

vetorizador = CountVectorizer()
X = vetorizador.fit_transform(frases)
modelo = MultinomialNB()
modelo.fit(X, categorias)

respostas = {
    "limite": "Você pode consultar o limite no aplicativo.",
    "fatura": "Sua fatura pode ser consultada no aplicativo.",
    "bloqueio": "Bloqueie seu cartão pelo app imediatamente.",
    "desbloqueio": "Você pode desbloquear pelo aplicativo.",
    "parcelamento": "Solicite parcelamento pelo app.",
    "vencimento": "Consulte o vencimento no aplicativo.",
    "cancelamento": "Você pode cancelar pelo app.",
    "cumprimento": "Olá! Como posso ajudar?",
    "segunda_via_cartao": "Segunda via solicitada!"
}

# ==============================
# 🌐 ROTAS
# ==============================
@app.route('/')
def index():
    return render_template('index.html')

@app.route('/chat', methods=['POST'])
def chat():
    dados = request.get_json()
    pergunta = dados.get('mensagem', '').lower().strip()

    if pergunta == 'sair':
        return jsonify({'resposta': '👋 Tchau! Até logo! Se precisar de algo, é só chamar.', 'encerrar': False})

    pergunta_vetorizada = vetorizador.transform([pergunta])
    categoria = modelo.predict(pergunta_vetorizada)[0]
    resposta = respostas.get(categoria, "Não entendi. Pode reformular?")
    return jsonify({'resposta': resposta, 'encerrar': False})

# ==============================
# 👤 CLIENTES
# ==============================
@app.route('/clientes', methods=['GET'])
def listar_clientes():
    conn = get_db()
    clientes = conn.execute("SELECT * FROM clientes").fetchall()
    conn.close()
    return jsonify([dict(c) for c in clientes])

@app.route('/clientes', methods=['POST'])
def cadastrar_cliente():
    dados = request.get_json()
    try:
        conn = get_db()
        conn.execute("INSERT INTO clientes (nome, cpf) VALUES (?, ?)", (dados['nome'], dados['cpf']))
        conn.commit()
        conn.close()
        return jsonify({'mensagem': 'Cliente cadastrado com sucesso!'})
    except sqlite3.IntegrityError:
        return jsonify({'erro': 'CPF já cadastrado.'}), 400

@app.route('/clientes/<int:id>', methods=['DELETE'])
def excluir_cliente(id):
    conn = get_db()
    conn.execute("DELETE FROM clientes WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Cliente excluído.'})

# ==============================
# 💳 CARTÕES
# ==============================
@app.route('/cartoes', methods=['GET'])
def listar_cartoes():
    conn = get_db()
    cartoes = conn.execute("""
        SELECT cartoes.*, clientes.nome as nome_cliente
        FROM cartoes LEFT JOIN clientes ON cartoes.id_cliente = clientes.id
    """).fetchall()
    conn.close()
    return jsonify([dict(c) for c in cartoes])

@app.route('/cartoes', methods=['POST'])
def cadastrar_cartao():
    dados = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO cartoes (id_cliente, numero_cartao, limite) VALUES (?, ?, ?)",
                 (dados['id_cliente'], dados['numero_cartao'], dados['limite']))
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Cartão cadastrado com sucesso!'})

# ==============================
# 📄 FATURAS
# ==============================
@app.route('/faturas', methods=['GET'])
def listar_faturas():
    conn = get_db()
    faturas = conn.execute("SELECT * FROM faturas").fetchall()
    conn.close()
    return jsonify([dict(f) for f in faturas])

@app.route('/faturas', methods=['POST'])
def cadastrar_fatura():
    dados = request.get_json()
    conn = get_db()
    conn.execute("INSERT INTO faturas (id_cartao, valor, vencimento, status) VALUES (?, ?, ?, ?)",
                 (dados['id_cartao'], dados['valor'], dados['vencimento'], dados['status']))
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Fatura cadastrada com sucesso!'})

if __name__ == '__main__':
    app.run(debug=True)