const http = require('http');
const {exec} = require('child_process');
const path = require('path');
const os = require('os');

const PORT = 3737;
const PROJECTS = {
  '1bCf1zBLvLVeGjNY_OEOQBCLqh5_acY9FSjQwDxwtm8o3IjFyJBNZtSug': {
    name: 'EMAIL-COMMAND-CENTER',
    path: path.join(os.homedir(), 'Documents', 'EMAIL-COMMAND-CENTER-GMAIL-SIDEBAR-ADD-ON')
  },
  '1nBM2Z5xJu7vCpzs8MIXZ_KK2BdGUKfvQ9XiOMYxCssiyi8A_tekqQomG': {
    name: 'Duetto Daily Revenue Analysis',
    path: path.join(os.homedir(), 'Documents', 'DUETTO-DAILY-REVENUE-ANALYSIS')
  }
};

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') { res.writeHead(200); res.end(); return; }
  
  if (req.url === '/health' && req.method === 'GET') {
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({status: 'ok', projects: Object.entries(PROJECTS).map(([id, c]) => ({name: c.name, path: c.path}))}));
    return;
  }
  
  if (req.url === '/push' && req.method === 'POST') {
    handlePush(req, res);
    return;
  }
  
  if (req.url === '/pull' && req.method === 'POST') {
    handlePull(req, res);
    return;
  }
  
  res.writeHead(404);
  res.end('Not found');
});

async function handlePush(req, res) {
  try {
    const body = await getBody(req);
    const {scriptId} = JSON.parse(body);
    const project = PROJECTS[scriptId];
    if (!project) throw new Error('Unknown project');
    
    console.log(`Pushing ${project.name}...`);
    await executeCommand('clasp pull', project.path);
    const status = await executeCommand('git status --porcelain', project.path);
    if (!status.trim()) throw new Error('No changes');
    
    await executeCommand('git add .', project.path);
    const date = new Date().toISOString().split('T')[0];
    await executeCommand(`git commit -m "Updated ${project.name} - ${date}"`, project.path);
    await executeCommand('git push origin main', project.path);
    
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({success: true}));
  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
}

async function handlePull(req, res) {
  try {
    const body = await getBody(req);
    const {scriptId} = JSON.parse(body);
    const project = PROJECTS[scriptId];
    if (!project) throw new Error('Unknown project');
    
    console.log(`Pulling ${project.name}...`);
    await executeCommand('git pull origin main', project.path);
    await executeCommand('clasp push', project.path);
    
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({success: true}));
  } catch (error) {
    res.writeHead(500);
    res.end(error.message);
  }
}

function executeCommand(cmd, cwd) {
  return new Promise((resolve, reject) => {
    exec(cmd, {cwd}, (error, stdout, stderr) => {
      if (error) reject(new Error(`${error.message}\n${stderr}`));
      else resolve(stdout);
    });
  });
}

function getBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => resolve(body));
  });
}

server.listen(PORT, 'localhost', () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║  Nomada Apps Script GitHub Sync Server                     ║
║  Running on http://localhost:${PORT}                          ║
╚════════════════════════════════════════════════════════════╝
  `);
  Object.entries(PROJECTS).forEach(([_, c]) => console.log(`  - ${c.name}`));
  console.log('');
});

process.on('SIGINT', () => {
  console.log('\nShutting down...\n');
  server.close(() => process.exit(0));
});
