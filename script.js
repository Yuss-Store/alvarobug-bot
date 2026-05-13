let socket = null;
let currentJid = null;

function connectSocket() {
    const host = window.location.hostname;
    socket = io('http://' + host + ':3001', {
        transports: ['websocket'],
        reconnection: true
    });

    socket.on('connect', () => {
        showToast('✅ Terhubung ke server', 'success');
    });

    socket.on('disconnect', () => {
        showToast('⚠️ Koneksi server putus', 'error');
        updateStatusUI('disconnected', null);
    });

    socket.on('status', (data) => {
        updateStatusUI(data.status, data.botNumber);
        document.getElementById('infoStatus').innerText = data.status === 'connected' ? 'Online' : 'Offline';
    });

    socket.on('new-message', (data) => {
        if (currentJid === data.from) {
            addMessageToUI(data.from, data.text, false);
        }
        if (document.getElementById('chatsPage').classList.contains('active')) {
            loadChats();
        }
    });

    socket.on('message-sent', (data) => {
        if (data.success) {
            showToast('✅ Pesan terkirim', 'success');
            document.getElementById('replyMessage').value = '';
            if (currentJid) {
                loadMessages(currentJid);
            }
        } else {
            showToast('❌ Gagal kirim', 'error');
        }
    });
}

function updateStatusUI(status, botNumber) {
    const statusBadge = document.getElementById('statusBadge');
    const botNumberSpan = document.getElementById('botNumber');
    
    if (status === 'connected') {
        statusBadge.innerHTML = '<i class="ri-checkbox-circle-line"></i> Online';
        statusBadge.style.color = '#10b981';
        botNumberSpan.innerText = botNumber || '-';
    } else {
        statusBadge.innerHTML = '<i class="ri-close-circle-line"></i> Offline';
        statusBadge.style.color = '#ef4444';
        botNumberSpan.innerText = '-';
    }
}

async function sendMessage() {
    const to = document.getElementById('sendTo').value;
    const message = document.getElementById('sendMessage').value;
    
    if (!to || !message) {
        showToast('❌ Isi nomor dan pesan', 'error');
        return;
    }
    
    try {
        const response = await fetch('/api/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ to, message })
        });
        const data = await response.json();
        
        if (data.success) {
            showToast('✅ Pesan terkirim', 'success');
            document.getElementById('sendTo').value = '';
            document.getElementById('sendMessage').value = '';
        } else {
            showToast('❌ ' + data.message, 'error');
        }
    } catch (error) {
        showToast('❌ Gagal konek ke server', 'error');
    }
}

async function loadChats() {
    try {
        const response = await fetch('/api/chats');
        const data = await response.json();
        
        const container = document.getElementById('chatsList');
        if (data.success && data.chats && data.chats.length > 0) {
            container.innerHTML = data.chats.map(chat => `
                <div class="chat-item" onclick="openChat('${chat.id}', '${(chat.name || chat.id).replace(/'/g, "\\'")}')">
                    <div class="chat-avatar">
                        <i class="ri-user-line"></i>
                    </div>
                    <div class="chat-info">
                        <div class="chat-name">${chat.name || chat.id.split('@')[0]}</div>
                        <div class="chat-number">${chat.id}</div>
                    </div>
                    <i class="ri-arrow-right-s-line" style="color: #9ca3af;"></i>
                </div>
            `).join('');
        } else {
            container.innerHTML = '<div class="empty-state"><i class="ri-chat-1-line"></i><p>Belum ada chat</p></div>';
        }
    } catch (error) {
        console.error('Error loading chats:', error);
    }
}

