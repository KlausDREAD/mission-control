/**
 * Mission Control - Main Application
 * A comprehensive dashboard for managing tasks, content, memory, calendar, and team
 */

// Initialize Lucide icons
document.addEventListener('DOMContentLoaded', () => {
    lucide.createIcons();
    initializeApp();
});

// App State
const state = {
    currentView: 'tasks',
    tasks: JSON.parse(localStorage.getItem('mc_tasks')) || [],
    pipeline: JSON.parse(localStorage.getItem('mc_pipeline')) || [],
    memories: JSON.parse(localStorage.getItem('mc_memories')) || [],
    currentDate: new Date(),
    scheduledTasks: JSON.parse(localStorage.getItem('mc_scheduled')) || []
};

// Initialize Application
function initializeApp() {
    setupNavigation();
    setupTaskBoard();
    setupPipeline();
    setupMemory();
    setupCalendar();
    setupOffice();
    setupModal();
    loadSampleData();
    updateStats();
}

// Navigation
function setupNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    const views = document.querySelectorAll('.view');
    const pageTitle = document.querySelector('.page-title');
    
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const viewName = item.dataset.view;
            
            // Update nav
            navItems.forEach(nav => nav.classList.remove('active'));
            item.classList.add('active');
            
            // Update view
            views.forEach(view => view.classList.remove('active'));
            document.getElementById(`${viewName}-view`).classList.add('active');
            
            // Update title
            const titles = {
                tasks: 'Tasks Board',
                pipeline: 'Content Pipeline',
                memory: 'Memory',
                calendar: 'Calendar',
                office: 'The Office',
                team: 'Team Structure'
            };
            pageTitle.textContent = titles[viewName];
            
            state.currentView = viewName;
        });
    });
}

// Task Board Functions
function setupTaskBoard() {
    renderTasks();
    setupDragAndDrop();
    
    document.getElementById('newTaskBtn').addEventListener('click', () => {
        document.getElementById('newTaskModal').classList.add('active');
    });
}

function renderTasks() {
    const columns = {
        backlog: document.getElementById('backlogColumn'),
        'in-progress': document.getElementById('inProgressColumn'),
        review: document.getElementById('reviewColumn'),
        done: document.getElementById('doneColumn')
    };
    
    // Clear columns
    Object.values(columns).forEach(col => col.innerHTML = '');
    
    // Counts
    const counts = { backlog: 0, 'in-progress': 0, review: 0, done: 0 };
    
    state.tasks.forEach(task => {
        counts[task.status]++;
        const card = createTaskCard(task);
        columns[task.status].appendChild(card);
    });
    
    // Update counts
    document.querySelectorAll('.column-count').forEach((el, i) => {
        const statuses = ['backlog', 'in-progress', 'review', 'done'];
        el.textContent = counts[statuses[i]];
    });
}

function createTaskCard(task) {
    const card = document.createElement('div');
    card.className = 'task-card';
    card.draggable = true;
    card.dataset.taskId = task.id;
    
    const priorityColors = {
        high: 'priority-high',
        medium: 'priority-medium',
        low: 'priority-low'
    };
    
    const assigneeColors = {
        klaus: 'var(--accent-blue)',
        developer: 'var(--accent-purple)',
        writer: 'var(--accent-orange)',
        designer: 'var(--accent-green)',
        analyst: 'var(--accent-red)'
    };
    
    card.innerHTML = `
        <div class="task-title">${task.title}</div>
        <div class="task-meta">
            <div class="task-assignee">
                <div class="task-avatar" style="background: ${assigneeColors[task.assignee]}">${task.assignee.charAt(0).toUpperCase()}</div>
                <span>${task.assignee}</span>
            </div>
            <span class="task-priority ${priorityColors[task.priority]}">${task.priority}</span>
        </div>
    `;
    
    card.addEventListener('dragstart', handleDragStart);
    card.addEventListener('dragend', handleDragEnd);
    
    return card;
}

function setupDragAndDrop() {
    const columns = document.querySelectorAll('.kanban-column');
    
    columns.forEach(column => {
        column.addEventListener('dragover', handleDragOver);
        column.addEventListener('drop', handleDrop);
        column.addEventListener('dragenter', handleDragEnter);
        column.addEventListener('dragleave', handleDragLeave);
    });
}

let draggedTask = null;

function handleDragStart(e) {
    draggedTask = e.target;
    e.target.style.opacity = '0.5';
}

function handleDragEnd(e) {
    e.target.style.opacity = '1';
    draggedTask = null;
}

function handleDragOver(e) {
    e.preventDefault();
}

function handleDragEnter(e) {
    e.preventDefault();
    e.currentTarget.style.background = 'rgba(59, 130, 246, 0.1)';
}

function handleDragLeave(e) {
    e.currentTarget.style.background = '';
}

function handleDrop(e) {
    e.preventDefault();
    const column = e.currentTarget;
    column.style.background = '';
    
    if (draggedTask) {
        const newStatus = column.dataset.status;
        const taskId = parseInt(draggedTask.dataset.taskId);
        
        const task = state.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = newStatus;
            saveTasks();
            renderTasks();
            updateStats();
        }
    }
}

