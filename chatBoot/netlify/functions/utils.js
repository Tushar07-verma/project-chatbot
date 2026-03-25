const fs = require('fs');
const path = require('path');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const JWT_SECRET = 'chatboot_secure_key_123';

// Consistent SHA256 Hashing to match Python server
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

function getDataFilePath(file) {
  // Try different possible paths for Netlify environment
  const paths = [
    path.join(process.cwd(), 'data', file),
    path.join(__dirname, '../../data', file),
    path.join('/var/task/data', file)
  ];
  
  for (let p of paths) {
    if (fs.existsSync(p)) return p;
  }
  return paths[0]; 
}

function getTmpFilePath(file) {
  return path.join('/tmp', file);
}

function readData(file) {
  const tmpPath = getTmpFilePath(file);
  const repoPath = getDataFilePath(file);
  
  // Always check /tmp first (where Netlify can write)
  if (fs.existsSync(tmpPath)) {
    try {
      return JSON.parse(fs.readFileSync(tmpPath, 'utf8'));
    } catch (e) {}
  }
  
  // Fallback to the bundled JSON files
  if (fs.existsSync(repoPath)) {
    try {
      return JSON.parse(fs.readFileSync(repoPath, 'utf8'));
    } catch (e) {}
  }
  
  return [];
}

function writeData(file, data) {
  const content = JSON.stringify(data, null, 2);
  const tmpPath = getTmpFilePath(file);
  
  // On Netlify, standard file system is READ-ONLY. 
  // We MUST write to /tmp for any persistence within the Lambda lifecycle.
  try {
    if (!fs.existsSync('/tmp')) fs.mkdirSync('/tmp');
    fs.writeFileSync(tmpPath, content);
  } catch(e) {
    console.error("Write failed:", e);
  }
}

function verifyToken(authHeader) {
  if (!authHeader) return null;
  const token = authHeader.split(' ')[1];
  if (!token) return null;
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (e) {
    return null;
  }
}

function generateToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { readData, writeData, verifyToken, generateToken, hashPassword };
