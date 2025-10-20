// PWA Installation
let deferredPrompt;
const installButton = document.getElementById('installButton');

window.addEventListener('beforeinstallprompt', (e) => {
  // Prevent the mini-infobar from appearing on mobile
  e.preventDefault();
  // Stash the event so it can be triggered later
  deferredPrompt = e;
  // Show install button if it exists
  if (installButton) {
    installButton.style.display = 'block';
  }
  
  // Show custom install prompt
  showInstallPrompt();
});

function showInstallPrompt() {
  const installPrompt = document.createElement('div');
  installPrompt.className = 'fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 max-w-sm border border-gray-200 z-50';
  installPrompt.innerHTML = `
    <div class="flex items-start space-x-3">
      <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
        <i class="fas fa-download text-green-500"></i>
      </div>
      <div class="flex-1">
        <h3 class="font-semibold text-gray-800 text-sm">Install MiChat</h3>
        <p class="text-gray-600 text-xs mt-1">Install app for better experience</p>
        <div class="flex space-x-2 mt-3">
          <button onclick="installApp()" class="flex-1 bg-green-500 text-white text-sm py-2 rounded-lg hover:bg-green-600 transition duration-200">
            Install
          </button>
          <button onclick="dismissInstallPrompt()" class="flex-1 border border-gray-300 text-gray-700 text-sm py-2 rounded-lg hover:bg-gray-50 transition duration-200">
            Later
          </button>
        </div>
      </div>
    </div>
  `;
  
  document.body.appendChild(installPrompt);
}

async function installApp() {
  if (deferredPrompt) {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('User accepted the install prompt');
      // Hide install button
      if (installButton) {
        installButton.style.display = 'none';
      }
      // Remove install prompt
      document.querySelector('.fixed.bottom-4.right-4')?.remove();
    }
    
    deferredPrompt = null;
  }
}

function dismissInstallPrompt() {
  document.querySelector('.fixed.bottom-4.right-4')?.remove();
}

// Service Worker Registration
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js')
      .then((registration) => {
        console.log('SW registered: ', registration);
        
        // Check for updates
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing;
          console.log('SW update found!');
          
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdatePrompt();
            }
          });
        });
      })
      .catch((registrationError) => {
        console.log('SW registration failed: ', registrationError);
      });
  });
}

// Update prompt
function showUpdatePrompt() {
  const updatePrompt = document.createElement('div');
  updatePrompt.className = 'fixed top-4 right-4 bg-blue-500 text-white rounded-lg shadow-lg p-4 max-w-sm z-50';
  updatePrompt.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="flex items-center space-x-3">
        <i class="fas fa-sync-alt"></i>
        <span class="text-sm">New version available</span>
      </div>
      <button onclick="updateApp()" class="ml-4 bg-white text-blue-500 text-xs px-3 py-1 rounded hover:bg-gray-100 transition duration-200">
        Update
      </button>
    </div>
  `;
  
  document.body.appendChild(updatePrompt);
  
  // Auto remove after 10 seconds
  setTimeout(() => {
    updatePrompt.remove();
  }, 10000);
}

function updateApp() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.ready.then((registration) => {
      registration.update();
      window.location.reload();
    });
  }
}

// Network status monitoring
function updateNetworkStatus() {
  const statusElement = document.getElementById('networkStatus');
  if (statusElement) {
    if (navigator.onLine) {
      statusElement.innerHTML = '<i class="fas fa-wifi text-green-500"></i>';
      statusElement.title = 'Online';
    } else {
      statusElement.innerHTML = '<i class="fas fa-wifi-slash text-red-500"></i>';
      statusElement.title = 'Offline';
    }
  }
}

window.addEventListener('online', updateNetworkStatus);
window.addEventListener('offline', updateNetworkStatus);

// Initialize network status
updateNetworkStatus();

// Background Sync registration
async function registerBackgroundSync() {
  if ('serviceWorker' in navigator && 'SyncManager' in window) {
    const registration = await navigator.serviceWorker.ready;
    
    try {
      await registration.sync.register('background-sync');
      console.log('Background Sync registered!');
    } catch (error) {
      console.log('Background Sync registration failed:', error);
    }
  }
}

// Periodic Sync for background updates
async function registerPeriodicSync() {
  if ('serviceWorker' in navigator && 'PeriodicSyncManager' in window) {
    const registration = await navigator.serviceWorker.ready;
    
    try {
      await registration.periodicSync.register('content-update', {
        minInterval: 24 * 60 * 60 * 1000 // 24 hours
      });
      console.log('Periodic Sync registered!');
    } catch (error) {
      console.log('Periodic Sync registration failed:', error);
    }
  }
}

// Push Notification permission
async function requestNotificationPermission() {
  if ('Notification' in window) {
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      console.log('Notification permission granted');
      // Subscribe to push notifications
      await subscribeToPushNotifications();
    }
  }
}

async function subscribeToPushNotifications() {
  if ('serviceWorker' in navigator) {
    const registration = await navigator.serviceWorker.ready;
    
    try {
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array('YOUR_VAPID_PUBLIC_KEY')
      });
      
      // Send subscription to your server
      await sendSubscriptionToServer(subscription);
    } catch (error) {
      console.log('Push subscription failed:', error);
    }
  }
}

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function sendSubscriptionToServer(subscription) {
  // Send subscription to your backend server
  const response = await fetch('/api/push-subscription', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(subscription),
  });
  
  return response.json();
}

// App lifecycle events
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    // App became visible
    console.log('App is visible');
  } else {
    // App became hidden
    console.log('App is hidden');
  }
});

// Badge API for unread messages
async function updateAppBadge(unreadCount) {
  if ('setAppBadge' in navigator) {
    try {
      if (unreadCount > 0) {
        await navigator.setAppBadge(unreadCount);
      } else {
        await navigator.clearAppBadge();
      }
    } catch (error) {
      console.log('Badge update failed:', error);
    }
  }
}

// Share API integration
async function shareContent(content) {
  if (navigator.share) {
    try {
      await navigator.share(content);
    } catch (error) {
      console.log('Share failed:', error);
    }
  } else {
    // Fallback: copy to clipboard
    navigator.clipboard.writeText(content.text || content.url).then(() => {
      alert('Content copied to clipboard!');
    });
  }
}

// Export functions for global use
window.PWA = {
  installApp,
  requestNotificationPermission,
  updateAppBadge,
  shareContent,
  registerBackgroundSync
};