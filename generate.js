// Generate random string for link ID
function generateRandomId(length = 8) {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < length; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
}

// Generate secret key
function generateSecretKey() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 9);
    return `${timestamp}_${random}`.toUpperCase();
}

// Check if Firebase is properly initialized
function isFirebaseReady() {
    if (!window.db) {
        console.error("Firebase is not initialized");
        return false;
    }
    return true;
}

// Show festive error message
function showFestiveError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'fixed top-6 right-6 christmas-red text-white px-4 py-3 rounded-xl shadow-lg z-50 animate__animated animate__fadeInRight';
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
        setTimeout(() => errorDiv.remove(), 300);
    }, 5000);
}

// Show festive success message
function showFestiveSuccess(message) {
    const successDiv = document.createElement('div');
    successDiv.className = 'fixed top-6 right-6 christmas-green text-white px-4 py-3 rounded-xl shadow-lg z-50 animate__animated animate__fadeInRight';
    successDiv.innerHTML = `
        <div class="flex items-center gap-2">
            <i class="fas fa-check-circle"></i>
            <span class="fancy-font">${message}</span>
        </div>
    `;
    
    document.body.appendChild(successDiv);
    
    setTimeout(() => {
        successDiv.classList.remove('animate__fadeInRight');
        successDiv.classList.add('animate__fadeOutRight');
        setTimeout(() => successDiv.remove(), 300);
    }, 4000);
}

// Save link to localStorage with all necessary data
function saveLinkToStorage(username, linkId, secretKey, publicLink, privateLink) {
    try {
        // Get existing links or initialize empty array
        const savedLinks = JSON.parse(localStorage.getItem('secretSnowdropLinks')) || [];
        
        // Create link object
        const linkData = {
            id: linkId,
            username: username,
            secretKey: secretKey,
            publicLink: publicLink,
            privateLink: privateLink,
            createdAt: new Date().toISOString(),
            lastAccessed: new Date().toISOString()
        };
        
        // Check if link already exists
        const existingIndex = savedLinks.findIndex(link => link.id === linkId);
        
        if (existingIndex !== -1) {
            // Update existing link
            savedLinks[existingIndex] = linkData;
        } else {
            // Add new link (limit to 10 most recent)
            savedLinks.unshift(linkData);
            if (savedLinks.length > 10) {
                savedLinks.pop(); // Remove oldest link
            }
        }
        
        // Save to localStorage
        localStorage.setItem('secretSnowdropLinks', JSON.stringify(savedLinks));
        
        console.log('Link saved to localStorage:', linkData);
        return true;
        
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        return false;
    }
}

// Load saved links from localStorage and display them
function loadSavedLinks() {
    try {
        const savedLinks = JSON.parse(localStorage.getItem('secretSnowdropLinks')) || [];
        const savedLinksSection = document.getElementById('savedLinksSection');
        
        if (savedLinks.length === 0) {
            savedLinksSection.classList.add('hidden');
            return;
        }
        
        // Show the section
        savedLinksSection.classList.remove('hidden');
        
        const savedLinksList = document.getElementById('savedLinksList');
        savedLinksList.innerHTML = '';
        
        // Add each saved link
        savedLinks.forEach((link, index) => {
            const linkCard = document.createElement('div');
            linkCard.className = 'frosted-glass rounded-xl p-3 sm:p-4 border border-green-500/20 mb-3';
            
            linkCard.innerHTML = `
                <div class="flex justify-between items-start mb-2">
                    <div class="flex items-center gap-2">
                        <div class="w-8 h-8 rounded-full christmas-green flex items-center justify-center">
                            <i class="fas fa-link text-white text-sm"></i>
                        </div>
                        <div>
                            <h4 class="fancy-font text-white font-bold responsive-text-sm">${link.username}</h4>
                            <p class="text-white/60 text-xs">Created: ${new Date(link.createdAt).toLocaleDateString()}</p>
                        </div>
                    </div>
                    <button 
                        onclick="deleteSavedLink('${link.id}')"
                        class="text-red-300 hover:text-red-400 transition-colors"
                        title="Delete from saved links"
                    >
                        <i class="fas fa-trash text-sm"></i>
                    </button>
                </div>
                
                <div class="space-y-2 mt-3">
                    <div class="flex items-center justify-between">
                        <span class="text-white/70 text-xs">Dashboard:</span>
                        <button 
                            onclick="goToDashboard('${link.privateLink}')"
                            class="text-green-300 hover:text-green-400 transition-colors text-xs fancy-font flex items-center gap-1"
                        >
                            <i class="fas fa-external-link-alt"></i>
                            Open
                        </button>
                    </div>
                    
                    <div class="flex gap-2">
                        <button 
                            onclick="copySavedLink('${link.publicLink}')"
                            class="flex-1 px-2 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded text-xs transition-colors flex items-center justify-center gap-1"
                        >
                            <i class="fas fa-copy"></i>
                            Copy Public
                        </button>
                        <button 
                            onclick="copySavedLink('${link.privateLink}')"
                            class="flex-1 px-2 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded text-xs transition-colors flex items-center justify-center gap-1"
                        >
                            <i class="fas fa-lock"></i>
                            Copy Private
                        </button>
                    </div>
                    
                    <div class="mt-2 pt-2 border-t border-white/10">
                        <p class="text-white/50 text-xs italic">
                            <i class="fas fa-info-circle mr-1"></i>
                            ID: ${link.id.substring(0, 8)}...
                        </p>
                    </div>
                </div>
            `;
            
            savedLinksList.appendChild(linkCard);
        });
        
    } catch (error) {
        console.error('Error loading saved links:', error);
    }
}

