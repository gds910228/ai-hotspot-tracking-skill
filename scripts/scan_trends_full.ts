#!/usr/bin/env node
/**
 * Daily Tech Trends Scanner - Full Implementation with Dev Browser
 *
 * This script uses Dev Browser to scan multiple tech news sources
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const configPath = join(__dirname, '../config/sources.json');
const config = JSON.parse(readFileSync(configPath, 'utf-8'));

// Parse arguments
const args = process.argv.slice(2);
const themeFilter = args.find(arg => arg.startsWith('--theme='))?.split('=')[1];
const isDryRun = args.includes('--dry-run');

console.log('🔥 Daily Tech Trends Scanner');
console.log('━'.repeat(60));
console.log(`📅 Date: ${new Date().toISOString().split('T')[0]}`);
if (themeFilter) console.log(`🎯 Theme Filter: ${themeFilter}`);
if (isDryRun) console.log('🧪 Dry Run Mode');
console.log('━'.repeat(60));
console.log('');

/**
 * Main function
 */
async function main() {
  // Check if Dev Browser server is running
  console.log('🔍 Checking Dev Browser server...');
  const serverRunning = await checkDevBrowserServer();

  if (!serverRunning) {
    console.log('⚠️  Dev Browser server not running');
    console.log('💡 Please start it first:');
    console.log('   cd ~/.claude/skills/dev-browser/skills/dev-browser');
    console.log('   npm run start-server &');
    console.log('');
    process.exit(1);
  }

  console.log('✅ Dev Browser server is running\n');

  // Scan all sources
  const allTopics = await scanAllSources();

  // Analyze
  const analyzed = analyzeTopics(allTopics, themeFilter);

  // Generate report
  const report = generateReport(analyzed);

  // Save
  if (!isDryRun) {
    await saveToObsidian(report);
  }

  // Print summary
  printSummary(analyzed);
}

/**
 * Check if Dev Browser server is running
 */
