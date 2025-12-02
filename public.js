// Global variables
let currentLinkId = null;
let currentUsername = null;
let lastMessageTime = 0;
const MESSAGE_COOLDOWN = 30000; // 30 seconds

// Get URL parameters
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        id: params.get('id')
    };
}

// Load user information
async function loadUserInfo() {
    const params = getUrlParams();
    currentLinkId = params.id;
    
    if (!currentLinkId) {
        window.location.href = 'index.html';
        return;
    }
    
    try {
        // Get user info
        const userDoc = await db.collection('users').doc(currentLinkId).get();
        
        if (!userDoc.exists) {
            document.getElementById('userInfo').innerHTML = `
                <div class="frosted-glass rounded-2xl p-6 max-w-md mx-auto border border-red-500/30">
                    <div class="flex items-center gap-3 mb-3">
                        <i class="fas fa-exclamation-triangle text-red-400 text-2xl"></i>
                        <h3 class="fancy-font text-xl font-bold text-white">Link Not Found</h3>
                    </div>
                    <p class="text-white/70 mb-4">
                        This festive link doesn't exist or has been deleted.
                    </p>
                    <a href="index.html" 
                       class="inline-flex items-center gap-2 px-4 py-2 christmas-red hover:opacity-90 text-white rounded-xl transition-all duration-200 fancy-font">
                        <i class="fas fa-plus"></i>
                        Create your own festive link instead
                    </a>
                </div>
            `;
            document.getElementById('messageForm').classList.add('hidden');
            return;
        }
        
        const userData = userDoc.data();
        currentUsername = userData.username;
        
        // Update user info display with festive styling
        document.getElementById('userInfo').innerHTML = `
            <div class="inline-flex flex-col items-center gap-3">
                <div class="frosted-glass rounded-full px-6 py-3 flex items-center gap-4">
                    <div class="flex items-center gap-2">
                        <div class="w-10 h-10 rounded-full christmas-green flex items-center justify-center">
                            <i class="fas fa-user text-white"></i>
                        </div>
                        <div>
                            <div class="fancy-font text-xl font-bold text-white">${userData.username}</div>
                            <div class="text-white/60 text-sm script-font">Festive Message Receiver</div>
                        </div>
                    </div>
                    <div class="h-8 w-px bg-white/20"></div>
                    <div class="flex items-center gap-2">
                        <i class="fas fa-envelope text-green-300"></i>
                        <span class="fancy-font text-white font-semibold">${userData.messageCount || 0} messages</span>
                    </div>
                </div>
                <div class="text-white/70 italic text-sm script-font">
                    <i class="fas fa-candy-cane text-red-400 mr-2"></i>
                    Send ${userData.username} an anonymous holiday message!
                </div>
            </div>
        `;
        
        // Load recent messages
        loadRecentMessages();
        
        // Update page title with festive username
        document.title = `Send ${currentUsername} a Festive Message - Secret Snowdrop`;
        
    } catch (error) {
        console.error('Error loading user info:', error);
        document.getElementById('userInfo').innerHTML = `
            <div class="frosted-glass rounded-xl p-4 border border-red-500/30">
                <div class="flex items-center gap-2 text-red-300">
                    <i class="fas fa-exclamation-circle"></i>
                    <span class="fancy-font">Error loading festive information</span>
                </div>
            </div>
        `;
    }
}

// Send anonymous message - FIXED TIMESTAMP ISSUE
async function sendMessage() {
    const messageText = document.getElementById('messageText').value.trim();
    const sendButton = document.getElementById('sendButton');
    
    if (!messageText) {
        alert('Please enter a festive message!');
        document.getElementById('messageText').focus();
        return;
    }
    
    if (messageText.length > 1000) {
        alert('Message is too long! Maximum 1000 characters.');
        return;
    }
    
    // Check cooldown
    const now = Date.now();
    if (now - lastMessageTime < MESSAGE_COOLDOWN) {
        const remaining = Math.ceil((MESSAGE_COOLDOWN - (now - lastMessageTime)) / 1000);
        alert(`Please wait ${remaining} seconds before sending another festive message.`);
        return;
    }
    
    // Disable button and show loading
    const originalText = sendButton.innerHTML;
    sendButton.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Sending Festive Message...';
    sendButton.disabled = true;
    
    try {
        // Add message to Firestore - FIX: Use getTimestamp() or firebase.firestore.FieldValue.serverTimestamp()
        await db.collection('messages').add({
            linkId: currentLinkId,
            message: messageText,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(), // Fixed timestamp
            senderIP: 'anonymous',
            userAgent: navigator.userAgent.substring(0, 100),
            festive: true,
            holidaySeason: true
        });
        
        // Update message count
        const userRef = db.collection('users').doc(currentLinkId);
        await userRef.update({
            messageCount: firebase.firestore.FieldValue.increment(1),
            lastMessageAt: firebase.firestore.FieldValue.serverTimestamp() // Fixed timestamp
        });
        
        // Update last message time
        lastMessageTime = now;
        
        // Save to localStorage for recent messages
        const recentMessages = JSON.parse(localStorage.getItem('recentMessages') || '[]');
        recentMessages.unshift({
            text: messageText,
            to: currentLinkId,
            toUsername: currentUsername,
            timestamp: new Date().toISOString(),
            truncated: messageText.substring(0, 60) + (messageText.length > 60 ? '...' : '')
        });
        
        // Keep only last 10 messages
        if (recentMessages.length > 10) {
            recentMessages.pop();
        }
        
        localStorage.setItem('recentMessages', JSON.stringify(recentMessages));
        
        // Show success message
        document.getElementById('messageForm').classList.add('hidden');
        document.getElementById('successMessage').classList.remove('hidden');
        
        // Update recent messages display
        loadRecentMessages();
        
    } catch (error) {
        console.error('Error sending message:', error);
        alert('Error sending festive message: ' + error.message);
        
        // Reset button
        sendButton.innerHTML = originalText;
        sendButton.disabled = false;
    }
}

