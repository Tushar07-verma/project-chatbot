// Get elements
const regForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const logoutBtn = document.getElementById('logoutBtn');
const searchUserInput = document.getElementById('search-userInput');
const searchUserBtn = document.getElementById('searchUserBtn');
const searchResult = document.getElementById('search-result');
const contactList = document.getElementById('contact-list');
const messagesContainer = document.getElementById('messages-container');
const msgInput = document.getElementById('msg-input');
const sendBtn = document.getElementById('send-btn');
const currentUserDisplay = document.getElementById('current-user-display');
const activeChatUser = document.getElementById('active-chat-user');
const chatAvatar = document.getElementById('chat-avatar');
const myAvatar = document.getElementById('my-avatar');
const adminLoginForm = document.getElementById('adminLoginForm');
const adminLogoutBtn = document.getElementById('adminLogoutBtn');

let currentUser = localStorage.getItem('token') ? JSON.parse(atob(localStorage.getItem('token').split('.')[1] || "{}")).username : null;
let currentChatUser = null;

// Helpers
const API_URL = '/api';

const authFetch = async (url, options = {}) => {
  const token = localStorage.getItem('token');
  if (token) {
    options.headers = { ...options.headers, 'Authorization': `Bearer ${token}` };
  }
  return fetch(url, options);
};

const parseResponse = async (res) => {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    if (text.trim().startsWith('<')) {
      throw new Error(`Server returned an HTML file instead of Data! You are likely using a basic static server (like Python) instead of 'netlify dev' or deploying to Netlify. Your login functionality will NOT work until Node.js handles the backend.`);
    }
    throw new Error("Invalid response from server");
  }
};

// Auto redirect if logged in / not logged in
if (window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('index.html') || window.location.pathname === '/' || window.location.pathname === '/chatBoot/public/') {
  if (currentUser && !window.location.pathname.endsWith('chat.html')) {
    window.location.href = 'chat.html';
  }
} else if (window.location.pathname.endsWith('chat.html') && !currentUser) {
  window.location.href = 'login.html';
} else if (window.location.pathname.endsWith('chat.html') && currentUser) {
  initChatPage();
}

if (window.location.pathname.endsWith('admin.html')) {
  if (localStorage.getItem('adminToken')) {
    showAdminDashboard();
  }
}

// Register
if (regForm) {
  regForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const errorDiv = document.getElementById('reg-error');
    
    try {
      const res = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Request failed');
      alert('Registration successful! Please log in.');
      window.location.href = 'login.html';
    } catch (err) {
      errorDiv.textContent = err.message;
    }
  });
}

// Login
if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('log-username').value.trim();
    const password = document.getElementById('log-password').value;
    const errorDiv = document.getElementById('log-error');
    
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Login failed');
      localStorage.setItem('token', data.token);
      window.location.href = 'chat.html';
    } catch (err) {
      errorDiv.textContent = err.message;
    }
  });
}

// Chat Page Initialization
function initChatPage() {
  currentUserDisplay.textContent = currentUser;
  myAvatar.textContent = currentUser.charAt(0).toUpperCase();

  // Load interacted contacts
  loadContacts();

  // Search User
  searchUserBtn.addEventListener('click', async () => {
    const username = searchUserInput.value.trim();
    if (!username) return;
    
    try {
      const res = await authFetch(`${API_URL}/searchUser?username=${username}`);
      const data = await parseResponse(res);
      
      searchResult.innerHTML = '';
      if (!res.ok) {
        searchResult.innerHTML = `<div class="contact-item"><div class="contact-details"><div class="contact-name text-danger">${data.error || 'User not found'}</div></div></div>`;
        return;
      }
      
      if (data.user) {
        searchResult.innerHTML = `
          <div class="contact-item" onclick="openChat('${data.user.username}')">
            <div class="avatar">${data.user.username.charAt(0).toUpperCase()}</div>
            <div class="contact-details">
              <div class="contact-name">${data.user.username}</div>
            </div>
          </div>
        `;
      }
    } catch (err) {
      console.error(err);
    }
  });

  // Logout
  logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('token');
    window.location.href = 'login.html';
  });

  // Send Message
  sendBtn.addEventListener('click', sendMessage);
  msgInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
  
  // Polling for messages (simple real-time fallback)
  setInterval(() => {
    if (currentChatUser) loadMessages(currentChatUser);
  }, 3000);
}

