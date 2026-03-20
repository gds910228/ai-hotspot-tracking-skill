#!/usr/bin/env node
/**
 * Daily Tech Trends Scanner
 *
 * Scans multiple tech news sources and generates a daily report
 *
 * Usage:
 *   npm run scan                    # Scan all sources
 *   npm run scan -- --theme AI      # Filter by AI theme
 *   npm run scan -- --dry-run       # Test without saving
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load configuration
const configPath = join(__dirname, '../config/sources.json');
const config = JSON.parse(readFileSync(configPath, 'utf-8'));

// Parse command line arguments
const args = process.argv.slice(2);
const themeFilter = args.find(arg => arg.startsWith('--theme='))?.split('=')[1];
const isDryRun = args.includes('--dry-run');

console.log('🔥 Daily Tech Trends Scanner');
console.log('━'.repeat(60));
console.log(`📅 Date: ${new Date().toISOString().split('T')[0]}`);
if (themeFilter) {
  console.log(`🎯 Theme Filter: ${themeFilter}`);
}
if (isDryRun) {
  console.log('🧪 Dry Run Mode (no files will be saved)');
}
console.log('━'.repeat(60));
console.log('');

/**
 * Main scanning function
 */
async function scanTrends() {
  const allTopics = [];
  const enabledSources = config.sources.filter(s => s.enabled);

  console.log(`📡 Scanning ${enabledSources.length} sources...\n`);

  // Note: This is a placeholder implementation
  // In the real implementation, we would use Dev Browser to scan each source
  // For now, we'll create a structure that shows how it would work

  for (const source of enabledSources) {
    console.log(`📰 ${source.name}...`);

    try {
      // Placeholder: In real implementation, use Dev Browser here
      const topics = await scanSource(source);
      allTopics.push(...topics);
      console.log(`   ✅ Found ${topics.length} items\n`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`);
    }
  }

  // Analyze and categorize
  console.log('🤖 Analyzing topics...\n');
  const analyzed = await analyzeTopics(allTopics, themeFilter);

  // Generate report
  console.log('📝 Generating report...\n');
  const report = generateReport(analyzed);

  // Save to Obsidian
  if (!isDryRun) {
    console.log('💾 Saving to Obsidian...\n');
    await saveToObsidian(report);
  }

  // Print summary
  printSummary(analyzed);

  return analyzed;
}

/**
 * Scan a single source
 *
 * @param {Object} source - Source configuration
 * @returns {Promise<Array>} - Array of topics
 */
async function scanSource(source) {
  // Placeholder implementation
  // In real implementation, this would use Dev Browser to:
  // 1. Navigate to source.url
  // 2. Extract elements using source.selector
  // 3. Parse metadata
  // 4. Return structured data

  // For now, return mock data
  return [
    {
      title: `Sample topic from ${source.name}`,
      url: source.url,
      source: source.name,
      language: source.language,
      metadata: {
        points: Math.floor(Math.random() * 500),
        comments: Math.floor(Math.random() * 200)
      }
    }
  ];
}

/**
 * Analyze and categorize topics
 *
 * @param {Array} topics - Raw topics
 * @param {string} themeFilter - Optional theme filter
 * @returns {Promise<Object>} - Analyzed data
 */
async function analyzeTopics(topics, themeFilter) {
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

  // Filter by theme if specified
  if (themeFilter && categorized.byCategory[themeFilter]) {
    categorized.topItems = categorized.byCategory[themeFilter]
      .sort((a, b) => (b.metadata?.points || 0) - (a.metadata?.points || 0))
      .slice(0, config.analysis.topItemsInReport);
  } else {
    categorized.topItems = topics
      .sort((a, b) => (b.metadata?.points || 0) - (a.metadata?.points || 0))
      .slice(0, config.analysis.topItemsInReport);
  }

  return categorized;
}

/**
 * Generate Markdown report
 *
 * @param {Object} analyzed - Analyzed data
 * @returns {string} - Markdown report
 */
function generateReport(analyzed) {
  const date = new Date().toISOString().split('T')[0];
  const totalItems = analyzed.all.length;

  let report = `---
title: ${date} 科技热点
date: ${date}
type: daily_trends
sources: [${config.sources.filter(s => s.enabled).map(s => s.name.toLowerCase().replace(/\s+/g, '')).join(', ')}]
total_items: ${totalItems}
categories: [${Object.keys(analyzed.byCategory).join(', ')}]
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
**来源:** ${topic.source} | **分类:** ${category} | **热度:** ${'⭐'.repeat(Math.min(5, Math.floor((topic.metadata?.points || 0) / 100) + 1))}
**链接:** ${topic.url}
${topic.metadata?.points ? `**数据:** ${topic.metadata.points} points | ${topic.metadata.comments || 0} comments` : ''}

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

  report += `\n## 💡 推文灵感\n\n`;
  report += `基于今日热点，可以创作以下主题的推文：\n`;
  analyzed.topItems.slice(0, 3).forEach((topic, index) => {
    report += `${index + 1}. ${topic.title}\n`;
  });

  report += `\n---\n\n`;
  report += `*本报告由 daily-tech-trends skill 自动生成*\n`;
  report += `*扫描时间: ${new Date().toISOString()}*\n`;

  return report;
}

/**
 * Save report to Obsidian
 *
 * @param {string} report - Markdown report
 */
async function saveToObsidian(report) {
  const date = new Date().toISOString().split('T')[0];
  const savePath = config.obsidian.savePath;
  const fileName = config.obsidian.fileNameFormat.replace('YYYY-MM-DD', date);
  const filePath = join(savePath, fileName);

  // Ensure directory exists
  if (!existsSync(savePath)) {
    mkdirSync(savePath, { recursive: true });
  }

  // Save report
  writeFileSync(filePath, report, 'utf-8');
  console.log(`✅ Report saved to: ${filePath}`);
}

/**
 * Print summary to console
 *
 * @param {Object} analyzed - Analyzed data
 */
function printSummary(analyzed) {
  console.log('━'.repeat(60));
  console.log('📊 Summary');
  console.log('━'.repeat(60));
  console.log(`Total items: ${analyzed.all.length}`);
  console.log(`Top items: ${analyzed.topItems.length}`);
  console.log('');
  console.log('Categories:');
  for (const [category, items] of Object.entries(analyzed.byCategory)) {
    if (items.length > 0) {
      console.log(`  - ${category}: ${items.length}`);
    }
  }
  console.log('');
  console.log('Sources:');
  for (const [source, items] of Object.entries(analyzed.bySource)) {
    console.log(`  - ${source}: ${items.length}`);
  }
  console.log('━'.repeat(60));
  console.log('✅ Scan complete!');
}

// Run the scanner
scanTrends().catch(error => {
  console.error('❌ Error:', error);
  process.exit(1);
});
