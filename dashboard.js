// Global variables
let currentLinkId = null;
let currentSecretKey = null;
let currentUsername = null;
let messages = [];
let lastVisible = null;
let firstVisible = null;
const MESSAGES_PER_PAGE = 10;
let currentPage = 0;

// Get URL parameters
function getUrlParams() {
    const params = new URLSearchParams(window.location.search);
    return {
        id: params.get('id'),
        key: params.get('key')
    };
}

// Validate access with better error handling
async function validateAccess() {
    const params = getUrlParams();
    currentLinkId = params.id;
    currentSecretKey = params.key;
    
    console.log("Validating access for:", { currentLinkId, currentSecretKey });
    
    if (!currentLinkId || !currentSecretKey) {
        console.error("Missing id or key parameters");
        window.location.href = 'index.html';
        return false;
    }
    
    try {
        // Check if Firebase is initialized
        if (!window.db) {
            console.error("Firebase not initialized");
            showFestiveError("Firebase connection error. Please refresh the page.");
            return false;
        }
        
        const userDoc = await db.collection('users').doc(currentLinkId).get();
        
        if (!userDoc.exists) {
            console.error("User document not found:", currentLinkId);
            showFestiveError('This festive link does not exist or has been deleted.');
            return false;
        }
        
        const userData = userDoc.data();
        currentUsername = userData.username;
        
        if (userData.privateKey !== currentSecretKey) {
            console.error("Invalid secret key. Expected:", userData.privateKey, "Got:", currentSecretKey);
            showFestiveError('Invalid secret key. Please check your festive dashboard link.');
            return false;
        }
        
        // Update dashboard header with festive styling
        document.getElementById('dashboardHeader').innerHTML = `
            <div class="text-center">
                <div class="flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3 md:gap-4 mb-3 sm:mb-4">
                    <div class="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full santa-red flex items-center justify-center">
                        <i class="fas fa-tachometer-alt text-white text-lg sm:text-xl md:text-2xl"></i>
                    </div>
                    <h1 class="fancy-font text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-white px-2">
                        <span class="text-red-300">${userData.username}'s</span>
                        <span class="text-green-300 ml-1 sm:ml-2">Festive Dashboard</span>
                    </h1>
                    <div class="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full santa-green flex items-center justify-center">
                        <i class="fas fa-gift text-white text-lg sm:text-xl md:text-2xl"></i>
                    </div>
                </div>
                
                <div class="inline-flex flex-col items-center gap-2 frosted-glass rounded-xl sm:rounded-2xl px-4 sm:px-6 md:px-8 py-2 sm:py-3 md:py-4 mb-3 sm:mb-4">
                    <div class="flex flex-wrap items-center justify-center gap-2 sm:gap-3 md:gap-4">
                        <div class="flex items-center gap-1 sm:gap-2">
                            <i class="fas fa-link text-green-300 text-sm sm:text-base"></i>
                            <span class="text-white fancy-font text-xs sm:text-sm md:text-base truncate max-w-[200px] sm:max-w-none">
                                ${window.location.origin}/public.html?id=${currentLinkId}
                            </span>
                        </div>
                        <span class="text-white/60 hidden sm:inline">•</span>
                        <div class="flex items-center gap-1 sm:gap-2">
                            <i class="fas fa-envelope text-red-300 text-sm sm:text-base"></i>
                            <span class="text-white font-semibold fancy-font text-sm sm:text-base md:text-lg">
                                ${userData.messageCount || 0} festive messages
                            </span>
                        </div>
                    </div>
                    <div class="text-white/70 italic script-font text-xs sm:text-sm">
                        <i class="fas fa-snowflake text-blue-300 mr-1"></i>
                        Your private holiday message center
                    </div>
                </div>
            </div>
        `;
        
        // Set share link
        document.getElementById('shareLink').value = `${window.location.origin}/public.html?id=${currentLinkId}`;
        
        // Load stats
        loadStats(userData);
        
        // Load messages
        await loadMessages();
        
        return true;
        
    } catch (error) {
        console.error('Error validating access:', error);
        
        let errorMessage = 'Error loading festive dashboard. Please try again.';
        if (error.code === 'permission-denied') {
            errorMessage = 'Firebase permission denied. Please check console.';
        } else if (error.code === 'unavailable') {
            errorMessage = 'Network error. Please check your connection.';
        }
        
        showFestiveError(errorMessage);
        return false;
    }
}

