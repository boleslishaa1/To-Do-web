        // Firebase Configuration (replace with your actual config)
        const firebaseConfig = {

        apiKey: "AIzaSyDReLvy08r0Tg6SU5mY4EKdpBbvzO_uF3U",

        authDomain: "test-efb97.firebaseapp.com",

        databaseURL: "https://test-efb97-default-rtdb.firebaseio.com",

        projectId: "test-efb97",

        storageBucket: "test-efb97.firebasestorage.app",

        messagingSenderId: "26357810856",

        appId: "1:26357810856:web:8cb2eeafb006f85d66649d",

        measurementId: "G-HR2W1SV72Y"

        };


        // Initialize Firebase
        try {
        firebase.initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully");
        } catch (err) {
        console.error("Firebase initialization error", err);
        document.body.innerHTML = `<h1>Error: ${err.message}</h1>`;
        }
        const auth = firebase.auth();
        const db = firebase.firestore();
        
        // DOM Elements
        const themeToggle = document.getElementById('theme-toggle');
        const taskForm = document.getElementById('task-form');
        const taskInput = document.getElementById('task-input');
        const dueDateInput = document.getElementById('due-date');
        const prioritySelect = document.getElementById('priority');
        const taskList = document.getElementById('task-list');
        const searchInput = document.getElementById('search-input');
        const filterButtons = document.querySelectorAll('.filter-btn');
        const totalTasksEl = document.getElementById('total-tasks');
        const completedTasksEl = document.getElementById('completed-tasks');
        const pendingTasksEl = document.getElementById('pending-tasks');
        const loginBtn = document.getElementById('login-btn');
        const logoutBtn = document.getElementById('logout-btn');
        const userInfo = document.getElementById('user-info');
        const userAvatar = document.getElementById('user-avatar');
        const userEmail = document.getElementById('user-email');
        const authModal = document.getElementById('auth-modal');
        const loginForm = document.getElementById('login-form');
        const signupForm = document.getElementById('signup-form');
        const authTabs = document.querySelectorAll('.auth-tab');
        const authError = document.getElementById('auth-error');
        const switchToSignup = document.getElementById('switch-to-signup');
        const switchToLogin = document.getElementById('switch-to-login');
        
        // State
        let tasks = [];
        let currentFilter = 'all';
        let searchTerm = '';
        let currentUser = null;
        let tasksCollection = null;
        
        // Initialize the app
        initApp();
        
        function initApp() {
            // Theme Toggle
            themeToggle.addEventListener('click', () => {
                document.body.classList.toggle('dark-mode');
                localStorage.setItem('theme', document.body.classList.contains('dark-mode') ? 'dark' : 'light');
            });
            
            // Set initial theme
            if (localStorage.getItem('theme') === 'dark') {
                document.body.classList.add('dark-mode');
            }
            
            // Auth state listener
            auth.onAuthStateChanged(user => {
                if (user) {
                    // User is signed in
                    currentUser = user;
                    updateUserUI(user);
                    initTasksCollection();
                    renderTasks();
                } else {
                    // No user signed in
                    currentUser = null;
                    updateUserUI(null);
                    tasks = [];
                    renderTasks();
                }
            });
            
            // Setup event listeners
            setupEventListeners();
        }
        
        function setupEventListeners() {
            // Filter Buttons
            filterButtons.forEach(button => {
                button.addEventListener('click', () => {
                    filterButtons.forEach(btn => btn.classList.remove('active'));
                    button.classList.add('active');
                    currentFilter = button.dataset.filter;
                    renderTasks();
                });
            });
            
            // Search Input
            searchInput.addEventListener('input', () => {
                searchTerm = searchInput.value.toLowerCase();
                renderTasks();
            });
            
            // Task Form Submission
            taskForm.addEventListener('submit', e => {
                e.preventDefault();
                const taskText = taskInput.value.trim();
                const dueDate = dueDateInput.value;
                const priority = prioritySelect.value;
                
                if (taskText && currentUser) {
                    addTask(taskText, dueDate, priority);
                    taskInput.value = '';
                    dueDateInput.value = '';
                    prioritySelect.value = 'medium';
                }
            });
            
            // Auth UI
            loginBtn.addEventListener('click', () => {
                authModal.classList.add('active');
            });
            
            logoutBtn.addEventListener('click', () => {
                auth.signOut();
            });
            
            // Close modal when clicking outside
            authModal.addEventListener('click', (e) => {
                if (e.target === authModal) {
                    authModal.classList.remove('active');
                }
            });
            
            // Auth tabs
            authTabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const tabName = tab.dataset.tab;
                    authTabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    
                    document.querySelectorAll('.auth-form').forEach(form => {
                        form.classList.remove('active');
                    });
                    
                    document.getElementById(`${tabName}-form`).classList.add('active');
                });
            });
            
            // Switch between login/signup
            switchToSignup.addEventListener('click', () => {
                authTabs.forEach(t => t.classList.remove('active'));
                document.querySelector('[data-tab="signup"]').classList.add('active');
                document.querySelectorAll('.auth-form').forEach(form => {
                    form.classList.remove('active');
                });
                signupForm.classList.add('active');
            });
            
            switchToLogin.addEventListener('click', () => {
                authTabs.forEach(t => t.classList.remove('active'));
                document.querySelector('[data-tab="login"]').classList.add('active');
                document.querySelectorAll('.auth-form').forEach(form => {
                    form.classList.remove('active');
                });
                loginForm.classList.add('active');
            });
            
            // Login form
            loginForm.addEventListener('submit', e => {
                e.preventDefault();
                const email = document.getElementById('login-email').value;
                const password = document.getElementById('login-password').value;
                
                auth.signInWithEmailAndPassword(email, password)
                    .then(() => {
                        authModal.classList.remove('active');
                        authError.textContent = '';
                    })
                    .catch(error => {
                        authError.textContent = error.message;
                    });
            });
            
            // Signup form
            signupForm.addEventListener('submit', e => {
                e.preventDefault();
                const name = document.getElementById('signup-name').value;
                const email = document.getElementById('signup-email').value;
                const password = document.getElementById('signup-password').value;
                
                auth.createUserWithEmailAndPassword(email, password)
                    .then((userCredential) => {
                        // Add user data to Firestore
                        return db.collection('users').doc(userCredential.user.uid).set({
                            name: name,
                            email: email,
                            createdAt: firebase.firestore.FieldValue.serverTimestamp()
                        });
                    })
                    .then(() => {
                        authModal.classList.remove('active');
                        authError.textContent = '';
                    })
                    .catch(error => {
                        authError.textContent = error.message;
                    });
            });
        }
        
        function updateUserUI(user) {
            if (user) {
                // User is logged in
                loginBtn.style.display = 'none';
                logoutBtn.style.display = 'block';
                userInfo.style.display = 'flex';
                
                // Set user info
                userEmail.textContent = user.email;
                userAvatar.textContent = user.email.charAt(0).toUpperCase();
            } else {
                // No user logged in
                loginBtn.style.display = 'block';
                logoutBtn.style.display = 'none';
                userInfo.style.display = 'none';
            }
        }
        
        function initTasksCollection() {
            if (currentUser) {
                tasksCollection = db.collection('users').doc(currentUser.uid).collection('tasks');
                
                // Set up real-time listener
                tasksCollection.orderBy('createdAt').onSnapshot(snapshot => {
                    tasks = [];
                    snapshot.forEach(doc => {
                        tasks.push({
                            id: doc.id,
                            ...doc.data()
                        });
                    });
                    renderTasks();
                });
            }
        }
        
        function addTask(text, dueDate, priority) {
            if (!currentUser) return;
            
            const newTask = {
                text: text,
                dueDate: dueDate || null,
                priority: priority,
                completed: false,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            
            tasksCollection.add(newTask)
                .then(() => {
                    console.log("Task added");
                })
                .catch(error => {
                    console.error("Error adding task: ", error);
                });
        }
        
        function toggleTaskCompletion(id, completed) {
            if (!currentUser) return;
            
            tasksCollection.doc(id).update({
                completed: !completed
            });
        }
        
        function deleteTask(id) {
            if (!currentUser) return;
            
            tasksCollection.doc(id).delete()
                .then(() => {
                    console.log("Task deleted");
                })
                .catch(error => {
                    console.error("Error deleting task: ", error);
                });
        }
        
        function renderTasks() {
            let filteredTasks = tasks;
            
            // Apply search filter
            if (searchTerm) {
                filteredTasks = filteredTasks.filter(task => 
                    task.text.toLowerCase().includes(searchTerm)
                );
            }
            
            // Apply status filter
            if (currentFilter === 'active') {
                filteredTasks = filteredTasks.filter(task => !task.completed);
            } else if (currentFilter === 'completed') {
                filteredTasks = filteredTasks.filter(task => task.completed);
            }
            
            // Sort by priority: High > Medium > Low
            filteredTasks.sort((a, b) => {
                const priorityOrder = { high: 3, medium: 2, low: 1 };
                return priorityOrder[b.priority] - priorityOrder[a.priority];
            });
            
            // Update stats
            updateStats();
            
            // Render tasks
            if (filteredTasks.length === 0) {
                taskList.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-clipboard-list"></i>
                        <h3>No tasks found</h3>
                        <p>${searchTerm ? 'Try a different search term' : 
                           (currentUser ? 'Add a new task to get started' : 'Please login to manage your tasks')}</p>
                    </div>
                `;
                return;
            }
            
            taskList.innerHTML = '';
            
            filteredTasks.forEach(task => {
                const taskElement = document.createElement('div');
                taskElement.className = `task-item ${task.completed ? 'completed' : ''}`;
                taskElement.innerHTML = `
                    <div class="task-checkbox ${task.completed ? 'checked' : ''}" 
                         onclick="toggleTaskCompletion('${task.id}', ${task.completed})">
                        <i class="fas fa-check ${task.completed ? '' : 'hidden'}"></i>
                    </div>
                    <div class="task-content">
                        <div class="task-text">${task.text}</div>
                        <div class="task-meta">
                            ${task.dueDate ? `
                                <div class="task-date">
                                    <i class="far fa-calendar"></i>
                                    ${new Date(task.dueDate).toLocaleDateString()}
                                </div>
                            ` : ''}
                            <div class="task-priority">
                                <span class="priority-dot priority-${task.priority}"></span>
                                ${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} Priority
                            </div>
                        </div>
                    </div>
                    <div class="task-actions">
                        <button class="action-btn delete-btn" onclick="deleteTask('${task.id}')">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                `;
                taskList.appendChild(taskElement);
            });
        }
        
        function updateStats() {
            totalTasksEl.textContent = tasks.length;
            const completed = tasks.filter(task => task.completed).length;
            completedTasksEl.textContent = completed;
            pendingTasksEl.textContent = tasks.length - completed;
        }
        
        // Make functions available globally for onclick handlers
        window.toggleTaskCompletion = toggleTaskCompletion;
        window.deleteTask = deleteTask;
