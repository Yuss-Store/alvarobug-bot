const logoImages = {
    default: '🤖',
    logo1: '🤖',
    logo2: '🔴',
    logo3: '⚡',
    logo4: '💀',
    logo5: '👾'
};

const logoUrl = 'https://files.catbox.moe/g29wyh.jpg';

let currentLogo = 'image';

function updateLogo(type) {
    const logoElements = document.querySelectorAll('.logo-img, .sidebar-profile-img');
    const logoText = document.querySelector('.logo-text span');
    
    logoElements.forEach(el => {
        if (type === 'image') {
            el.innerHTML = '';
            const img = document.createElement('img');
            img.src = logoUrl;
            img.style.width = '100%';
            img.style.height = '100%';
            img.style.borderRadius = '50%';
            img.style.objectFit = 'cover';
            el.appendChild(img);
            el.style.background = 'transparent';
            el.style.padding = '0';
        } else {
            el.innerHTML = logoImages[type] || logoImages.default;
            if (el.querySelector('img')) {
                el.querySelector('img').remove();
            }
            if (type === 'logo1') {
                el.style.background = '#ef4444';
            } else if (type === 'logo2') {
                el.style.background = '#dc2626';
            } else if (type === 'logo3') {
                el.style.background = '#f59e0b';
            } else if (type === 'logo4') {
                el.style.background = '#8b5cf6';
            } else if (type === 'logo5') {
                el.style.background = '#06b6d4';
            } else {
                el.style.background = '#ef4444';
            }
        }
    });
    
    if (logoText) {
        if (type === 'logo1') {
            logoText.style.color = '#ef4444';
        } else if (type === 'logo2') {
            logoText.style.color = '#dc2626';
        } else if (type === 'logo3') {
            logoText.style.color = '#f59e0b';
        } else if (type === 'logo4') {
            logoText.style.color = '#8b5cf6';
        } else if (type === 'logo5') {
            logoText.style.color = '#06b6d4';
        } else if (type === 'image') {
            logoText.style.color = '#ef4444';
        } else {
            logoText.style.color = '#ef4444';
        }
    }
    
    currentLogo = type;
    localStorage.setItem('botLogo', type);
}

function loadSavedLogo() {
    const saved = localStorage.getItem('botLogo');
    if (saved && (logoImages[saved] || saved === 'image')) {
        updateLogo(saved);
    } else {
        updateLogo('image');
    }
}

function addLogoStyles() {
    const style = document.createElement('style');
    style.textContent = `
        .chat-messages-container {
            max-height: 400px;
            overflow-y: auto;
            padding: 16px;
            background: var(--bg-secondary);
            border-radius: var(--radius-md);
            margin-bottom: 12px;
        }
        .message {
            margin-bottom: 16px;
            display: flex;
            flex-direction: column;
        }
        .message.from-me {
            align-items: flex-end;
        }
        .message-bubble {
            max-width: 80%;
            padding: 10px 14px;
            border-radius: 18px;
            font-size: 13px;
        }
        .message.from-me .message-bubble {
            background: var(--accent);
            color: white;
            border-bottom-right-radius: 4px;
        }
        .message.from-them .message-bubble {
            background: var(--bg-card);
            color: var(--text-primary);
            border-bottom-left-radius: 4px;
        }
        .message-time {
            font-size: 10px;
            color: var(--text-secondary);
            margin-top: 4px;
            margin-left: 8px;
            margin-right: 8px;
        }
        .logo-img, .sidebar-profile-img {
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        .logo-img img, .sidebar-profile-img img {
            width: 100%;
            height: 100%;
            border-radius: 50%;
            object-fit: cover;
        }
    `;
    document.head.appendChild(style);
}

document.addEventListener('DOMContentLoaded', () => {
    addLogoStyles();
    loadSavedLogo();
});