// Pipeline Functions
function setupPipeline() {
    renderPipeline();
}

function renderPipeline() {
    const stages = ['ideas', 'scripting', 'thumbnail', 'editing', 'publishing'];
    
    stages.forEach(stage => {
        const column = document.getElementById(`${stage}Column`);
        if (column) {
            column.innerHTML = '';
            const items = state.pipeline.filter(p => p.stage === stage);
            
            document.querySelector(`[data-stage="${stage}"] .pipeline-count`).textContent = items.length;
            
            items.forEach(item => {
                const card = createPipelineCard(item);
                column.appendChild(card);
            });
        }
    });
}

function createPipelineCard(item) {
    const card = document.createElement('div');
    card.className = 'content-card';
    
    card.innerHTML = `
        <div class="content-title">${item.title}</div>
        <div class="content-meta">
            <span>${item.type}</span>
            <span>•</span>
            <span>${item.dueDate || 'No date'}</span>
        </div>
    `;
    
    return card;
}

// Memory Functions
function setupMemory() {
    renderMemories();
    
    document.getElementById('memorySearch').addEventListener('input', (e) => {
        renderMemories(e.target.value);
    });
}

function renderMemories(searchTerm = '') {
    const container = document.getElementById('memoryList');
    container.innerHTML = '';
    
    let memories = state.memories;
    
    if (searchTerm) {
        memories = memories.filter(m => 
            m.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
            m.content.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    
    document.getElementById('totalMemories').textContent = memories.length;
    
    memories.forEach(memory => {
        const item = createMemoryItem(memory);
        container.appendChild(item);
    });
}

function createMemoryItem(memory) {
    const item = document.createElement('div');
    item.className = 'memory-item';
    
    item.innerHTML = `
        <div class="memory-item-header">
            <div class="memory-item-title">${memory.title}</div>
            <div class="memory-item-date">${memory.date}</div>
        </div>
        <div class="memory-item-content">${memory.content.substring(0, 150)}...</div>
        <div class="memory-item-tags">
            ${memory.tags.map(tag => `<span class="memory-tag">${tag}</span>`).join('')}
        </div>
    `;
    
    return item;
}

// Calendar Functions
function setupCalendar() {
    renderCalendar();
    
    document.getElementById('prevMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() - 1);
        renderCalendar();
    });
    
    document.getElementById('nextMonth').addEventListener('click', () => {
        state.currentDate.setMonth(state.currentDate.getMonth() + 1);
        renderCalendar();
    });
}

function renderCalendar() {
    const year = state.currentDate.getFullYear();
    const month = state.currentDate.getMonth();
    
    document.getElementById('currentMonth').textContent = 
        new Date(year, month).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const calendarDays = document.getElementById('calendarDays');
    calendarDays.innerHTML = '';
    
    // Empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        calendarDays.appendChild(empty);
    }
    
    // Days
    for (let day = 1; day <= daysInMonth; day++) {
        const dayEl = document.createElement('div');
        dayEl.className = 'calendar-day';
        
        const dayTasks = state.scheduledTasks.filter(t => {
            const taskDate = new Date(t.date);
            return taskDate.getDate() === day && 
                   taskDate.getMonth() === month && 
                   taskDate.getFullYear() === year;
        });
        
        let dotsHtml = '';
        dayTasks.slice(0, 3).forEach(task => {
            dotsHtml += `<div class="calendar-event-dot ${task.priority}"></div>`;
        });
        
        dayEl.innerHTML = `
            <div class="calendar-day-number">${day}</div>
            <div class="calendar-day-events">${dotsHtml}</div>
        `;
        
        calendarDays.appendChild(dayEl);
    }
    
    renderScheduledTasks();
}

function renderScheduledTasks() {
    const container = document.getElementById('scheduledTaskList');
    container.innerHTML = '';
    
    const upcomingTasks = state.scheduledTasks
        .filter(t => new Date(t.date) >= new Date())
        .sort((a, b) => new Date(a.date) - new Date(b.date))
        .slice(0, 5);
    
    upcomingTasks.forEach(task => {
        const item = document.createElement('div');
        item.className = 'activity-item';
        item.innerHTML = `
            <i data-lucide="calendar"></i>
            <span>${task.title} - ${new Date(task.date).toLocaleDateString()}</span>
        `;
        container.appendChild(item);
    });
    
    lucide.createIcons();
}

// Office Functions
function setupOffice() {
    updateOfficeStatus();
    setInterval(updateOfficeStatus, 30000); // Update every 30 seconds
}

function updateOfficeStatus() {
    const agents = ['klaus', 'developer', 'writer', 'designer', 'analyst'];
    const statuses = ['working', 'working', 'working', 'idle', 'break'];
    
    agents.forEach((agent, i) => {
        const avatar = document.getElementById(`${agent}Avatar`);
        if (avatar) {
            const statusEl = avatar.querySelector('.agent-status');
            const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
            
            statusEl.className = `agent-status ${randomStatus}`;
            statusEl.textContent = randomStatus.replace('-', ' ');
        }
    });
}

