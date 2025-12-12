import fs from 'node:fs/promises';
import path from 'node:path';
import pngToIco from 'png-to-ico';

const root = path.resolve(process.cwd());
const iconsDir = path.join(root, 'src-tauri', 'icons');
const pngPath = path.join(iconsDir, 'icon.png');
const icoPath = path.join(iconsDir, 'icon.ico');

try {
  const data = await fs.readFile(pngPath);
  const buf = await pngToIco(data);
  await fs.writeFile(icoPath, buf);
  console.log(`Generated ${path.relative(root, icoPath)}`);
} catch (err) {
  console.error('Failed to generate icon.ico from icon.png:', err.message || err);
  process.exit(1);
}