// Load statistics with festive styling
async function loadStats(userData) {
    try {
        // Get today's message count
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todaySnapshot = await db.collection('messages')
            .where('linkId', '==', currentLinkId)
            .where('createdAt', '>=', today)
            .get();
        
        const statsCards = document.getElementById('statsCards');
        statsCards.innerHTML = `
            <div class="stats-card rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 lg:p-6 transform hover:scale-105 transition-transform duration-300">
                <div class="flex items-center justify-between mb-2 sm:mb-3 md:mb-4">
                    <div class="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full santa-red flex items-center justify-center">
                        <i class="fas fa-envelope text-white text-sm sm:text-base md:text-lg"></i>
                    </div>
                    <span class="text-white text-xs sm:text-sm bg-white/20 rounded-full px-2 sm:px-3 py-0.5 sm:py-1 fancy-font">Total</span>
                </div>
                <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2">${userData.messageCount || 0}</h3>
                <p class="text-white/70 italic text-xs sm:text-sm md:text-base">Festive Messages</p>
                <div class="mt-2 sm:mt-3 md:mt-4 flex items-center gap-1 sm:gap-2 text-white/60 text-xs sm:text-sm">
                    <i class="fas fa-candy-cane text-red-400"></i>
                    <span>Your holiday inbox</span>
                </div>
            </div>
            
            <div class="stats-card rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 lg:p-6 transform hover:scale-105 transition-transform duration-300">
                <div class="flex items-center justify-between mb-2 sm:mb-3 md:mb-4">
                    <div class="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full santa-green flex items-center justify-center">
                        <i class="fas fa-calendar-day text-white text-sm sm:text-base md:text-lg"></i>
                    </div>
                    <span class="text-white text-xs sm:text-sm bg-white/20 rounded-full px-2 sm:px-3 py-0.5 sm:py-1 fancy-font">Today</span>
                </div>
                <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2">${todaySnapshot.size}</h3>
                <p class="text-white/70 italic text-xs sm:text-sm md:text-base">Today's Messages</p>
                <div class="mt-2 sm:mt-3 md:mt-4 flex items-center gap-1 sm:gap-2 text-white/60 text-xs sm:text-sm">
                    <i class="fas fa-snowflake text-blue-300"></i>
                    <span>Fresh holiday cheer</span>
                </div>
            </div>
            
            <div class="stats-card rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 lg:p-6 transform hover:scale-105 transition-transform duration-300">
                <div class="flex items-center justify-between mb-2 sm:mb-3 md:mb-4">
                    <div class="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full north-pole-blue flex items-center justify-center">
                        <i class="fas fa-clock text-white text-sm sm:text-base md:text-lg"></i>
                    </div>
                    <span class="text-white text-xs sm:text-sm bg-white/20 rounded-full px-2 sm:px-3 py-0.5 sm:py-1 fancy-font">Recent</span>
                </div>
                <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2">${userData.lastMessageAt ? 'Active' : '--'}</h3>
                <p class="text-white/70 italic text-xs sm:text-sm md:text-base">Last Message</p>
                <div class="mt-2 sm:mt-3 md:mt-4 flex items-center gap-1 sm:gap-2 text-white/60 text-xs sm:text-sm">
                    <i class="fas fa-tree text-green-400"></i>
                    <span>Season's greetings</span>
                </div>
            </div>
            
            <div class="stats-card rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 lg:p-6 transform hover:scale-105 transition-transform duration-300">
                <div class="flex items-center justify-between mb-2 sm:mb-3 md:mb-4">
                    <div class="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full bg-gradient-to-br from-amber-600 to-amber-800 flex items-center justify-center">
                        <i class="fas fa-user-secret text-white text-sm sm:text-base md:text-lg"></i>
                    </div>
                    <span class="text-white text-xs sm:text-sm bg-white/20 rounded-full px-2 sm:px-3 py-0.5 sm:py-1 fancy-font">Status</span>
                </div>
                <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold text-white mb-1 sm:mb-2">Active</h3>
                <p class="text-white/70 italic text-xs sm:text-sm md:text-base">Link is Live</p>
                <div class="mt-2 sm:mt-3 md:mt-4 flex items-center gap-1 sm:gap-2 text-white/60 text-xs sm:text-sm">
                    <i class="fas fa-star text-amber-300"></i>
                    <span>Ready for messages</span>
                </div>
            </div>
        `;
        
    } catch (error) {
        console.error('Error loading stats:', error);
        // Don't show error for stats, just log it
    }
}