// Modal Functions
function setupModal() {
    const modal = document.getElementById('newTaskModal');
    const closeBtns = document.querySelectorAll('.close-modal');
    const saveBtn = document.getElementById('saveTaskBtn');
    
    closeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    });
    
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.classList.remove('active');
        }
    });
    
    saveBtn.addEventListener('click', saveNewTask);
}

function saveNewTask() {
    const title = document.getElementById('taskTitle').value;
    const description = document.getElementById('taskDescription').value;
    const assignee = document.getElementById('taskAssignee').value;
    const priority = document.getElementById('taskPriority').value;
    const dueDate = document.getElementById('taskDueDate').value;
    
    if (!title) {
        alert('Please enter a task title');
        return;
    }
    
    const newTask = {
        id: Date.now(),
        title,
        description,
        assignee,
        priority,
        dueDate,
        status: 'backlog',
        createdAt: new Date().toISOString()
    };
    
    state.tasks.push(newTask);
    saveTasks();
    renderTasks();
    updateStats();
    
    // Clear form and close modal
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDescription').value = '';
    document.getElementById('newTaskModal').classList.remove('active');
}

// Stats
function updateStats() {
    const total = state.tasks.length;
    const inProgress = state.tasks.filter(t => t.status === 'in-progress').length;
    const done = state.tasks.filter(t => t.status === 'done').length;
    const rate = total > 0 ? Math.round((done / total) * 100) : 0;
    
    document.getElementById('totalTasks').textContent = total;
    document.getElementById('inProgressTasks').textContent = inProgress;
    document.getElementById('completedTasks').textContent = done;
    document.getElementById('completionRate').textContent = `${rate}%`;
}

// Persistence
function saveTasks() {
    localStorage.setItem('mc_tasks', JSON.stringify(state.tasks));
}

function savePipeline() {
    localStorage.setItem('mc_pipeline', JSON.stringify(state.pipeline));
}

function saveMemories() {
    localStorage.setItem('mc_memories', JSON.stringify(state.memories));
}

function saveScheduled() {
    localStorage.setItem('mc_scheduled', JSON.stringify(state.scheduledTasks));
}

// Sample Data
function loadSampleData() {
    if (state.tasks.length === 0) {
        state.tasks = [
            { id: 1, title: 'Review cyber range platform security', assignee: 'klaus', priority: 'high', status: 'in-progress', dueDate: '2026-02-25' },
            { id: 2, title: 'Create landing page animations', assignee: 'designer', priority: 'medium', status: 'backlog', dueDate: '2026-02-28' },
            { id: 3, title: 'Write blog post on SOC analyst careers', assignee: 'writer', priority: 'medium', status: 'review', dueDate: '2026-02-26' },
            { id: 4, title: 'Implement license server API', assignee: 'developer', priority: 'high', status: 'in-progress', dueDate: '2026-03-01' },
            { id: 5, title: 'Market analysis for NGUNI FORCE', assignee: 'analyst', priority: 'low', status: 'done', dueDate: '2026-02-20' }
        ];
        saveTasks();
    }
    
    if (state.pipeline.length === 0) {
        state.pipeline = [
            { id: 1, title: 'How to Become SOC Analyst Guide', type: 'Blog', stage: 'scripting', dueDate: '2026-02-27' },
            { id: 2, title: 'Platform Demo Video', type: 'Video', stage: 'thumbnail', dueDate: '2026-03-05' },
            { id: 3, title: 'Email Marketing Campaign', type: 'Email', stage: 'ideas', dueDate: '2026-03-10' },
            { id: 4, title: 'LinkedIn Post Series', type: 'Social', stage: 'editing', dueDate: '2026-02-25' }
        ];
        savePipeline();
    }
    
    if (state.memories.length === 0) {
        state.memories = [
            { id: 1, title: 'Architecture Decision: Subagents Division', date: '2026-02-17', content: 'Decision on how to structure subagents for parallel work...', tags: ['architecture', 'subagents', 'parallel'] },
            { id: 2, title: 'Domain Name Selection', date: '2026-02-18', content: 'Chose nguniforce.com as primary brand domain...', tags: ['branding', 'domain'] },
            { id: 3, title: 'Revenue Model Finalization', date: '2026-02-19', content: 'Finalized SaaS pricing at $49-99/month...', tags: ['business', 'pricing'] }
        ];
        saveMemories();
    }
    
    if (state.scheduledTasks.length === 0) {
        state.scheduledTasks = [
            { id: 1, title: 'Security audit', date: '2026-02-25', priority: 'high' },
            { id: 2, title: 'Investor pitch', date: '2026-02-28', priority: 'high' },
            { id: 3, title: 'Content review', date: '2026-02-26', priority: 'medium' }
        ];
        saveScheduled();
    }
}

// Global Search
document.getElementById('globalSearch').addEventListener('input', (e) => {
    const term = e.target.value.toLowerCase();
    
    if (term.length > 2) {
        // Search across all data
        const taskResults = state.tasks.filter(t => t.title.toLowerCase().includes(term));
        const memoryResults = state.memories.filter(m => m.title.toLowerCase().includes(term));
        
        console.log('Search results:', { tasks: taskResults, memories: memoryResults });
    }
});
