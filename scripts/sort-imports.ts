console.log('Script started');
import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const SRC_DIR = './src';
const CONVEX_DIR = './convex';

console.log('Constants defined');

function getAllFiles(dir: string, fileList: string[] = []): string[] {
  console.log('Scanning directory:', dir);
  const files = readdirSync(dir);
  files.forEach((file) => {
    const filePath = join(dir, file);
    if (statSync(filePath).isDirectory()) {
      if (file !== 'node_modules' && file !== '.git' && file !== '_generated') {
        getAllFiles(filePath, fileList);
      }
    } else if (file.endsWith('.ts') || file.endsWith('.tsx')) {
      fileList.push(filePath);
    }
  });
  return fileList;
}

function sortImports(content: string): string {
  const lines = content.split('\n');
  const importLines: { line: string; path: string; isExternal: boolean }[] = [];
  const otherLines: string[] = [];
  let inImport = false;
  let currentImport = '';

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Improved regex to handle various import styles
    const importMatch = line.match(/^import\s+.*from\s+['"](.*)['"]/);
    const sideEffectMatch = line.match(/^import\s+['"](.*)['"]/);
    const multiLineStartMatch = line.match(/^import\s+{/);

    if (inImport || multiLineStartMatch) {
      inImport = true;
      currentImport += (currentImport ? '\n' : '') + line;
      if (line.includes('from')) {
        const pathMatch = line.match(/from\s+['"](.*)['"]/);
        if (pathMatch) {
          const path = pathMatch[1];
          const isExternal = !path.startsWith('@/') && !path.startsWith('.');
          importLines.push({ line: currentImport, path, isExternal });
          inImport = false;
          currentImport = '';
        }
      }
      continue;
    }

    if (importMatch || sideEffectMatch) {
      const path = importMatch ? importMatch[1] : sideEffectMatch![1];
      const isExternal = !path.startsWith('@/') && !path.startsWith('.');
      importLines.push({ line, path, isExternal });
      continue;
    }

    if (line.trim() === '' && importLines.length === 0) continue;
    
    // If we hit a non-import line, we're done with the import section
    if (line.trim() !== '' && !line.startsWith('import')) {
      otherLines.push(...lines.slice(i));
      break;
    }
    
    // Empty lines between imports or comments? 
    // For now, let's just keep going if it's empty or starts with import
  }

  if (importLines.length === 0) return content;

  const external = importLines
    .filter((imp) => imp.isExternal)
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((imp) => imp.line);

  const internal = importLines
    .filter((imp) => !imp.isExternal)
    .sort((a, b) => a.path.localeCompare(b.path))
    .map((imp) => imp.line);

  let result = '';
  if (external.length > 0) result += external.join('\n') + '\n';
  if (external.length > 0 && internal.length > 0) result += '\n';
  if (internal.length > 0) result += internal.join('\n') + '\n';
  
  while (otherLines.length > 0 && otherLines[0].trim() === '') otherLines.shift();
  if (otherLines.length > 0) result += '\n' + otherLines.join('\n');

  return result;
}

try {
  console.log('Starting file scan...');
  const files = [...getAllFiles(SRC_DIR), ...getAllFiles(CONVEX_DIR)];
  console.log(`Found ${files.length} files.`);

  files.forEach((file) => {
    const content = readFileSync(file, 'utf8');
    const sorted = sortImports(content);
    if (content !== sorted) {
      console.log(`Sorting ${file}`);
      writeFileSync(file, sorted);
    }
  });
} catch (e) {
  console.error(e);
}
