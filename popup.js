checkServerStatus();
setInterval(checkServerStatus, 3000);

document.getElementById('copyCommand').addEventListener('click', () => {
  navigator.clipboard.writeText('node ~/Documents/nomada-gas-github-extension/server.js');
  document.getElementById('copyCommand').textContent = '✓ Copied!';
  setTimeout(() => document.getElementById('copyCommand').textContent = 'Copy Command', 2000);
});

async function checkServerStatus() {
  try {
    const response = await fetch('http://localhost:3737/health', {signal: AbortSignal.timeout(2000)});
    if (response.ok) {
      document.getElementById('serverStatus').className = 'status running';
      document.getElementById('serverStatus').innerHTML = '✓ Server running on http://localhost:3737';
    } else {
      throw new Error();
    }
  } catch {
    document.getElementById('serverStatus').className = 'status stopped';
    document.getElementById('serverStatus').innerHTML = '⚠️ Server not running';
  }
}
