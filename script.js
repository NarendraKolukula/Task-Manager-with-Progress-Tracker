class TaskManager {
    constructor() {
        this.tasks = [];
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.editingTaskId = null;
        this.draggedElement = null;
        
        this.init();
    }

    init() {
        this.loadTasks();
        this.bindEvents();
        this.applyTheme();
        this.render();
    }

    loadTasks() {
        const savedTasks = localStorage.getItem('taskManager_tasks');
        if (savedTasks) {
            this.tasks = JSON.parse(savedTasks);
        }
    }

    saveTasks() {
        localStorage.setItem('taskManager_tasks', JSON.stringify(this.tasks));
    }

    bindEvents() {
        document.getElementById('taskForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleFormSubmit();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.cancelEdit();
        });

        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.searchQuery = e.target.value.toLowerCase();
            this.render();
        });

        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        document.getElementById('themeToggle').addEventListener('click', () => {
            this.toggleTheme();
        });

        document.getElementById('modalClose').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('modalCancel').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('editForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.saveEditedTask();
        });

        document.getElementById('editModal').addEventListener('click', (e) => {
            if (e.target.id === 'editModal') {
                this.closeModal();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
                this.cancelEdit();
            }
        });
    }

    handleFormSubmit() {
        const name = document.getElementById('taskName').value.trim();
        const description = document.getElementById('taskDescription').value.trim();
        const dueDate = document.getElementById('taskDueDate').value;

        if (!name) return;

        if (this.editingTaskId) {
            this.updateTask(this.editingTaskId, { name, description, dueDate });
            this.cancelEdit();
        } else {
            this.addTask({ name, description, dueDate });
        }

        this.clearForm();
    }

    addTask({ name, description, dueDate }) {
        const task = {
            id: Date.now().toString(),
            name,
            description,
            dueDate,
            completed: false,
            createdAt: new Date().toISOString(),
            completedAt: null
        };

        this.tasks.unshift(task);
        this.saveTasks();
        this.render();
    }

    updateTask(id, updates) {
        const taskIndex = this.tasks.findIndex(task => task.id === id);
        if (taskIndex !== -1) {
            this.tasks[taskIndex] = { ...this.tasks[taskIndex], ...updates };
            this.saveTasks();
            this.render();
        }
    }

    deleteTask(id) {
        if (confirm('Are you sure you want to delete this task?')) {
            this.tasks = this.tasks.filter(task => task.id !== id);
            this.saveTasks();
            this.render();
        }
    }

    toggleTask(id) {
        const task = this.tasks.find(task => task.id === id);
        if (task) {
            task.completed = !task.completed;
            task.completedAt = task.completed ? new Date().toISOString() : null;
            this.saveTasks();
            this.render();
        }
    }

    startEdit(id) {
        const task = this.tasks.find(task => task.id === id);
        if (!task) return;

        this.editingTaskId = id;
        
        document.getElementById('taskName').value = task.name;
        document.getElementById('taskDescription').value = task.description || '';
        document.getElementById('taskDueDate').value = task.dueDate || '';
        
        document.getElementById('submitBtn').innerHTML = '<span class="btn-icon">💾</span> Update Task';
        document.getElementById('cancelBtn').style.display = 'block';
        
        document.querySelector('.task-form-section').scrollIntoView({ behavior: 'smooth' });
        document.getElementById('taskName').focus();
    }

    cancelEdit() {
        this.editingTaskId = null;
        this.clearForm();
        document.getElementById('submitBtn').innerHTML = '<span class="btn-icon">➕</span> Add Task';
        document.getElementById('cancelBtn').style.display = 'none';
    }

    openEditModal(id) {
        const task = this.tasks.find(task => task.id === id);
        if (!task) return;

        this.editingTaskId = id;
        
        document.getElementById('editTaskName').value = task.name;
        document.getElementById('editTaskDescription').value = task.description || '';
        document.getElementById('editTaskDueDate').value = task.dueDate || '';
        
        document.getElementById('editModal').classList.add('active');
        document.getElementById('editTaskName').focus();
    }

    closeModal() {
        document.getElementById('editModal').classList.remove('active');
        this.editingTaskId = null;
    }

    saveEditedTask() {
        const name = document.getElementById('editTaskName').value.trim();
        const description = document.getElementById('editTaskDescription').value.trim();
        const dueDate = document.getElementById('editTaskDueDate').value;

        if (!name || !this.editingTaskId) return;

        this.updateTask(this.editingTaskId, { name, description, dueDate });
        this.closeModal();
    }

    clearForm() {
        document.getElementById('taskForm').reset();
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        
        this.render();
    }

    getFilteredTasks() {
        let filteredTasks = [...this.tasks];

        if (this.currentFilter === 'completed') {
            filteredTasks = filteredTasks.filter(task => task.completed);
        } else if (this.currentFilter === 'pending') {
            filteredTasks = filteredTasks.filter(task => !task.completed);
        }

        if (this.searchQuery) {
            filteredTasks = filteredTasks.filter(task =>
                task.name.toLowerCase().includes(this.searchQuery) ||
                (task.description && task.description.toLowerCase().includes(this.searchQuery))
            );
        }

        return filteredTasks;
    }

    getStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(task => task.completed).length;
        const pending = total - completed;
        const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

        return { total, completed, pending, progress };
    }

    isOverdue(task) {
        if (!task.dueDate || task.completed) return false;
        return new Date(task.dueDate) < new Date();
    }

    isDueSoon(task) {
        if (!task.dueDate || task.completed) return false;
        const dueDate = new Date(task.dueDate);
        const now = new Date();
        const timeDiff = dueDate.getTime() - now.getTime();
        const hoursDiff = timeDiff / (1000 * 3600);
        return hoursDiff > 0 && hoursDiff <= 24;
    }

    formatDate(dateString) {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
        });
    }

    renderProgress() {
        const stats = this.getStats();
        
        document.getElementById('progressFill').style.width = `${stats.progress}%`;
        document.getElementById('progressText').textContent = `${stats.progress}% Complete`;
        
        document.getElementById('totalTasks').textContent = stats.total;
        document.getElementById('completedTasks').textContent = stats.completed;
        document.getElementById('pendingTasks').textContent = stats.pending;
    }

    renderTasks() {
        const container = document.getElementById('tasksContainer');
        const filteredTasks = this.getFilteredTasks();
        
        if (filteredTasks.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">📝</div>
                    <h3>${this.searchQuery ? 'No matching tasks' : 'No tasks yet'}</h3>
                    <p>${this.searchQuery ? 'Try a different search term' : 'Add your first task to get started!'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredTasks.map(task => {
            const isOverdue = this.isOverdue(task);
            const isDueSoon = this.isDueSoon(task);
            
            return `
                <div class="task-item ${task.completed ? 'completed' : ''}" 
                     draggable="true" 
                     data-task-id="${task.id}">
                    <div class="task-header">
                        <div class="task-content">
                            <div class="task-title">${this.escapeHtml(task.name)}</div>
                            ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ''}
                            <div class="task-meta">
                                ${task.dueDate ? `
                                    <div class="task-due-date ${isOverdue ? 'overdue' : isDueSoon ? 'due-soon' : ''}">
                                        📅 ${this.formatDate(task.dueDate)}
                                        ${isOverdue ? ' (Overdue)' : isDueSoon ? ' (Due Soon)' : ''}
                                    </div>
                                ` : ''}
                                <div class="task-created">
                                    Created ${this.formatDate(task.createdAt)}
                                </div>
                            </div>
                        </div>
                        <div class="task-actions">
                            <input type="checkbox" 
                                   class="task-checkbox" 
                                   ${task.completed ? 'checked' : ''} 
                                   onchange="taskManager.toggleTask('${task.id}')"
                                   title="${task.completed ? 'Mark as pending' : 'Mark as completed'}">
                            <button class="btn btn-small btn-secondary" 
                                    onclick="taskManager.openEditModal('${task.id}')"
                                    title="Edit task">
                                ✏️
                            </button>
                            <button class="btn btn-small btn-danger" 
                                    onclick="taskManager.deleteTask('${task.id}')"
                                    title="Delete task">
                                🗑️
                            </button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');

        this.addDragAndDrop();
    }

    addDragAndDrop() {
        const taskItems = document.querySelectorAll('.task-item');
        
        taskItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                this.draggedElement = item;
                item.classList.add('dragging');
                e.dataTransfer.effectAllowed = 'move';
            });

            item.addEventListener('dragend', () => {
                item.classList.remove('dragging');
                this.draggedElement = null;
            });

            item.addEventListener('dragover', (e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
            });

            item.addEventListener('drop', (e) => {
                e.preventDefault();
                if (this.draggedElement && this.draggedElement !== item) {
                    this.reorderTasks(this.draggedElement.dataset.taskId, item.dataset.taskId);
                }
            });
        });
    }

    reorderTasks(draggedId, targetId) {
        const draggedIndex = this.tasks.findIndex(task => task.id === draggedId);
        const targetIndex = this.tasks.findIndex(task => task.id === targetId);
        
        if (draggedIndex !== -1 && targetIndex !== -1) {
            const [draggedTask] = this.tasks.splice(draggedIndex, 1);
            this.tasks.splice(targetIndex, 0, draggedTask);
            this.saveTasks();
            this.render();
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('taskManager_theme', newTheme);
        
        const themeIcon = document.querySelector('.theme-icon');
        themeIcon.textContent = newTheme === 'dark' ? '☀️' : '🌙';
    }

    applyTheme() {
        const savedTheme = localStorage.getItem('taskManager_theme') || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        
        const themeIcon = document.querySelector('.theme-icon');
        themeIcon.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
    }

    render() {
        this.renderProgress();
        this.renderTasks();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.taskManager = new TaskManager();
    console.log('Task Manager with Progress Tracker initialized successfully! 🚀');
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = TaskManager;
}