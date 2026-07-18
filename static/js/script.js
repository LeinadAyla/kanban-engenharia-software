const API_URL = 'http://127.0.0.1:5000'; // URL do seu backend Flask

// Referências aos elementos do DOM
const newTaskBtn = document.getElementById('newTaskBtn');
const taskModal = document.getElementById('taskModal');
const closeButton = document.querySelector('.close-button');
const taskForm = document.getElementById('taskForm');
const modalTitle = document.getElementById('modalTitle');

const taskIdInput = document.getElementById('taskId');
const taskTitleInput = document.getElementById('taskTitle');
const taskDescriptionInput = document.getElementById('taskDescription');
const taskPriorityInput = document.getElementById('taskPriority');
const taskDeadlineInput = document.getElementById('taskDeadline');
const taskStatusInput = document.getElementById('taskStatus');
const taskStatusLabel = document.getElementById('taskStatusLabel');

const todoList = document.getElementById('todo-list');
const inProgressList = document.getElementById('in-progress-list');
const doneList = document.getElementById('done-list');

const totalTasksElement = document.getElementById('totalTasks');
const todoTasksElement = document.getElementById('todoTasks');
const inProgressTasksElement = document.getElementById('inProgressTasks');
const doneTasksElement = document.getElementById('doneTasks');

let draggedTask = null;

// Funções para abrir/fechar o modal
function openModal(task = null) {
    taskModal.style.display = 'flex';
    if (task) {
        // Modo de edição
        modalTitle.textContent = 'Editar Tarefa';
        taskIdInput.value = task.id;
        taskTitleInput.value = task.title;
        taskDescriptionInput.value = task.description;
        taskPriorityInput.value = task.priority;
        taskDeadlineInput.value = task.deadline || '';
        taskStatusInput.value = task.status;
        taskStatusInput.style.display = 'block';
        taskStatusLabel.style.display = 'block';
    } else {
        // Modo de nova tarefa
        modalTitle.textContent = 'Nova Tarefa';
        taskForm.reset(); // Limpa o formulário
        taskIdInput.value = '';
        taskStatusInput.style.display = 'none';
        taskStatusLabel.style.display = 'none';
        taskPriorityInput.value = 'Baixa'; // Default
    }
}

function closeModal() {
    taskModal.style.display = 'none';
}

// Event Listeners para o modal
newTaskBtn.addEventListener('click', () => openModal());
closeButton.addEventListener('click', closeModal);
window.addEventListener('click', (event) => {
    if (event.target === taskModal) {
        closeModal();
    }
});

taskForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const taskData = {
        title: taskTitleInput.value,
        description: taskDescriptionInput.value,
        priority: taskPriorityInput.value,
        deadline: taskDeadlineInput.value,
    };

    const taskId = taskIdInput.value;
    if (taskId) {
        // Atualizar tarefa existente
        taskData.status = taskStatusInput.value; // Inclui status na atualização
        await updateTask(taskId, taskData);
    } else {
        // Criar nova tarefa
        await createTask(taskData);
    }
    closeModal();
    await fetchTasksAndDashboard(); // Recarregar tarefas e dashboard
});

// Funções de interação com a API (CRUD)
async function fetchTasks() {
    try {
        const response = await fetch(`${API_URL}/tasks`);
        const tasks = await response.json();
        renderTasks(tasks);
    } catch (error) {
        console.error('Erro ao buscar tarefas:', error);
    }
}

async function createTask(taskData) {
    try {
        const response = await fetch(`${API_URL}/tasks`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Erro ao criar tarefa');
        }
        return await response.json();
    } catch (error) {
        console.error('Erro ao criar tarefa:', error);
        alert(error.message);
    }
}

async function updateTask(taskId, taskData) {
    try {
        const response = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(taskData),
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Erro ao atualizar tarefa');
        }
        return await response.json();
    } catch (error) {
        console.error('Erro ao atualizar tarefa:', error);
        alert(error.message);
    }
}

