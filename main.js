// Student Task Tracker Application
class TaskTracker {
    constructor() {
        this.tasks = this.loadTasks();
        
        this.initializeElements();
        this.attachEventListeners();
        this.renderTasks();
        this.updateStats();
        this.initializeTheme();
    }

    // --- Small helpers ---
    getEl(id) { return document.getElementById(id); }

    persistAndRender(successMessage) {
        this.saveTasks();
        this.renderTasks();
        this.updateStats();
        if (successMessage) this.showNotification(successMessage, 'success');
    }

    formatDate(iso) {
        return new Date(iso).toLocaleDateString();
    }

    formatTime(iso) {
        return new Date(iso).toLocaleTimeString();
    }

    buildPriorityBadge(priority) {
        const label = priority.charAt(0).toUpperCase() + priority.slice(1);
        return `<span class="badge badge--${priority}">${label}</span>`;
    }

    createNotificationElement(message, type) {
        const el = document.createElement('div');
        el.className = `notification notification--${type}`;
        el.innerHTML = `
            <span>${this.getNotificationIcon(type)}</span>
            <span>${message}</span>
        `;
        el.style.cssText = `
            position: fixed; bottom: 20px; left: 20px; z-index: 1000;
            background: var(--bg-surface); color: var(--text-primary);
            padding: 12px 16px; border: 1px solid var(--border-color);
            border-radius: 8px; box-shadow: var(--shadow-md); display: flex; gap: 8px;
            animation: slideIn .3s ease-out; max-width: 320px; align-items: center;`;
        return el;
    }

    // Initialize DOM elements
    initializeElements() {
        this.taskForm = this.getEl('taskForm');
        this.taskInput = this.getEl('taskInput');
        this.taskList = this.getEl('taskList');
        this.emptyState = this.getEl('emptyState');
        this.themeToggle = this.getEl('themeToggle');
        this.themeIcon = this.getEl('themeIcon');
        this.dueDateInput = this.getEl('dueDate');
        this.prioritySelect = this.getEl('prioritySelect');
        
        // Stats elements
        this.totalTasksEl = this.getEl('totalTasks');
        this.completedTasksEl = this.getEl('completedTasks');
        this.pendingTasksEl = this.getEl('pendingTasks');
        
        if (!this.taskForm || !this.taskInput || !this.taskList || !this.emptyState) {
            console.error('Required DOM elements not found');
            return;
        }
    }

    // Attach event listeners
    attachEventListeners() {
        // Task form submission
        if (this.taskForm) {
            this.taskForm.addEventListener('submit', (e) => this.handleAddTask(e));
        }
        // Theme toggle
        if (this.themeToggle) {
            this.themeToggle.addEventListener('click', () => this.toggleTheme());
        }
        // Removed explicit dark/light buttons to keep single toggle UX
        document.addEventListener('keydown', (e) => this.handleKeyboardShortcuts(e));
        
        // Event delegation for all task interactions
        if (this.taskList) {
            this.taskList.addEventListener('click', (e) => {
                const item = e.target.closest('.task-item');
                if (!item) return;
                const id = item.dataset.id;

                // Toggle if clicking text or checkbox region
                const toggleHost = e.target.closest('[data-action="toggle"]');
                if (toggleHost) {
                    this.toggleTask(id);
                    return;
                }

                // Delete button
                if (e.target.closest('[data-action="delete"]')) {
                    this.deleteTask(id);
                    return;
                }
            });

            // Keyboard support on delegated elements
            this.taskList.addEventListener('keydown', (e) => {
                if (e.key !== 'Enter' && e.key !== ' ') return;
                const toggleHost = e.target.closest('[data-action="toggle"]');
                if (!toggleHost) return;
                e.preventDefault();
                const item = e.target.closest('.task-item');
                if (item) this.toggleTask(item.dataset.id);
            });
        }
    }

    // Handle task form submission
    handleAddTask(e) {
        e.preventDefault();
        const text = this.taskInput.value.trim();
        if (!text) return;

        const task = {
            id: Date.now().toString(),
            text,
            completed: false,
            createdAt: new Date().toISOString(),
            dueDate: this.dueDateInput && this.dueDateInput.value ? this.dueDateInput.value : null,
            priority: this.prioritySelect && this.prioritySelect.value ? this.prioritySelect.value : 'medium'
        };

        this.tasks.unshift(task);
        this.taskInput.value = '';
        if (this.dueDateInput) this.dueDateInput.value = '';
        if (this.prioritySelect) this.prioritySelect.value = 'medium';
        this.taskInput.focus();
        
        this.persistAndRender('Task added successfully!');
    }

    // Toggle task completion
    toggleTask(id) {
        const task = this.tasks.find(t => t.id === id);
        if (!task) return;
        task.completed = !task.completed;
        this.persistAndRender(task.completed ? 'Task completed!' : 'Task marked as pending');
    }

    // Delete task
    deleteTask(id) {
        if (!confirm('Are you sure you want to delete this task?')) return;
        const before = this.tasks.length;
        this.tasks = this.tasks.filter(t => t.id !== id);
        if (this.tasks.length === before) {
            this.showNotification('Task not found!', 'error');
            return;
        }
        this.persistAndRender('Task deleted successfully!');
    }

