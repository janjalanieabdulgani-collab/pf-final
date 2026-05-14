// ============================================================================
// TASK MANAGER - STATE & CONFIG
// ============================================================================

const state = {
    tasks: [],
    categories: [
        { id: 1, name: 'Work' },
        { id: 2, name: 'Personal' },
        { id: 3, name: 'Shopping' },
        { id: 4, name: 'Home' }
    ],
    filteredTasks: [],
    currentFilter: {
        search: '',
        category: ''
    },
    darkMode: false,
    currentView: 'dashboard'
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function debounce(func, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func(...args), delay);
    };
}

function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function formatDate(date) {
    return new Date(date).toLocaleDateString();
}

// ============================================================================
// NOTIFICATIONS
// ============================================================================

function showNotification(message, type = 'success', duration = 3000) {
    const container = document.getElementById('notificationContainer');
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        padding: 12px 20px;
        margin-bottom: 8px;
        border-radius: 8px;
        font-size: 14px;
        font-weight: 500;
        animation: slideIn 0.3s ease;
        ${type === 'success' ? 'background: #DCFCE7; color: #166534;' : 
          type === 'error' ? 'background: #FEE2E2; color: #991B1B;' : 
          'background: #DBEAFE; color: #0369A1;'}
    `;
    
    container.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, duration);
}

// ============================================================================
// DARK MODE
// ============================================================================

function initDarkMode() {
    const savedDarkMode = localStorage.getItem('darkMode') === 'true';
    state.darkMode = savedDarkMode;
    applyDarkMode(savedDarkMode);
}

function applyDarkMode(isDark) {
    const toggle = document.getElementById('darkModeToggle');
    if (isDark) {
        document.documentElement.style.setProperty('--background-color', '#1F2937');
        document.documentElement.style.setProperty('--card-bg', '#374151');
        document.documentElement.style.setProperty('--dark-text', '#F9FAFB');
        document.documentElement.style.setProperty('--light-text', '#D1D5DB');
        document.documentElement.style.setProperty('--border-color', '#4B5563');
        toggle.textContent = '☀️';
    } else {
        document.documentElement.style.setProperty('--background-color', '#F9FAFB');
        document.documentElement.style.setProperty('--card-bg', '#FFFFFF');
        document.documentElement.style.setProperty('--dark-text', '#111827');
        document.documentElement.style.setProperty('--light-text', '#6B7280');
        document.documentElement.style.setProperty('--border-color', '#E5E7EB');
        toggle.textContent = '🌙';
    }
    localStorage.setItem('darkMode', isDark);
}

function toggleDarkMode() {
    state.darkMode = !state.darkMode;
    applyDarkMode(state.darkMode);
    showNotification(`${state.darkMode ? 'Dark' : 'Light'} mode enabled`, 'info');
}

// ============================================================================
// CATEGORY MANAGEMENT
// ============================================================================

function populateCategorySelect() {
    const select = document.getElementById('categorySelect');
    select.innerHTML = '<option value="">Select Category</option>';
    
    state.categories.forEach(category => {
        const option = document.createElement('option');
        option.value = category.name.toLowerCase();
        option.textContent = category.name;
        select.appendChild(option);
    });
}

// ============================================================================
// TASK OPERATIONS
// ============================================================================

function addTask(event) {
    event.preventDefault();
    
    const input = document.getElementById('taskInput');
    const select = document.getElementById('categorySelect');
    const priority = document.getElementById('prioritySelect');
    
    const taskText = input.value.trim();
    const category = select.value || 'personal';
    const priorityValue = priority.value;
    
    if (!taskText) {
        showNotification('Please enter a task', 'warning');
        return;
    }
    
    const newTask = {
        id: generateId(),
        text: taskText,
        completed: false,
        category: category,
        priority: priorityValue,
        createdAt: new Date().toISOString(),
        status: 'todo'
    };
    
    state.tasks.push(newTask);
    saveTasks().then(() => {
        input.value = '';
        select.value = '';
        priority.value = 'medium';
        applyFilters();
        updateActivityTable();
        showNotification('Task added successfully!', 'success');
    });
}

function deleteTask(taskId) {
    state.tasks = state.tasks.filter(task => task.id !== taskId);
    saveTasks().then(() => {
        applyFilters();
        updateActivityTable();
        if (state.currentView === 'tasks') {
            renderTasksList();
        }
        showNotification('Task deleted', 'success');
    });
}

function toggleTaskComplete(taskId) {
    const task = state.tasks.find(t => t.id === taskId);
    if (task) {
        task.completed = !task.completed;
        saveTasks().then(() => {
            applyFilters();
            updateActivityTable();
            if (state.currentView === 'tasks') {
                renderTasksList();
            }
            showNotification(task.completed ? 'Task completed!' : 'Task marked as pending', 'success');
        });
    }
}

// ============================================================================
// SEARCH & FILTERING
// ============================================================================

function searchTasks(searchTerm) {
    state.currentFilter.search = searchTerm.toLowerCase();
    applyFilters();
}

const debouncedSearch = debounce((event) => {
    searchTasks(event.target.value);
}, 300);

function applyFilters() {
    state.filteredTasks = state.tasks.filter(task => {
        const matchesSearch = task.text.toLowerCase().includes(state.currentFilter.search);
        const matchesCategory = !state.currentFilter.category || task.category === state.currentFilter.category;
        return matchesSearch && matchesCategory;
    });
    
    renderTasks();
}

// ============================================================================
// TASK STATS
// ============================================================================

function updateTaskStats() {
    const total = state.tasks.length;
    const completed = state.tasks.filter(t => t.completed).length;
    const pending = total - completed;
    
    document.getElementById('totalCount').textContent = total;
    document.getElementById('completedCount').textContent = completed;
    document.getElementById('pendingCount').textContent = pending;
}

function updateActivityTable() {
    const tbody = document.getElementById('activityTableBody');
    const recentTasks = state.tasks.slice().reverse().slice(0, 5);
    
    if (recentTasks.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 32px; color: var(--light-text);">
                    No tasks yet. Create your first task above.
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = recentTasks.map(task => {
        const categoryDisplay = state.categories.find(c => c.name.toLowerCase() === task.category)?.name || task.category;
        return `
            <tr>
                <td><strong>${task.text}</strong></td>
                <td>
                    <span class="activity-badge ${task.completed ? 'complete' : 'new'}">
                        ${task.completed ? '✓ Complete' : '● New'}
                    </span>
                </td>
                <td>
                    <span class="task-priority ${task.priority}">
                        ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </span>
                </td>
                <td>${categoryDisplay}</td>
            </tr>
        `;
    }).join('');
}

// ============================================================================
// VIEW MANAGEMENT
// ============================================================================

function switchView(viewName) {
    const dashboardView = document.getElementById('dashboardView');
    const tasksView = document.getElementById('tasksView');
    
    dashboardView.style.display = 'none';
    tasksView.style.display = 'none';
    
    if (viewName === 'dashboard') {
        dashboardView.style.display = 'block';
        updateActivityTable();
    } else if (viewName === 'tasks') {
        tasksView.style.display = 'flex';
        renderTasksList();
    }
    
    document.querySelectorAll('[data-view]').forEach(item => {
        item.classList.toggle('active', item.getAttribute('data-view') === viewName);
    });
    
    state.currentView = viewName;
}

// ============================================================================
// TASK RENDERING
// ============================================================================

function renderTasks() {
    updateTaskStats();
    updateActivityTable();
}

function renderTasksList() {
    const taskList = document.getElementById('taskList');
    
    if (state.filteredTasks.length === 0) {
        taskList.innerHTML = '<div style="color: var(--light-text); text-align: center; padding: 32px; grid-column: 1 / -1;">No tasks found. Create one to get started!</div>';
        return;
    }
    
    taskList.innerHTML = '';
    
    state.filteredTasks.forEach(task => {
        const taskElement = createTaskCard(task);
        taskList.appendChild(taskElement);
    });
}

function createTaskCard(task) {
    const div = document.createElement('div');
    div.className = `task-card ${task.completed ? 'completed' : ''}`;
    
    const categoryDisplay = state.categories.find(c => c.name.toLowerCase() === task.category)?.name || task.category;
    
    div.innerHTML = `
        <div style="display: flex; align-items: flex-start; gap: 12px;">
            <input type="checkbox" ${task.completed ? 'checked' : ''} style="margin-top: 4px; cursor: pointer; width: 20px; height: 20px;">
            <div style="flex: 1;">
                <div class="task-header">
                    <div class="task-title" style="${task.completed ? 'text-decoration: line-through; opacity: 0.6;' : ''}">${task.text}</div>
                </div>
                <div class="task-project">${categoryDisplay}</div>
                <div class="task-description">📅 ${formatDate(task.createdAt)}</div>
                <div class="task-footer">
                    <div class="task-assignee"></div>
                    <span class="task-priority ${task.priority}">
                        ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                    </span>
                </div>
            </div>
            <button class="task-menu-btn" style="cursor: pointer; color: var(--danger-color); border: none; background: none; font-size: 20px;">🗑️</button>
        </div>
    `;
    
    const checkbox = div.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', () => toggleTaskComplete(task.id));
    
    const deleteBtn = div.querySelector('.task-menu-btn');
    deleteBtn.addEventListener('click', () => {
        if (confirm('Delete this task?')) {
            deleteTask(task.id);
        }
    });
    
    return div;
}

// ============================================================================
// PERSISTENCE
// ============================================================================

function saveTasks() {
    return new Promise((resolve) => {
        try {
            localStorage.setItem('tasks', JSON.stringify(state.tasks));
            resolve();
        } catch (error) {
            console.error('Error saving tasks:', error);
            resolve();
        }
    });
}

function loadTasks() {
    try {
        const saved = localStorage.getItem('tasks');
        if (saved) {
            state.tasks = JSON.parse(saved);
            return;
        }
    } catch (error) {
        console.error('Error loading tasks:', error);
    }
    
    // Load demo tasks if no tasks exist
    state.tasks = [
        {
            id: 'demo-1',
            text: 'Complete project presentation',
            completed: false,
            category: 'work',
            priority: 'high',
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'todo'
        },
        {
            id: 'demo-2',
            text: 'Review team feedback',
            completed: true,
            category: 'work',
            priority: 'medium',
            createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'done'
        },
        {
            id: 'demo-3',
            text: 'Buy groceries',
            completed: false,
            category: 'shopping',
            priority: 'low',
            createdAt: new Date().toISOString(),
            status: 'todo'
        },
        {
            id: 'demo-4',
            text: 'Fix kitchen light',
            completed: false,
            category: 'home',
            priority: 'medium',
            createdAt: new Date().toISOString(),
            status: 'todo'
        },
        {
            id: 'demo-5',
            text: 'Call dentist for appointment',
            completed: false,
            category: 'personal',
            priority: 'high',
            createdAt: new Date().toISOString(),
            status: 'todo'
        }
    ];
    saveTasks();
}

// ============================================================================
// EVENT LISTENERS
// ============================================================================

function initEventListeners() {
    const taskForm = document.getElementById('taskForm');
    const searchInput = document.getElementById('searchInput');
    const darkModeToggle = document.getElementById('darkModeToggle');
    const navItems = document.querySelectorAll('[data-view]');
    
    if (taskForm) {
        taskForm.addEventListener('submit', addTask);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', debouncedSearch);
    }
    
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', toggleDarkMode);
    }
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const viewName = item.getAttribute('data-view');
            switchView(viewName);
        });
    });
}

// ============================================================================
// INITIALIZATION
// ============================================================================

function initializeApp() {
    try {
        // Initialize dark mode
        initDarkMode();
        
        // Load tasks from localStorage
        loadTasks();
        
        // Populate categories
        populateCategorySelect();
        
        // Initialize event listeners
        initEventListeners();
        
        // Initial render
        applyFilters();
        switchView('dashboard');
        
        showNotification('Task Manager loaded successfully!', 'info', 2000);
    } catch (error) {
        console.error('Initialization error:', error);
        showNotification('Error initializing app', 'error');
    }
}

// ============================================================================
// DOM READY - START APP
// ============================================================================

document.addEventListener('DOMContentLoaded', initializeApp);
