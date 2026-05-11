from flask import Flask, render_template, request, jsonify
import sqlite3

app = Flask(__name__)

CATEGORIAS = [
    "Escolar", "Escritório", "Informática",
    "Arte e desenho", "Impressão", "Organização",
    "Acessórios", "Cadernos e blocos"
]

# ==============================
# 🗄️ BANCO DE DADOS
# ==============================
def get_db():
    conn = sqlite3.connect('papelaria.db')
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    conn.execute("""
        CREATE TABLE IF NOT EXISTS produtos (
            id        INTEGER PRIMARY KEY AUTOINCREMENT,
            nome      TEXT    NOT NULL,
            categoria TEXT    NOT NULL,
            preco     REAL    NOT NULL,
            estoque   INTEGER NOT NULL
        )
    """)
    conn.commit()
    conn.close()

init_db()

# ==============================
# 🌐 PÁGINA PRINCIPAL
# ==============================
@app.route('/')
def index():
    return render_template('index.html')

# ==============================
# 📦 ROTAS DE PRODUTOS
# ==============================

# Listar todos
@app.route('/produtos', methods=['GET'])
def listar_produtos():
    conn = get_db()
    produtos = conn.execute("SELECT * FROM produtos ORDER BY id").fetchall()
    conn.close()
    return jsonify([dict(p) for p in produtos])

# Buscar por nome
@app.route('/produtos/buscar', methods=['GET'])
def buscar_produtos():
    nome = request.args.get('nome', '').strip()
    conn = get_db()
    produtos = conn.execute(
        "SELECT * FROM produtos WHERE nome LIKE ? ORDER BY nome",
        (f"%{nome}%",)
    ).fetchall()
    conn.close()
    return jsonify([dict(p) for p in produtos])

# Buscar por ID (para preencher formulário de atualizar)
@app.route('/produtos/<int:id>', methods=['GET'])
def obter_produto(id):
    conn = get_db()
    produto = conn.execute("SELECT * FROM produtos WHERE id=?", (id,)).fetchone()
    conn.close()
    if not produto:
        return jsonify({'erro': 'Produto não encontrado.'}), 404
    return jsonify(dict(produto))

# Cadastrar
@app.route('/produtos', methods=['POST'])
def cadastrar_produto():
    dados = request.get_json()
    nome      = dados.get('nome', '').strip()
    categoria = dados.get('categoria', '').strip()
    preco     = dados.get('preco')
    estoque   = dados.get('estoque')

    if not nome or not categoria or preco is None or estoque is None:
        return jsonify({'erro': 'Preencha todos os campos.'}), 400

    conn = get_db()
    conn.execute(
        "INSERT INTO produtos (nome, categoria, preco, estoque) VALUES (?, ?, ?, ?)",
        (nome, categoria, float(preco), int(estoque))
    )
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Produto cadastrado com sucesso!'})

# Atualizar
@app.route('/produtos/<int:id>', methods=['PUT'])
def atualizar_produto(id):
    dados = request.get_json()
    nome      = dados.get('nome', '').strip()
    categoria = dados.get('categoria', '').strip()
    preco     = dados.get('preco')
    estoque   = dados.get('estoque')

    if not nome or not categoria or preco is None or estoque is None:
        return jsonify({'erro': 'Preencha todos os campos.'}), 400

    conn = get_db()
    produto = conn.execute("SELECT * FROM produtos WHERE id=?", (id,)).fetchone()
    if not produto:
        conn.close()
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    conn.execute(
        "UPDATE produtos SET nome=?, categoria=?, preco=?, estoque=? WHERE id=?",
        (nome, categoria, float(preco), int(estoque), id)
    )
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Produto atualizado com sucesso!'})

# Excluir
@app.route('/produtos/<int:id>', methods=['DELETE'])
def excluir_produto(id):
    conn = get_db()
    produto = conn.execute("SELECT * FROM produtos WHERE id=?", (id,)).fetchone()
    if not produto:
        conn.close()
        return jsonify({'erro': 'Produto não encontrado.'}), 404

    conn.execute("DELETE FROM produtos WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return jsonify({'mensagem': 'Produto excluído com sucesso!'})



# ==============================
# 🚀 INICIAR SERVIDOR
# ==============================
if __name__ == '__main__':
    app.run(debug=True)