// Load messages with error handling
async function loadMessages(direction = 'first') {
    try {
        const messagesContainer = document.getElementById('messagesContainer');
        
        // Show loading state
        messagesContainer.innerHTML = `
            <div class="text-center py-8 sm:py-12 md:py-16">
                <div class="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-blue-900/30 to-emerald-900/30 mb-4 sm:mb-6">
                    <i class="fas fa-spinner fa-spin text-gray-500 text-2xl sm:text-3xl md:text-4xl"></i>
                </div>
                <p class="text-gray-400 fancy-font text-base sm:text-lg md:text-xl">Loading festive messages...</p>
            </div>
        `;
        
        let query = db.collection('messages')
            .where('linkId', '==', currentLinkId)
            .orderBy('createdAt', 'desc')
            .limit(MESSAGES_PER_PAGE);
        
        if (direction === 'next' && lastVisible) {
            query = query.startAfter(lastVisible);
        } else if (direction === 'prev' && firstVisible) {
            query = query.endBefore(firstVisible).limitToLast(MESSAGES_PER_PAGE);
        }
        
        const snapshot = await query.get();
        
        if (snapshot.empty) {
            messagesContainer.innerHTML = `
                <div class="text-center py-8 sm:py-12 md:py-16 px-4">
                    <div class="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-green-900/20 to-emerald-900/20 mb-4 sm:mb-6">
                        <i class="fas fa-inbox text-white/50 text-2xl sm:text-3xl md:text-4xl"></i>
                    </div>
                    <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl font-bold text-white mb-2 sm:mb-4">No Festive Messages Yet</h3>
                    <p class="text-gray-400 text-sm sm:text-base md:text-lg mb-4 sm:mb-6 max-w-md mx-auto italic">
                        <i class="fas fa-candy-cane text-red-400 mr-2"></i>
                        Your holiday message sleigh is empty! Share your link to receive festive wishes.
                    </p>
                    <button 
                        onclick="copyShareLink()"
                        class="px-4 sm:px-6 md:px-8 py-2 sm:py-3 md:py-4 santa-red hover:opacity-90 text-white font-bold rounded-lg sm:rounded-xl md:rounded-2xl transition-all duration-300 flex items-center gap-2 mx-auto fancy-font text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl"
                    >
                        <i class="fas fa-share-alt"></i>
                        <span class="whitespace-nowrap">Share Your Festive Link</span>
                        <i class="fas fa-gift"></i>
                    </button>
                </div>
            `;
            document.getElementById('pagination').classList.add('hidden');
            return;
        }
        
        // Update pagination markers
        lastVisible = snapshot.docs[snapshot.docs.length - 1];
        firstVisible = snapshot.docs[0];
        
        // Display messages
        messagesContainer.innerHTML = '';
        
        snapshot.forEach((doc, index) => {
            const message = doc.data();
            const messageDiv = createMessageElement(doc.id, message, index);
            messagesContainer.appendChild(messageDiv);
        });
        
        // Update pagination controls
        updatePaginationControls(snapshot);
        
    } catch (error) {
        console.error('Error loading messages:', error);
        const messagesContainer = document.getElementById('messagesContainer');
        
        let errorMessage = 'Error loading festive messages.';
        let actionButton = '';
        
        if (error.code === 'failed-precondition') {
            errorMessage = 'Index creation required. Please wait a moment and refresh.';
            actionButton = `
                <button 
                    onclick="window.location.reload()"
                    class="px-4 sm:px-6 md:px-8 py-2 sm:py-3 md:py-4 santa-green hover:opacity-90 text-white font-bold rounded-lg sm:rounded-xl md:rounded-2xl transition-all duration-300 flex items-center gap-2 mx-auto fancy-font text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl mt-4"
                >
                    <i class="fas fa-redo"></i>
                    <span>Refresh Page</span>
                </button>
            `;
        } else if (error.code === 'permission-denied') {
            errorMessage = 'Permission denied. Check Firebase rules.';
        } else if (error.code === 'unavailable') {
            errorMessage = 'Network error. Check your connection.';
        }
        
        messagesContainer.innerHTML = `
            <div class="text-center py-8 sm:py-12 md:py-16 px-4">
                <div class="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-red-900/20 to-red-800/20 mb-4 sm:mb-6">
                    <i class="fas fa-exclamation-triangle text-red-400 text-2xl sm:text-3xl md:text-4xl"></i>
                </div>
                <h3 class="fancy-font text-xl sm:text-2xl md:text-3xl font-bold text-white mb-2 sm:mb-4">Index Needed</h3>
                <p class="text-gray-400 text-sm sm:text-base md:text-lg mb-4 sm:mb-6 max-w-md mx-auto">
                    ${errorMessage}
                </p>
                <div class="space-y-3">
                    <button 
                        onclick="createFirestoreIndex()"
                        class="px-4 sm:px-6 md:px-8 py-2 sm:py-3 md:py-4 santa-red hover:opacity-90 text-white font-bold rounded-lg sm:rounded-xl md:rounded-2xl transition-all duration-300 flex items-center gap-2 mx-auto fancy-font text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl"
                    >
                        <i class="fas fa-wrench"></i>
                        <span>Create Index Now</span>
                    </button>
                    <button 
                        onclick="loadMessagesSimple()"
                        class="px-4 sm:px-6 md:px-8 py-2 sm:py-3 md:py-4 north-pole-blue hover:opacity-90 text-white font-bold rounded-lg sm:rounded-xl md:rounded-2xl transition-all duration-300 flex items-center gap-2 mx-auto fancy-font text-sm sm:text-base md:text-lg shadow-lg hover:shadow-xl"
                    >
                        <i class="fas fa-bolt"></i>
                        <span>Try Simple Loading</span>
                    </button>
                    ${actionButton}
                </div>
            </div>
        `;
        document.getElementById('pagination').classList.add('hidden');
    }
}

