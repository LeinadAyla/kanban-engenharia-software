from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import sqlite3
from datetime import datetime

DATABASE = 'kanban.db'

app = Flask(__name__)
CORS(app) # Habilita CORS para o frontend

def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    with app.app_context():
        db = get_db()
        db.execute('''
            CREATE TABLE IF NOT EXISTS tasks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT,
                priority TEXT NOT NULL,
                deadline TEXT,
                status TEXT NOT NULL DEFAULT 'A Fazer'
            );
        ''')
        db.commit()

# Rotas da API

@app.route('/')
def home():
    return render_template('index.html')

# Criar Tarefa
@app.route('/tasks', methods=['POST'])
def create_task():
    data = request.json
    title = data.get('title')
    description = data.get('description', '')
    priority = data.get('priority')
    deadline = data.get('deadline', '')
    status = data.get('status', 'A Fazer')

    if not title or not priority:
        return jsonify({'error': 'Título e prioridade são obrigatórios'}), 400

    db = get_db()
    cursor = db.execute(
        "INSERT INTO tasks (title, description, priority, deadline, status) VALUES (?, ?, ?, ?, ?)",
        (title, description, priority, deadline, status)
    )
    db.commit()
    new_task_id = cursor.lastrowid
    new_task = db.execute("SELECT * FROM tasks WHERE id = ?", (new_task_id,)).fetchone()
    return jsonify(dict(new_task)), 201

# Obter Todas as Tarefas
@app.route('/tasks', methods=['GET'])
def get_tasks():
    db = get_db()
    tasks = db.execute("SELECT * FROM tasks ORDER BY id DESC").fetchall()
    return jsonify([dict(task) for task in tasks])

# Obter Tarefa por ID
@app.route('/tasks/<int:task_id>', methods=['GET'])
def get_task(task_id):
    db = get_db()
    task = db.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    if task:
        return jsonify(dict(task))
    return jsonify({'error': 'Tarefa não encontrada'}), 404

# Atualizar Tarefa (incluindo status)
@app.route('/tasks/<int:task_id>', methods=['PUT'])
def update_task(task_id):
    data = request.json
    db = get_db()
    existing_task = db.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()

    if not existing_task:
        return jsonify({'error': 'Tarefa não encontrada'}), 404

    title = data.get('title', existing_task['title'])
    description = data.get('description', existing_task['description'])
    priority = data.get('priority', existing_task['priority'])
    deadline = data.get('deadline', existing_task['deadline'])
    status = data.get('status', existing_task['status'])

    db.execute(
        "UPDATE tasks SET title = ?, description = ?, priority = ?, deadline = ?, status = ? WHERE id = ?",
        (title, description, priority, deadline, status, task_id)
    )
    db.commit()
    updated_task = db.execute("SELECT * FROM tasks WHERE id = ?", (task_id,)).fetchone()
    return jsonify(dict(updated_task))

# Excluir Tarefa
@app.route('/tasks/<int:task_id>', methods=['DELETE'])
def delete_task(task_id):
    db = get_db()
    cursor = db.execute("DELETE FROM tasks WHERE id = ?", (task_id,))
    db.commit()
    if cursor.rowcount > 0:
        return jsonify({'message': 'Tarefa excluída com sucesso'}), 200
    return jsonify({'error': 'Tarefa não encontrada'}), 404

# Obter Métricas do Dashboard
@app.route('/dashboard', methods=['GET'])
def get_dashboard_metrics():
    db = get_db()
    total_tasks = db.execute("SELECT COUNT(*) FROM tasks").fetchone()[0]
    tasks_by_status = db.execute("SELECT status, COUNT(*) FROM tasks GROUP BY status").fetchall()
    completed_tasks = db.execute("SELECT COUNT(*) FROM tasks WHERE status = 'Concluído'").fetchone()[0]

    status_counts = {row['status']: row['COUNT(*)'] for row in tasks_by_status}

    return jsonify({
        'totalTasks': total_tasks,
        'tasksByStatus': status_counts,
        'completedTasks': completed_tasks
    })

if __name__ == '__main__':
    init_db()
    app.run(debug=True)