// Go to dashboard from saved link
function goToDashboard(privateLink) {
    window.location.href = privateLink;
}

// Copy saved link to clipboard
function copySavedLink(link) {
    navigator.clipboard.writeText(link).then(() => {
        showFestiveSuccess('Link copied to clipboard!');
    }).catch(err => {
        console.error('Failed to copy:', err);
        showFestiveError('Failed to copy link');
    });
}

// Delete saved link
function deleteSavedLink(linkId) {
    if (!confirm('Are you sure you want to remove this link from your saved links?')) {
        return;
    }
    
    try {
        const savedLinks = JSON.parse(localStorage.getItem('secretSnowdropLinks')) || [];
        const filteredLinks = savedLinks.filter(link => link.id !== linkId);
        
        localStorage.setItem('secretSnowdropLinks', JSON.stringify(filteredLinks));
        
        showFestiveSuccess('Link removed from saved links');
        loadSavedLinks(); // Refresh the list
        
    } catch (error) {
        console.error('Error deleting saved link:', error);
        showFestiveError('Error removing link');
    }
}

// Generate anonymous link
async function generateLink() {
    const usernameInput = document.getElementById('username');
    const username = usernameInput.value.trim();
    
    if (!username) {
        showFestiveError('Please enter a festive username!');
        usernameInput.focus();
        return;
    }
    
    // Check Firebase first
    if (!isFirebaseReady()) {
        showFestiveError("Firebase not initialized. Please check console.");
        return;
    }
    
    // Disable button and show loading
    const button = document.querySelector('button[onclick="generateLink()"]');
    const originalText = button.innerHTML;
    button.innerHTML = '<i class="fas fa-spinner fa-spin mr-2"></i>Creating...';
    button.disabled = true;
    
    try {
        // Generate unique IDs
        const linkId = generateRandomId();
        const secretKey = generateSecretKey();
        
        console.log("Creating user with ID:", linkId);
        
        // Create user in Firestore
        const userRef = db.collection('users').doc(linkId);
        
        // Create user data
        const userData = {
            username: username,
            linkId: linkId,
            privateKey: secretKey,
            createdAt: new Date().toISOString(), // Use regular date for now
            messageCount: 0,
            lastMessageAt: null,
            festive: true
        };
        
        console.log("User data:", userData);
        
        // Try to set the document
        await userRef.set(userData);
        console.log("User created successfully");
        
        // Create URLs
        const baseUrl = window.location.origin;
        const publicLink = `${baseUrl}/public.html?id=${linkId}`;
        const privateLink = `${baseUrl}/dashboard.html?id=${linkId}&key=${secretKey}`;
        
        // Display results
        document.getElementById('publicLink').value = publicLink;
        document.getElementById('privateLink').value = privateLink;
        document.getElementById('secretKey').value = secretKey;
        
        // Show result section
        document.getElementById('resultSection').classList.remove('hidden');
        
        // Save to localStorage with all data
        const saved = saveLinkToStorage(username, linkId, secretKey, publicLink, privateLink);
        
        if (saved) {
            console.log('Link saved to localStorage successfully');
            // Refresh saved links display
            setTimeout(loadSavedLinks, 100);
        }
        
        // Show success message
        showFestiveSuccess('🎄 Link created and saved!');
        
        // Scroll to results
        document.getElementById('resultSection').scrollIntoView({ behavior: 'smooth' });
        
    } catch (error) {
        console.error('Full error generating link:', error);
        console.error('Error code:', error.code);
        console.error('Error message:', error.message);
        
        if (error.code === 'permission-denied') {
            showFestiveError('Permission denied. Check Firestore rules.');
        } else if (error.code === 'failed-precondition') {
            showFestiveError('Firestore not available. Check console.');
        } else {
            showFestiveError('Error: ' + error.message);
        }
    } finally {
        // Reset button
        button.innerHTML = originalText;
        button.disabled = false;
    }
}