// Load Contacts (users where chat history exists)
async function loadContacts() {
  try {
    const res = await authFetch(`${API_URL}/getChats`);
    if (!res.ok) return;
    const data = await parseResponse(res);
    
    // Extract unique users chatted with
    const interactedUsers = new Set();
    data.chats.forEach(chat => {
      if (chat.sender === currentUser) interactedUsers.add(chat.receiver);
      if (chat.receiver === currentUser) interactedUsers.add(chat.sender);
    });

    contactList.innerHTML = '';
    
    [...interactedUsers].forEach(user => {
      const div = document.createElement('div');
      div.className = `contact-item ${currentChatUser === user ? 'active' : ''}`;
      div.onclick = () => openChat(user);
      div.innerHTML = `
        <div class="avatar">${user.charAt(0).toUpperCase()}</div>
        <div class="contact-details">
          <div class="contact-name">${user}</div>
        </div>
      `;
      contactList.appendChild(div);
    });
  } catch (err) {
    console.error(err);
  }
}

// Open Chat
function openChat(username) {
  if (username === currentUser) return alert("You can't chat with yourself!");
  
  currentChatUser = username;
  document.getElementById('no-chat-selected').style.display = 'none';
  document.getElementById('chat-area').style.display = 'flex';
  
  activeChatUser.textContent = username;
  chatAvatar.textContent = username.charAt(0).toUpperCase();
  
  // Highlight active contact
  loadContacts();
  
  // Mobile responsive swap
  if (window.innerWidth <= 768) {
    document.querySelector('.sidebar').classList.add('hidden');
    document.querySelector('.chat-area').classList.add('active');
  }

  // Load previous messages
  loadMessages(username, true);
}

// Load Messages
async function loadMessages(username, scroll = false) {
  try {
    const res = await authFetch(`${API_URL}/getMessages?user=${username}`);
    if (!res.ok) return;
    const data = await parseResponse(res);
    
    const wasAtBottom = messagesContainer.scrollHeight - messagesContainer.scrollTop === messagesContainer.clientHeight;
    
    messagesContainer.innerHTML = '';
    data.messages.forEach(msg => {
      const isSent = msg.sender === currentUser;
      const div = document.createElement('div');
      div.className = `message ${isSent ? 'msg-sent' : 'msg-received'}`;
      
      const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      div.innerHTML = `
        ${msg.message}
        <span class="msg-time">${time}</span>
      `;
      messagesContainer.appendChild(div);
    });

    if (scroll || wasAtBottom) {
      messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
  } catch (err) {
    console.error(err);
  }
}

// Send Message
async function sendMessage() {
  const text = msgInput.value.trim();
  if (!text || !currentChatUser) return;
  
  msgInput.value = '';
  
  try {
    await authFetch(`${API_URL}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ receiver: currentChatUser, message: text })
    });
    
    loadMessages(currentChatUser, true);
    loadContacts(); // Update contacts list just in case it's a new interaction
  } catch (err) {
    console.error(err);
  }
}

// Admin Panel
if (adminLoginForm) {
  adminLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const user = document.getElementById('admin-user').value.trim();
    const pass = document.getElementById('admin-pass').value;
    const errDiv = document.getElementById('admin-error');
    
    try {
      const res = await fetch(`${API_URL}/adminLogin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: user, password: pass })
      });
      const data = await parseResponse(res);
      if (!res.ok) throw new Error(data.error || 'Admin login failed');
      
      localStorage.setItem('adminToken', data.token);
      showAdminDashboard();
    } catch (err) {
      errDiv.textContent = err.message;
    }
  });
}

if (adminLogoutBtn) {
  adminLogoutBtn.addEventListener('click', () => {
    localStorage.removeItem('adminToken');
    window.location.reload();
  });
}

async function showAdminDashboard() {
  document.getElementById('admin-login-section').style.display = 'none';
  document.getElementById('admin-dashboard').style.display = 'block';
  
  const token = localStorage.getItem('adminToken');
  const headers = { 'Authorization': `Bearer ${token}` };
  
  try {
    // Get Users
    const usersRes = await fetch(`${API_URL}/getUsers`, { headers });
    const usersData = await parseResponse(usersRes);
    if (!usersRes.ok) throw new Error("Unauthorized");
    
    const usersList = document.getElementById('admin-users-list');
    document.getElementById('user-count').textContent = usersData.users.length;
    usersList.innerHTML = usersData.users.map(u => `
      <li>
        <strong>${u.username}</strong>
      </li>
    `).join('');
    
    // Get Chats
    const chatsRes = await fetch(`${API_URL}/getChats?admin=true`, { headers });
    const chatsData = await parseResponse(chatsRes);
    
    const chatsList = document.getElementById('admin-chats-list');
    document.getElementById('chat-count').textContent = chatsData.chats.length;
    chatsList.innerHTML = chatsData.chats.map(c => `
      <div class="log-item">
        <div class="log-meta">
          <strong>${c.sender}</strong> → <strong>${c.receiver}</strong> at ${new Date(c.timestamp).toLocaleString()}
        </div>
        <div class="log-msg">${c.message}</div>
      </div>
    `).join('');
    
  } catch (err) {
    console.error(err);
    localStorage.removeItem('adminToken');
    window.location.reload();
  }
}