// Load recent messages from localStorage
function loadRecentMessages() {
    const recentMessages = JSON.parse(localStorage.getItem('recentMessages') || '[]');
    
    if (recentMessages.length > 0) {
        const messagesList = document.getElementById('messagesList');
        messagesList.innerHTML = '';
        
        // Filter messages for current user
        const userMessages = recentMessages.filter(msg => msg.to === currentLinkId);
        
        if (userMessages.length > 0) {
            document.getElementById('recentMessages').classList.remove('hidden');
            
            userMessages.forEach((msg, index) => {
                const messageDiv = document.createElement('div');
                messageDiv.className = 'message-bubble rounded-2xl p-4 transform transition-all duration-300 hover:scale-105';
                messageDiv.style.animationDelay = `${index * 0.1}s`;
                
                const timeAgo = getTimeAgo(new Date(msg.timestamp));
                const festiveEmoji = getFestiveEmoji(msg.text);
                
                messageDiv.innerHTML = `
                    <div class="flex items-start justify-between mb-2">
                        <div class="flex items-center gap-3">
                            <div class="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
                                <i class="fas fa-user-secret text-xs text-white"></i>
                            </div>
                            <div>
                                <div class="fancy-font text-sm text-white">You (Anonymous)</div>
                                <div class="text-white/60 text-xs flex items-center gap-1">
                                    <i class="fas fa-clock"></i>
                                    ${timeAgo}
                                </div>
                            </div>
                        </div>
                        <div class="text-2xl">${festiveEmoji}</div>
                    </div>
                    <p class="text-white text-sm italic">"${escapeHtml(msg.truncated)}"</p>
                    <div class="mt-3 pt-3 border-t border-white/10">
                        <div class="flex items-center justify-between text-white/50 text-xs">
                            <div class="flex items-center gap-2">
                                <i class="fas fa-gift"></i>
                                <span>To: ${msg.toUsername}</span>
                            </div>
                            <div class="flex items-center gap-1">
                                <i class="fas fa-snowflake"></i>
                                <span>Holiday Message</span>
                            </div>
                        </div>
                    </div>
                `;
                messagesList.appendChild(messageDiv);
            });
        }
    }
}

// Get festive emoji based on message content
function getFestiveEmoji(text) {
    const textLower = text.toLowerCase();
    if (textLower.includes('santa') || textLower.includes('gift') || textLower.includes('present')) {
        return '🎁';
    } else if (textLower.includes('tree') || textLower.includes('christmas')) {
        return '🎄';
    } else if (textLower.includes('snow') || textLower.includes('winter')) {
        return '❄️';
    } else if (textLower.includes('star') || textLower.includes('shine')) {
        return '⭐';
    } else if (textLower.includes('heart') || textLower.includes('love') || textLower.includes('care')) {
        return '❤️';
    } else if (textLower.includes('joy') || textLower.includes('happy') || textLower.includes('merry')) {
        return '😊';
    }
    return '💌';
}

// Reset form to send another message
function resetForm() {
    document.getElementById('messageText').value = '';
    document.getElementById('messageForm').classList.remove('hidden');
    document.getElementById('successMessage').classList.add('hidden');
    updateCharCount();
    document.getElementById('messageText').focus();
}

// Update character count
function updateCharCount() {
    const text = document.getElementById('messageText').value;
    const charCount = document.getElementById('charCount');
    charCount.textContent = `${text.length}/1000 characters`;
}

// Get time ago string
function getTimeAgo(date) {
    const now = new Date();
    const diff = now - date;
    
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);
    
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
}

// Escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    loadUserInfo();
    
    // Setup character counter
    const messageText = document.getElementById('messageText');
    messageText.addEventListener('input', updateCharCount);
    updateCharCount();
    
    // Load recent messages from localStorage
    const recentMessages = JSON.parse(localStorage.getItem('recentMessages') || '[]');
    if (recentMessages.length > 0) {
        setTimeout(loadRecentMessages, 500);
    }
    
    // Add enter key support (Ctrl+Enter to send)
    messageText.addEventListener('keydown', function(e) {
        if (e.ctrlKey && e.key === 'Enter') {
            sendMessage();
        }
    });
});