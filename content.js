// Nomada Apps Script GitHub Sync - Content Script
console.log('[Nomada GAS Sync] Extension loaded');

function waitForEditor() {
  const checkInterval = setInterval(() => {
    const toolbar = document.querySelector('[role="toolbar"]');
    if (toolbar) {
      console.log('[Nomada GAS Sync] Toolbar found');
      clearInterval(checkInterval);
      injectButtons(toolbar);
    }
  }, 1000);
  setTimeout(() => clearInterval(checkInterval), 30000);
}

function injectButtons(toolbar) {
  if (document.getElementById('nomada-gas-sync-container')) return;
  
  const container = document.createElement('div');
  container.id = 'nomada-gas-sync-container';
  container.style.cssText = 'display:inline-flex;align-items:center;gap:8px;margin-left:16px;padding-left:16px;border-left:1px solid #dadce0;';
  
  const pullButton = createButton('Pull from GitHub', '↓', 'pull');
  const pushButton = createButton('Push to GitHub', '↑', 'push');
  const statusIndicator = document.createElement('span');
  statusIndicator.id = 'nomada-sync-status';
  statusIndicator.style.cssText = 'font-size:12px;color:#5f6368;margin-left:8px;';
  
  container.appendChild(pullButton);
  container.appendChild(pushButton);
  container.appendChild(statusIndicator);
  toolbar.appendChild(container);
}

function createButton(title, icon, action) {
  const button = document.createElement('button');
  button.title = title;
  button.innerHTML = icon;
  button.style.cssText = 'background:#1a73e8;color:white;border:none;border-radius:4px;padding:6px 12px;font-size:14px;font-weight:500;cursor:pointer;';
  button.addEventListener('mouseenter', () => button.style.background = '#1557b0');
  button.addEventListener('mouseleave', () => button.style.background = '#1a73e8');
  button.addEventListener('click', () => handleAction(action, button));
  return button;
}

async function handleAction(action, button) {
  const statusIndicator = document.getElementById('nomada-sync-status');
  const originalText = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '⏳';
  statusIndicator.textContent = `${action === 'push' ? 'Pushing' : 'Pulling'}...`;
  
  try {
    const scriptId = window.location.href.match(/\/projects\/([^\/]+)/)?.[1];
    if (!scriptId) throw new Error('Could not find Script ID');
    
    const response = await chrome.runtime.sendMessage({action, scriptId});
    if (response.success) {
      statusIndicator.textContent = `✓ ${action === 'push' ? 'Pushed' : 'Pulled'}`;
      statusIndicator.style.color = '#0d652d';
      showNotification(`${action === 'push' ? 'Pushed to' : 'Pulled from'} GitHub`, 'success');
    } else {
      throw new Error(response.error || 'Unknown error');
    }
  } catch (error) {
    statusIndicator.textContent = `✗ ${action} failed`;
    statusIndicator.style.color = '#d93025';
    showNotification(`Error: ${error.message}`, 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = originalText;
    setTimeout(() => statusIndicator.textContent = '', 5000);
  }
}

function showNotification(message, type) {
  const notification = document.createElement('div');
  notification.style.cssText = `position:fixed;top:20px;right:20px;background:${type==='success'?'#0d652d':'#d93025'};color:white;padding:16px 24px;border-radius:4px;box-shadow:0 2px 8px rgba(0,0,0,0.2);z-index:10000;`;
  notification.textContent = message;
  document.body.appendChild(notification);
  setTimeout(() => notification.remove(), 4000);
}

waitForEditor();