// Copy to clipboard with festive feedback
function copyToClipboard(elementId) {
    const element = document.getElementById(elementId);
    element.select();
    element.setSelectionRange(0, 99999);
    
    try {
        navigator.clipboard.writeText(element.value);
        
        // Show success feedback
        const button = element.nextElementSibling;
        const originalIcon = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check"></i>';
        button.classList.add('bg-white-500/30');
        
        // Festive feedback based on element type
        let festiveMessage = 'Copied!';
        if (elementId === 'publicLink') festiveMessage = '🎄 Public link copied!';
        if (elementId === 'privateLink') festiveMessage = '🔒 Dashboard link copied!';
        if (elementId === 'secretKey') festiveMessage = '⭐ Secret key copied!';
        
        showFestiveSuccess(festiveMessage);
        
        setTimeout(() => {
            button.innerHTML = originalIcon;
            button.classList.remove('bg-green-500/30');
        }, 2000);
    } catch (err) {
        console.error('Failed to copy:', err);
        showFestiveError('Failed to copy. Please copy manually.');
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', function() {
    // Add enter key support
    document.getElementById('username').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            generateLink();
        }
    });
    
    // Load saved links on page load
    loadSavedLinks();
    
    // Check for URL parameters to auto-fill (for sharing)
    const urlParams = new URLSearchParams(window.location.search);
    const sharedUsername = urlParams.get('username');
    if (sharedUsername) {
        document.getElementById('username').value = sharedUsername;
    }
});


// Clear all saved links
function clearAllSavedLinks() {
    if (!confirm('Are you sure you want to clear ALL saved links? This action cannot be undone.')) {
        return;
    }
    
    try {
        localStorage.removeItem('secretSnowdropLinks');
        showFestiveSuccess('All saved links have been cleared');
        document.getElementById('savedLinksSection').classList.add('hidden');
        
    } catch (error) {
        console.error('Error clearing saved links:', error);
        showFestiveError('Error clearing saved links');
    }
}

// Export saved links as JSON file
function exportSavedLinks() {
    try {
        const savedLinks = JSON.parse(localStorage.getItem('secretSnowdropLinks')) || [];
        
        if (savedLinks.length === 0) {
            showFestiveError('No saved links to export');
            return;
        }
        
        const dataStr = JSON.stringify(savedLinks, null, 2);
        const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
        
        const exportFileDefaultName = `secret-snowdrop-links-${new Date().toISOString().split('T')[0]}.json`;
        
        const linkElement = document.createElement('a');
        linkElement.setAttribute('href', dataUri);
        linkElement.setAttribute('download', exportFileDefaultName);
        linkElement.click();
        
        showFestiveSuccess('Links exported successfully!');
        
    } catch (error) {
        console.error('Error exporting links:', error);
        showFestiveError('Error exporting links');
    }
}

// Import saved links from JSON file
function importSavedLinks(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    
    reader.onload = function(e) {
        try {
            const importedLinks = JSON.parse(e.target.result);
            
            if (!Array.isArray(importedLinks)) {
                throw new Error('Invalid file format');
            }
            
            // Get current links
            const currentLinks = JSON.parse(localStorage.getItem('secretSnowdropLinks')) || [];
            
            // Merge links, avoiding duplicates
            const mergedLinks = [...currentLinks];
            importedLinks.forEach(importedLink => {
                if (!mergedLinks.some(link => link.id === importedLink.id)) {
                    mergedLinks.push(importedLink);
                }
            });
            
            // Limit to 20 links
            const finalLinks = mergedLinks.slice(0, 20);
            
            // Save to localStorage
            localStorage.setItem('secretSnowdropLinks', JSON.stringify(finalLinks));
            
            showFestiveSuccess(`Imported ${importedLinks.length} links successfully!`);
            loadSavedLinks();
            
        } catch (error) {
            console.error('Error importing links:', error);
            showFestiveError('Error importing links. Please check file format.');
        }
    };
    
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
}