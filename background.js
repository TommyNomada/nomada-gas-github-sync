console.log('[Nomada GAS Sync] Background script loaded');

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'push' || request.action === 'pull') {
    handleClaspAction(request.action, request.scriptId)
      .then(result => sendResponse(result))
      .catch(error => sendResponse({success: false, error: error.message}));
    return true;
  }
});

async function handleClaspAction(action, scriptId) {
  try {
    const result = await chrome.storage.local.get(['serverUrl']);
    const serverUrl = result.serverUrl || 'http://localhost:3737';
    
    const response = await fetch(`${serverUrl}/${action}`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({scriptId})
    });
    
    if (!response.ok) throw new Error(await response.text());
    return {success: true, ...(await response.json())};
  } catch (error) {
    if (error.message.includes('Failed to fetch')) {
      throw new Error('Server not running. Start it with: node ~/Documents/nomada-gas-github-extension/server.js');
    }
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({serverUrl: 'http://localhost:3737'});
});