// Create message element with festive styling
function createMessageElement(messageId, message, index) {
    const messageDiv = document.createElement('div');
    messageDiv.className = 'message-card rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 lg:p-6 mb-3 sm:mb-4 md:mb-5 lg:mb-6 transform transition-all duration-300 hover:scale-[1.02]';
    
    const date = message.createdAt?.toDate ? message.createdAt.toDate() : new Date(message.createdAt || new Date());
    const timeAgo = getTimeAgo(date);
    const festiveEmoji = getFestiveEmoji(message.message);
    
    // Determine color based on message sentiment
    let borderColor = 'border-green-500/30';
    let iconColor = 'santa-green';
    
    if (message.message.toLowerCase().includes('love') || message.message.toLowerCase().includes('thank')) {
        borderColor = 'border-red-500/30';
        iconColor = 'santa-red';
    } else if (message.message.toLowerCase().includes('happy') || message.message.toLowerCase().includes('joy')) {
        borderColor = 'border-amber-500/30';
        iconColor = 'north-pole-blue';
    }
    
    messageDiv.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3 sm:mb-4 md:mb-6">
            <div class="flex items-center gap-2 sm:gap-3 md:gap-4">
                <div class="w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full ${iconColor} flex items-center justify-center">
                    <i class="fas fa-user-secret text-white text-base sm:text-lg md:text-xl"></i>
                </div>
                <div>
                    <div class="fancy-font text-base sm:text-lg md:text-xl font-bold text-white">Anonymous Santa</div>
                    <div class="text-white/60 text-xs sm:text-sm flex flex-wrap items-center gap-1 sm:gap-2">
                        <span class="flex items-center gap-1">
                            <i class="far fa-clock text-xs"></i>
                            <span>${timeAgo}</span>
                        </span>
                        <span class="hidden sm:inline">•</span>
                        <span class="flex items-center gap-1">
                            <i class="fas fa-snowflake text-blue-300 text-xs"></i>
                            <span>Holiday Message</span>
                        </span>
                    </div>
                </div>
            </div>
            <div class="text-3xl sm:text-4xl">${festiveEmoji}</div>
        </div>
        
        <div class="text-white text-sm sm:text-base md:text-lg leading-relaxed italic mb-4 sm:mb-5 md:mb-6 px-3 sm:px-4 py-3 sm:py-4 rounded-lg sm:rounded-xl bg-white/5 border ${borderColor}">
            "${escapeHtml(message.message)}"
        </div>
        
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center pt-3 sm:pt-4 md:pt-6 border-t border-white/10 gap-2 sm:gap-0">
            <div class="text-white/50 text-xs sm:text-sm flex flex-wrap items-center gap-2 sm:gap-3 md:gap-4">
                <div class="flex items-center gap-1">
                    <i class="fas fa-hashtag"></i>
                    <span class="font-mono">${messageId.substring(0, 8)}</span>
                </div>
                <div class="flex items-center gap-1">
                    <i class="far fa-calendar"></i>
                    <span>${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </div>
                <div class="flex items-center gap-1">
                    <i class="far fa-clock"></i>
                    <span>${date.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
            </div>
            <div class="flex gap-2">
                <button 
                    onclick="copyMessage('${messageId}', \`${escapeHtml(message.message.replace(/'/g, "\\'"))}\`)"
                    class="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition-all duration-200 flex items-center justify-center group"
                    title="Copy festive message"
                >
                    <i class="fas fa-copy text-xs sm:text-sm group-hover:rotate-12 transition-transform"></i>
                </button>
                <button 
                    onclick="deleteMessage('${messageId}')"
                    class="w-8 h-8 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded-full santa-red hover:opacity-90 text-white transition-all duration-200 flex items-center justify-center group"
                    title="Delete message"
                >
                    <i class="fas fa-trash text-xs sm:text-sm group-hover:animate-pulse"></i>
                </button>
            </div>
        </div>
    `;
    
    return messageDiv;
}

// Get festive emoji based on message content
function getFestiveEmoji(text) {
    if (!text) return '💌';
    
    const textLower = text.toLowerCase();
    if (textLower.includes('santa') || textLower.includes('gift') || textLower.includes('present')) {
        return '🎁';
    } else if (textLower.includes('tree') || textLower.includes('christmas')) {
        return '🎄';
    } else if (textLower.includes('snow') || textLower.includes('winter')) {
        return '❄️';
    } else if (textLower.includes('star') || textLower.includes('shine')) {
        return '⭐';
    } else if (textLower.includes('heart') || textLower.includes('love')) {
        return '❤️';
    } else if (textLower.includes('joy') || textLower.includes('happy') || textLower.includes('merry')) {
        return '😊';
    } else if (textLower.includes('thank') || textLower.includes('grateful')) {
        return '🙏';
    }
    return '💌';
}

// Update pagination controls with festive styling
function updatePaginationControls(snapshot) {
    const pagination = document.getElementById('pagination');
    const pageInfo = document.getElementById('pageInfo');
    const prevButton = document.getElementById('prevButton');
    const nextButton = document.getElementById('nextButton');
    
    pagination.classList.remove('hidden');
    
    if (currentPage === 0) {
        prevButton.disabled = true;
        prevButton.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        prevButton.disabled = false;
        prevButton.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    
    if (snapshot.size < MESSAGES_PER_PAGE) {
        nextButton.disabled = true;
        nextButton.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        nextButton.disabled = false;
        nextButton.classList.remove('opacity-50', 'cursor-not-allowed');
    }
    
    pageInfo.innerHTML = `
        <span class="fancy-font text-white/70 text-sm sm:text-base">
            Page <span class="text-green-300">${currentPage + 1}</span>
        </span>
    `;
}

// Load next page
async function loadNextPage() {
    currentPage++;
    await loadMessages('next');
}

// Load previous page
async function loadPreviousPage() {
    if (currentPage > 0) {
        currentPage--;
        await loadMessages('prev');
    }
}

// Refresh messages with festive feedback
async function refreshMessages() {
    const button = document.getElementById('refreshButton');
    const originalText = button.innerHTML;
    
    button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Refreshing...';
    button.disabled = true;
    button.classList.add('opacity-75');
    
    await loadMessages('first');
    
    // Show festive feedback
    showToast('Messages refreshed with fresh holiday cheer!');
    
    setTimeout(() => {
        button.innerHTML = originalText;
        button.disabled = false;
        button.classList.remove('opacity-75');
    }, 1000);
}

// Copy message text
function copyMessage(messageId, messageText) {
    navigator.clipboard.writeText(messageText).then(() => {
        showToast('Message copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showError('Failed to copy message');
    });
}

// Delete message with festive confirmation
async function deleteMessage(messageId) {
    if (!confirm('❄️ Are you sure you want to delete this festive message?\n\nThis action cannot be undone.')) {
        return;
    }
    
    try {
        const button = event.target.closest('button');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        button.disabled = true;
        
        await db.collection('messages').doc(messageId).delete();
        
        // Update message count
        const userRef = db.collection('users').doc(currentLinkId);
        await userRef.update({
            messageCount: firebase.firestore.FieldValue.increment(-1)
        });
        
        // Show festive success message
        showToast('Festive message deleted successfully!');
        
        // Refresh messages
        setTimeout(async () => {
            await refreshMessages();
            const userData = (await userRef.get()).data();
            await loadStats(userData);
        }, 500);
        
    } catch (error) {
        console.error('Error deleting message:', error);
        showError('Error deleting festive message. Please try again.');
    }
}

// Delete all messages with festive warnings
async function confirmDeleteAll() {
    if (!confirm('🎄⚠️ WARNING: This will delete ALL your messages permanently!\n\nThis action cannot be undone. Are you sure?')) {
        return;
    }
    
    if (!confirm('Are you REALLY sure? All messages will be lost forever.')) {
        return;
    }
    
    try {
        const button = document.querySelector('button[onclick="confirmDeleteAll()"]');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Deleting...';
        button.disabled = true;
        
        // Get all messages
        const snapshot = await db.collection('messages')
            .where('linkId', '==', currentLinkId)
            .get();
        
        if (snapshot.empty) {
            showToast('No messages to delete!');
            button.innerHTML = originalText;
            button.disabled = false;
            return;
        }
        
        // Delete in batches
        const batch = db.batch();
        snapshot.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        await batch.commit();
        
        // Reset message count
        const userRef = db.collection('users').doc(currentLinkId);
        await userRef.update({
            messageCount: 0,
            lastMessageAt: null
        });
        
        showToast('All messages deleted successfully!');
        
        // Refresh
        setTimeout(async () => {
            await refreshMessages();
            const userData = (await userRef.get()).data();
            await loadStats(userData);
        }, 500);
        
    } catch (error) {
        console.error('Error deleting all messages:', error);
        showError('Error deleting messages. Please try again.');
    }
}

// Copy share link
function copyShareLink() {
    const shareLink = document.getElementById('shareLink');
    shareLink.select();
    shareLink.setSelectionRange(0, 99999);
    
    navigator.clipboard.writeText(shareLink.value).then(() => {
        showToast('Link copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showError('Failed to copy link');
    });
}

// Share to social media
function shareToSocial() {
    const shareLink = document.getElementById('shareLink').value;
    const shareText = `Send me anonymous holiday messages! ${shareLink}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Send me anonymous messages',
            text: 'Send me anonymous messages!',
            url: shareLink,
        });
    } else {
        // Fallback: open Twitter intent
        const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
        window.open(twitterUrl, '_blank');
    }
}

