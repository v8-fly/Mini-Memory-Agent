import fs from "node:fs/promises";
import path from "node:path";

async function listMarkdownFiles(dir: string): Promise<string[]> {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await listMarkdownFiles(full)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      files.push(full);
    }
  }
  return files;
}

async function addPath(paths: Set<string>, targetPath: string): Promise<void> {
  try {
    const stat = await fs.stat(targetPath);
    if (stat.isDirectory()) {
      const markdownFiles = await listMarkdownFiles(targetPath);
      markdownFiles.forEach((p) => paths.add(p));
    } else if (stat.isFile()) {
      paths.add(targetPath);
    }
  } catch {
    // Ignore missing paths
  }
}

export async function discoverMemoryFiles(
  memoryPaths: string[],
  extraPaths: string[]
): Promise<string[]> {
  const paths = new Set<string>();
  for (const p of memoryPaths) {
    await addPath(paths, p);
  }
  for (const p of extraPaths) {
    await addPath(paths, p);
  }
  return Array.from(paths.values());
}
