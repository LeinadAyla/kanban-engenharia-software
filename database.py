import sqlite3

DATABASE = 'kanban.db'

def init_db():
    conn = sqlite3.connect(DATABASE)
    cursor = conn.cursor()
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tasks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            description TEXT,
            priority TEXT NOT NULL,
            deadline TEXT,
            status TEXT NOT NULL DEFAULT 'A Fazer'
        );
    ''')
    conn.commit()
    conn.close()
    print("Banco de dados inicializado.")

if __name__ == '__main__':
    init_db()