async function openChat(jid, name) {
    currentJid = jid;
    const messageHtml = `
        <div class="page" id="chatDetailPage">
            <div class="page-header" style="display: flex; align-items: center; gap: 12px;">
                <button class="icon-btn" onclick="backToChats()" style="width: auto; padding: 0 12px;">
                    <i class="ri-arrow-left-line"></i>
                </button>
                <div style="flex: 1;">
                    <h2 style="font-size: 18px;">${name}</h2>
                    <p style="font-size: 11px;">${jid}</p>
                </div>
            </div>
            <div class="card" style="margin-bottom: 0;">
                <div class="card-body" style="padding: 0;">
                    <div id="chatMessagesContainer" class="chat-messages-container">
                        <div class="empty-state"><i class="ri-chat-1-line"></i><p>Loading pesan...</p></div>
                    </div>
                    <div style="padding: 16px; border-top: 1px solid var(--border); display: flex; gap: 8px;">
                        <input type="text" id="replyMessage" placeholder="Ketik pesan..." style="margin-bottom: 0; flex: 1;">
                        <button class="btn btn-primary" onclick="sendToCurrentChat()" style="width: auto; padding: 14px 20px;">
                            <i class="ri-send-plane-line"></i>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    const mainContent = document.getElementById('mainContent');
    const existingChatDetail = document.getElementById('chatDetailPage');
    if (existingChatDetail) {
        existingChatDetail.remove();
    }
    mainContent.insertAdjacentHTML('beforeend', messageHtml);
    
    document.querySelectorAll('.page').forEach(page => {
        if (page.id !== 'chatDetailPage') {
            page.classList.remove('active');
        }
    });
    document.getElementById('chatDetailPage').classList.add('active');
    
    await loadMessages(jid);
}

async function loadMessages(jid) {
    try {
        const response = await fetch(`/api/messages/${encodeURIComponent(jid)}`);
        const data = await response.json();
        
        const container = document.getElementById('chatMessagesContainer');
        if (data.success && data.messages && data.messages.length > 0) {
            container.innerHTML = data.messages.map(msg => {
                let text = msg.message?.conversation || msg.message?.extendedTextMessage?.text || 'Media/file';
                let isFromMe = msg.key?.fromMe || false;
                return `
                    <div class="message ${isFromMe ? 'from-me' : 'from-them'}">
                        <div class="message-bubble">${escapeHtml(text)}</div>
                        <div class="message-time">${msg.messageTimestamp ? new Date(msg.messageTimestamp * 1000).toLocaleTimeString() : 'Baru saja'}</div>
                    </div>
                `;
            }).join('');
            container.scrollTop = container.scrollHeight;
        } else {
            container.innerHTML = '<div class="empty-state"><i class="ri-chat-1-line"></i><p>Belum ada pesan</p></div>';
        }
    } catch (error) {
        console.error('Error loading messages:', error);
    }
}

function addMessageToUI(jid, text, isFromMe) {
    if (currentJid === jid) {
        const container = document.getElementById('chatMessagesContainer');
        if (container) {
            const messageDiv = document.createElement('div');
            messageDiv.className = `message ${isFromMe ? 'from-me' : 'from-them'}`;
            messageDiv.innerHTML = `
                <div class="message-bubble">${escapeHtml(text)}</div>
                <div class="message-time">${new Date().toLocaleTimeString()}</div>
            `;
            container.appendChild(messageDiv);
            container.scrollTop = container.scrollHeight;
        }
    }
}

function sendToCurrentChat() {
    const message = document.getElementById('replyMessage');
    if (!message || !message.value) return;
    
    if (socket && socket.connected) {
        socket.emit('send-message', { jid: currentJid, message: message.value });
        addMessageToUI(currentJid, message.value, true);
        message.value = '';
    } else {
        showToast('❌ Bot tidak terhubung', 'error');
    }
}

function backToChats() {
    const chatDetail = document.getElementById('chatDetailPage');
    if (chatDetail) {
        chatDetail.remove();
    }
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById('chatsPage').classList.add('active');
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelector('.nav-item[data-page="chats"]').classList.add('active');
    document.querySelectorAll('.sidebar-item').forEach(item => item.classList.remove('active'));
    document.querySelector('.sidebar-item[data-page="chats"]').classList.add('active');
    currentJid = null;
}

function refreshStatus() {
    fetch('/api/status')
        .then(res => res.json())
        .then(data => {
            updateStatusUI(data.status, data.botNumber);
            showToast('🔄 Status diperbarui', 'success');
        })
        .catch(() => {
            showToast('❌ Gagal cek status', 'error');
        });
}

function pairingBot() {
    showToast('📱 Silakan pairing ulang di Termux', 'success');
}

function updateUptime() {
    fetch('/api/status')
        .then(res => res.json())
        .then(data => {
            const uptime = Math.floor(data.uptime || 0);
            const hours = Math.floor(uptime / 3600);
            const minutes = Math.floor((uptime % 3600) / 60);
            const seconds = uptime % 60;
            document.getElementById('uptime').innerHTML = `${hours}h ${minutes}m ${seconds}s`;
        })
        .catch(() => {});
}

function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    toast.innerText = message;
    toast.className = 'toast ' + (type === 'error' ? 'toast-error' : '');
    toast.style.display = 'block';
    setTimeout(() => {
        toast.style.display = 'none';
    }, 3000);
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function switchPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId + 'Page').classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === pageId) {
            item.classList.add('active');
        }
    });
    
    document.querySelectorAll('.sidebar-item').forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-page') === pageId) {
            item.classList.add('active');
        }
    });
    
    if (pageId === 'chats') {
        loadChats();
    }
}

document.querySelectorAll('.nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-page');
        switchPage(page);
    });
});

document.querySelectorAll('.sidebar-item').forEach(btn => {
    btn.addEventListener('click', () => {
        const page = btn.getAttribute('data-page');
        switchPage(page);
        document.getElementById('sidebarOverlay').style.display = 'none';
        document.querySelector('.sidebar').classList.remove('open');
    });
});

document.getElementById('menuIcon').addEventListener('click', () => {
    document.getElementById('sidebarOverlay').style.display = 'flex';
    setTimeout(() => {
        document.querySelector('.sidebar').classList.add('open');
    }, 10);
});

document.getElementById('closeSidebar').addEventListener('click', () => {
    document.querySelector('.sidebar').classList.remove('open');
    setTimeout(() => {
        document.getElementById('sidebarOverlay').style.display = 'none';
    }, 300);
});

document.getElementById('sidebarOverlay').addEventListener('click', (e) => {
    if (e.target === document.getElementById('sidebarOverlay')) {
        document.querySelector('.sidebar').classList.remove('open');
        setTimeout(() => {
            document.getElementById('sidebarOverlay').style.display = 'none';
        }, 300);
    }
});

connectSocket();
setInterval(updateUptime, 1000);
refreshStatus();