async function checkDevBrowserServer() {
  try {
    const response = await fetch('http://localhost:9222');
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Scan all enabled sources
 */
async function scanAllSources() {
  const allTopics = [];
  const enabledSources = config.sources.filter(s => s.enabled);

  console.log(`📡 Scanning ${enabledSources.length} sources...\n`);

  for (const source of enabledSources) {
    console.log(`📰 ${source.name}...`);
    try {
      const topics = await scanSourceWithDevBrowser(source);
      allTopics.push(...topics);
      console.log(`   ✅ Found ${topics.length} items\n`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`);
    }
  }

  return allTopics;
}

/**
 * Scan a single source using Dev Browser
 */
async function scanSourceWithDevBrowser(source) {
  // Create a temporary TypeScript file to run with Dev Browser
  const scriptContent = `
import { connect, waitForPageLoad } from "@/client.js";

(async () => {
  const client = await connect();
  const page = await client.page("${source.name.toLowerCase().replace(/\s+/g, '-')}");

  try {
    await page.goto("${source.url}");
    await waitForPageLoad(page);
    await page.waitForTimeout(2000);

    const items = await page.$$eval('${source.selector}', (elements) => {
      return elements.slice(0, ${source.limit}).map(el => ({
        title: el.textContent?.trim() || '',
        url: el.href || el.getAttribute('href') || ''
      }));
    });

    // Filter out empty items
    const validItems = items.filter(item => item.title && item.url);

    // Fix relative URLs
    const baseUrl = "${source.url}";
    const fixedItems = validItems.map(item => ({
      ...item,
      url: item.url.startsWith('http') ? item.url : new URL(item.url, baseUrl).href,
      source: "${source.name}",
      language: "${source.language}"
    }));

    console.log(JSON.stringify(fixedItems));

    await client.disconnect();
  } catch (error) {
    console.error(JSON.stringify({ error: error.message }));
    await client.disconnect();
    process.exit(1);
  }
})();
`;

  // Write temporary script
  const tmpScriptPath = join(__dirname, '../tmp', `scan_${source.name.replace(/\s+/g, '_')}.ts`);
  const tmpDir = dirname(tmpScriptPath);
  if (!existsSync(tmpDir)) {
    mkdirSync(tmpDir, { recursive: true });
  }
  writeFileSync(tmpScriptPath, scriptContent);

  // Execute with Dev Browser
  try {
    const devBrowserPath = join(process.env.HOME || process.env.USERPROFILE, '.claude/skills/dev-browser/skills/dev-browser');
    const output = execSync(`cd "${devBrowserPath}" && npx tsx "${tmpScriptPath}"`, {
      encoding: 'utf-8',
      timeout: 30000
    });

    // Parse output
    const lines = output.trim().split('\n');
    const jsonLine = lines.find(line => line.startsWith('['));
    if (jsonLine) {
      return JSON.parse(jsonLine);
    }
    return [];
  } catch (error) {
    throw new Error(`Failed to scan ${source.name}: ${error.message}`);
  }
}

/**
 * Analyze topics
 */
function analyzeTopics(topics, themeFilter) {
  const categorized = {
    all: topics,
    byCategory: {},
    bySource: {},
    topItems: []
  };

  // Categorize by theme
  for (const [category, keywords] of Object.entries(config.themes)) {
    categorized.byCategory[category] = topics.filter(topic => {
      const text = (topic.title + ' ' + topic.url).toLowerCase();
      return keywords.some(keyword => text.includes(keyword.toLowerCase()));
    });
  }

  // Categorize by source
  for (const topic of topics) {
    if (!categorized.bySource[topic.source]) {
      categorized.bySource[topic.source] = [];
    }
    categorized.bySource[topic.source].push(topic);
  }

  // Select top items
  if (themeFilter && categorized.byCategory[themeFilter]) {
    categorized.topItems = categorized.byCategory[themeFilter].slice(0, config.analysis.topItemsInReport);
  } else {
    categorized.topItems = topics.slice(0, config.analysis.topItemsInReport);
  }

  return categorized;
}

/**
 * Generate report
 */
function generateReport(analyzed) {
  const date = new Date().toISOString().split('T')[0];
  const totalItems = analyzed.all.length;

  let report = `---
title: ${date} 科技热点
date: ${date}
type: daily_trends
total_items: ${totalItems}
---

# ${date} 科技热点

> 今日共扫描 ${config.sources.filter(s => s.enabled).length} 个信息源，发现 ${totalItems} 条热点

## 🔥 Top ${analyzed.topItems.length} 热点

`;

  analyzed.topItems.forEach((topic, index) => {
    const category = Object.entries(analyzed.byCategory).find(([_, items]) =>
      items.includes(topic)
    )?.[0] || 'Other';

    report += `### ${index + 1}. ${topic.title}
**来源:** ${topic.source} | **分类:** ${category}
**链接:** ${topic.url}

`;
  });

  report += `\n## 📊 分类统计\n\n`;
  for (const [category, items] of Object.entries(analyzed.byCategory)) {
    if (items.length > 0) {
      report += `- ${category}: ${items.length} 条\n`;
    }
  }

  report += `\n## 📰 来源统计\n\n`;
  for (const [source, items] of Object.entries(analyzed.bySource)) {
    report += `- ${source}: ${items.length} 条\n`;
  }

  report += `\n---\n\n*本报告由 daily-tech-trends skill 自动生成*\n`;

  return report;
}

/**
 * Save to Obsidian
 */
async function saveToObsidian(report) {
  const date = new Date().toISOString().split('T')[0];
  const savePath = config.obsidian.savePath;
  const fileName = config.obsidian.fileNameFormat.replace('YYYY-MM-DD', date);
  const filePath = join(savePath, fileName);

  if (!existsSync(savePath)) {
    mkdirSync(savePath, { recursive: true });
  }

  writeFileSync(filePath, report, 'utf-8');
  console.log(`\n✅ Report saved to: ${filePath}`);
}

/**
 * Print summary
 */
function printSummary(analyzed) {
  console.log('\n' + '━'.repeat(60));
  console.log('📊 Summary');
  console.log('━'.repeat(60));
  console.log(`Total items: ${analyzed.all.length}`);
  console.log(`Top items: ${analyzed.topItems.length}`);
  console.log('\nCategories:');
  for (const [category, items] of Object.entries(analyzed.byCategory)) {
    if (items.length > 0) {
      console.log(`  - ${category}: ${items.length}`);
    }
  }
  console.log('\nSources:');
  for (const [source, items] of Object.entries(analyzed.bySource)) {
    console.log(`  - ${source}: ${items.length}`);
  }
  console.log('━'.repeat(60));
  console.log('✅ Scan complete!');
}

// Run
main().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