// Export messages
async function exportMessages() {
    try {
        const snapshot = await db.collection('messages')
            .where('linkId', '==', currentLinkId)
            .orderBy('createdAt', 'desc')
            .get();
        
        if (snapshot.empty) {
            showError('No messages to export');
            return;
        }
        
        const messagesData = [];
        snapshot.forEach(doc => {
            const message = doc.data();
            messagesData.push({
                id: doc.id,
                message: message.message,
                createdAt: message.createdAt?.toDate ? message.createdAt.toDate().toISOString() : new Date().toISOString(),
                festive: message.festive || true
            });
        });
        
        const dataStr = JSON.stringify(messagesData, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `secret-snowdrop-messages-${currentLinkId}-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        showToast('Messages exported successfully!');
        
    } catch (error) {
        console.error('Error exporting messages:', error);
        showError('Error exporting messages. Please try again.');
    }
}

// Helper functions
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

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function showError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'fixed top-4 right-4 santa-red text-white px-4 py-3 rounded-xl shadow-lg z-50 animate__animated animate__fadeInRight';
    errorDiv.innerHTML = `
        <div class="flex items-center gap-2">
            <i class="fas fa-exclamation-triangle"></i>
            <span class="fancy-font">${message}</span>
        </div>
    `;
    
    document.body.appendChild(errorDiv);
    
    setTimeout(() => {
        errorDiv.classList.remove('animate__fadeInRight');
        errorDiv.classList.add('animate__fadeOutRight');
        setTimeout(() => {
            errorDiv.remove();
        }, 300);
    }, 5000);
}

function showToast(message) {
    const toastDiv = document.createElement('div');
    toastDiv.className = 'fixed top-4 right-4 santa-green text-white px-4 py-3 rounded-xl shadow-lg z-50 animate__animated animate__fadeInRight';
    toastDiv.innerHTML = `
        <div class="flex items-center gap-2">
            <i class="fas fa-check-circle"></i>
            <span class="fancy-font">${message}</span>
        </div>
    `;
    
    document.body.appendChild(toastDiv);
    
    setTimeout(() => {
        toastDiv.classList.remove('animate__fadeInRight');
        toastDiv.classList.add('animate__fadeOutRight');
        setTimeout(() => {
            toastDiv.remove();
        }, 300);
    }, 3000);
}

// Initialize page
document.addEventListener('DOMContentLoaded', async function() {
    // Add responsive classes
    setupResponsiveDesign();
    
    // Validate access
    const hasAccess = await validateAccess();
    
    if (!hasAccess) {
        setTimeout(() => {
            window.location.href = 'index.html';
        }, 3000);
    }
    
    // Add CSS animations
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeInRight {
            from {
                opacity: 0;
                transform: translateX(30px);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        @keyframes fadeOutRight {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(30px);
            }
        }
        .animate__fadeInRight {
            animation: fadeInRight 0.5s ease-out;
        }
        .animate__fadeOutRight {
            animation: fadeOutRight 0.5s ease-out;
        }
    `;
    document.head.appendChild(style);
});

// Setup responsive design
function setupResponsiveDesign() {
    const isSmallScreen = window.innerWidth < 640;
    const container = document.querySelector('.container');
    
    if (isSmallScreen) {
        container.classList.add('px-3');
    } else {
        container.classList.remove('px-3');
    }
}

// Update responsive design on resize
window.addEventListener('resize', setupResponsiveDesign);