async function deleteTask(taskId) {
    try {
        const response = await fetch(`${API_URL}/tasks/${taskId}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Erro ao excluir tarefa');
        }
        return await response.json();
    } catch (error) {
        console.error('Erro ao excluir tarefa:', error);
        alert(error.message);
    }
}

async function fetchDashboardMetrics() {
    try {
        const response = await fetch(`${API_URL}/dashboard`);
        const metrics = await response.json();
        updateDashboard(metrics);
    } catch (error) {
        console.error('Erro ao buscar métricas do dashboard:', error);
    }
}

// Renderização de tarefas
function renderTasks(tasks) {
    todoList.innerHTML = '';
    inProgressList.innerHTML = '';
    doneList.innerHTML = '';

    tasks.forEach(task => {
        const taskCard = createTaskCard(task);
        if (task.status === 'A Fazer') {
            todoList.appendChild(taskCard);
        } else if (task.status === 'Em Progresso') {
            inProgressList.appendChild(taskCard);
        } else if (task.status === 'Concluído') {
            doneList.appendChild(taskCard);
        }
    });
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = `task-card priority ${task.priority}`;
    card.setAttribute('draggable', 'true');
    card.dataset.taskId = task.id;

    const deadlineText = task.deadline ? `Prazo: ${new Date(task.deadline).toLocaleDateString('pt-BR')}` : 'Sem prazo';

    card.innerHTML = `
        <h3>${task.title}</h3>
        <p>${task.description || 'Sem descrição.'}</p>
        <div class="details">
            <p><strong>Prioridade:</strong> ${task.priority}</p>
            <p><strong>${deadlineText}</strong></p>
        </div>
        <div class="actions">
            <button class="edit-btn" data-id="${task.id}">✏️</button>
            <button class="delete-btn" data-id="${task.id}">🗑️</button>
        </div>
    `;

    // Event listener para edição
    card.querySelector('.edit-btn').addEventListener('click', () => openModal(task));

    // Event listener para exclusão
    card.querySelector('.delete-btn').addEventListener('click', async () => {
        if (confirm(`Tem certeza que deseja excluir a tarefa "${task.title}"?`)) {
            await deleteTask(task.id);
            await fetchTasksAndDashboard();
        }
    });

    // Eventos de Drag and Drop
    card.addEventListener('dragstart', (e) => {
        draggedTask = card;
        e.dataTransfer.setData('text/plain', task.id);
        card.classList.add('dragging');
    });

    card.addEventListener('dragend', () => {
        draggedTask.classList.remove('dragging');
        draggedTask = null;
    });

    return card;
}

// Funções de Drag and Drop para colunas
document.querySelectorAll('.kanban-column').forEach(column => {
    column.addEventListener('dragover', (e) => {
        e.preventDefault(); // Permite o drop
        const afterElement = getDragAfterElement(column, e.clientY);
        const draggable = document.querySelector('.dragging');
        if (draggable && afterElement == null) {
            column.querySelector('.task-list').appendChild(draggable);
        } else if (draggable && afterElement) {
            column.querySelector('.task-list').insertBefore(draggable, afterElement);
        }
    });

    column.addEventListener('drop', async (e) => {
        e.preventDefault();
        const taskId = e.dataTransfer.getData('text/plain');
        const newStatus = column.dataset.status;

        if (taskId && newStatus) {
            await updateTask(taskId, { status: newStatus });
            await fetchTasksAndDashboard();
        }
    });
});

function getDragAfterElement(column, y) {
    const draggableElements = [...column.querySelectorAll('.task-card:not(.dragging)')];

    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: -Infinity }).element;
}

// Atualização do Dashboard
function updateDashboard(metrics) {
    totalTasksElement.textContent = metrics.totalTasks;
    todoTasksElement.textContent = metrics.tasksByStatus['A Fazer'] || 0;
    inProgressTasksElement.textContent = metrics.tasksByStatus['Em Progresso'] || 0;
    doneTasksElement.textContent = metrics.tasksByStatus['Concluído'] || 0;
}

// Função para buscar tudo (tarefas e dashboard)
async function fetchTasksAndDashboard() {
    await Promise.all([fetchTasks(), fetchDashboardMetrics()]);
}

// Inicialização
document.addEventListener('DOMContentLoaded', fetchTasksAndDashboard);