    // Render tasks
    renderTasks() {
        if (this.tasks.length === 0) {
            this.showEmptyState();
            return;
        }
        this.hideEmptyState();
        this.taskList.innerHTML = this.tasks.map(task => this.createTaskElement(task)).join('');
    }

    // Build task HTML
    createTaskElement(task) {
        const createdDate = this.formatDate(task.createdAt);
        const createdTime = this.formatTime(task.createdAt);
        const dueLabel = task.dueDate ? this.formatDate(task.dueDate) : 'No due date';
        const priority = (task.priority || 'medium');
        
        return `
            <div class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                     role="checkbox" 
                     aria-checked="${task.completed}"
                     tabindex="0"
                     data-action="toggle">
                    ${task.completed ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <div class="task-text" data-action="toggle">${this.escapeHtml(task.text)}</div>
                <div class="task-actions">
                    <button class="btn btn--danger" data-action="delete" aria-label="Delete task" title="Delete task">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
                <div class="task-meta" style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.5rem; display: flex; gap: .5rem; align-items: center; flex-wrap: wrap;">
                    <span>Created: ${createdDate} at ${createdTime}</span>
                    <span>•</span>
                    <span>Due: ${dueLabel}</span>
                    ${this.buildPriorityBadge(priority)}
                </div>
            </div>
        `;
    }

    // Empty state helpers
    showEmptyState() {
        this.emptyState.style.display = 'block';
        this.emptyState.innerHTML = `
            <i class="fas fa-clipboard-list empty-icon" aria-hidden="true"></i>
            <h3>No tasks yet</h3>
            <p>Add your first task above to get started!</p>
        `;
    }
    hideEmptyState() { this.emptyState.style.display = 'none'; }

    // Stats
    updateStats() {
        const total = this.tasks.length;
        const completed = this.tasks.filter(t => t.completed).length;
        const pending = total - completed;
        if (this.totalTasksEl) this.totalTasksEl.textContent = total;
        if (this.completedTasksEl) this.completedTasksEl.textContent = completed;
        if (this.pendingTasksEl) this.pendingTasksEl.textContent = pending;
        this.animateStats();
    }
    animateStats() {
        document.querySelectorAll('.stat-number').forEach(el => {
            el.style.transform = 'scale(1.1)';
            setTimeout(() => { el.style.transform = 'scale(1)'; }, 200);
        });
    }

    // Theme
    initializeTheme() {
        const savedTheme = localStorage.getItem('theme') || 'light';
        this.setTheme(savedTheme, false);
    }
    toggleTheme() {
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        this.setTheme(next, true);
    }
    setTheme(theme, showNotification = true) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        if (this.themeIcon) this.themeIcon.textContent = theme === 'dark' ? '☀️' : '🌙';
        if (this.themeToggle) {
            this.themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
            this.themeToggle.setAttribute('title', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
        }
        if (showNotification) this.showNotification(`Switched to ${theme} mode`, 'info');
    }

    // Shortcuts
    handleKeyboardShortcuts(e) {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            if (this.taskInput && document.activeElement === this.taskInput) {
                if (this.taskForm) this.taskForm.dispatchEvent(new Event('submit'));
            }
        }
    }

    // Notifications
    showNotification(message, type = 'info') {
        document.querySelectorAll('.notification').forEach(n => n.remove());
        const notification = this.createNotificationElement(message, type);
        document.body.appendChild(notification);
        setTimeout(() => { notification.style.animation = 'fadeOut .3s ease-out'; setTimeout(() => notification.remove(), 300); }, 3000);
    }
    getNotificationIcon(type) {
        const map = { success: '✅', error: '⚠️', warning: '⚠️', info: 'ℹ️' };
        return map[type] || 'ℹ️';
    }

    // Utils
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Storage
    saveTasks() {
        try { localStorage.setItem('studentTasks', JSON.stringify(this.tasks)); }
        catch (e) { console.error('Error saving tasks:', e); this.showNotification('Error saving tasks!', 'error'); }
    }
    loadTasks() {
        try { const saved = localStorage.getItem('studentTasks'); return saved ? JSON.parse(saved) : []; }
        catch (e) { console.error('Error loading tasks:', e); this.showNotification('Error loading tasks!', 'error'); return []; }
    }
}

// Add fadeOut animation to CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeOut { from { opacity: 1; transform: translateX(0); } to { opacity: 0; transform: translateX(100%); } }
`;
document.head.appendChild(style);

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    try { window.taskTracker = new TaskTracker(); }
    catch (error) {
        console.error('Error initializing TaskTracker:', error);
        const errorDiv = document.createElement('div');
        errorDiv.innerHTML = '<p>Error loading the application. Please refresh the page.</p>';
        errorDiv.style.cssText = 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); background: #f8d7da; color: #721c24; padding: 20px; border-radius: 5px; z-index: 9999;';
        document.body.appendChild(errorDiv);
    }
});