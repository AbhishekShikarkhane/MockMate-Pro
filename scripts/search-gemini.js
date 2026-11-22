const fs = require('fs');
const path = require('path');

function searchAllFiles(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!['node_modules', '.next', '.git'].includes(entry.name)) {
        searchAllFiles(fullPath);
      }
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      const content = fs.readFileSync(fullPath, 'utf8');
      if (content.includes('/api/gemini') || content.includes('geminiApiKey') || content.includes('generativelanguage')) {
        console.log('File calling/using gemini:', fullPath);
      }
    }
  }
}

searchAllFiles('src');
