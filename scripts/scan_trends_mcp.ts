#!/usr/bin/env node
/**
 * Daily Tech Trends Scanner - Chrome DevTools MCP Version
 *
 * Uses Chrome DevTools MCP instead of Dev Browser for better stability
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configuration
const configPath = join(__dirname, '../config/sources.json');
const config = JSON.parse(readFileSync(configPath, 'utf-8'));

// Parse arguments
const args = process.argv.slice(2);
const themeFilter = args.find(arg => arg.startsWith('--theme='))?.split('=')[1];
const isDryRun = args.includes('--dry-run');

console.log('🔥 Daily Tech Trends Scanner (Chrome DevTools MCP)');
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
  console.log('📡 Scanning sources using Chrome DevTools MCP...\n');

  // Scan all sources
  const allTopics = await scanAllSources();

  // Analyze
  const analyzed = analyzeTopics(allTopics, themeFilter);

  // Generate report
  const report = generateReport(analyzed);

  // Save
  if (!isDryRun) {
    await saveToObsidian(report, analyzed);
  }

  // Print summary
  printSummary(analyzed);
}

/**
 * Scan all enabled sources using simple HTTP fetch
 * (Chrome DevTools MCP will be used by Claude when needed)
 */
async function scanAllSources() {
  const allTopics = [];
  const enabledSources = config.sources.filter(s => s.enabled);

  console.log(`📡 Scanning ${enabledSources.length} sources...\n`);

  // For now, use API-based sources that don't require browser automation
  for (const source of enabledSources) {
    console.log(`📰 ${source.name}...`);
    try {
      let topics = [];

      // Use different strategies based on source
      if (source.name === 'Hacker News') {
        topics = await scanHackerNews();
      } else if (source.name === 'GitHub Trending') {
        topics = await scanGitHubTrending();
      } else {
        console.log(`   ⚠️  Skipped (requires browser automation)`);
        continue;
      }

      allTopics.push(...topics);
      console.log(`   ✅ Found ${topics.length} items\n`);
    } catch (error) {
      console.log(`   ❌ Error: ${error.message}\n`);
    }
  }

  return allTopics;
}

/**
 * Scan Hacker News using API
 */
async function scanHackerNews() {
  try {
    // Get top stories
    const topStoriesRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json');
    const topStories = await topStoriesRes.json();

    // Get first 10 stories
    const stories = [];
    for (let i = 0; i < Math.min(10, topStories.length); i++) {
      const storyRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${topStories[i]}.json`);
      const story = await storyRes.json();

      if (story && story.title) {
        stories.push({
          title: story.title,
          url: story.url || `https://news.ycombinator.com/item?id=${story.id}`,
          source: 'Hacker News',
          language: 'en',
          score: story.score || 0,
          comments: story.descendants || 0
        });
      }
    }

    return stories;
  } catch (error) {
    throw new Error(`Failed to scan Hacker News: ${error.message}`);
  }
}

/**
 * Scan GitHub Trending using scraping
 */
async function scanGitHubTrending() {
  try {
    const response = await fetch('https://github.com/trending');
    const html = await response.text();

    // Simple regex parsing (not ideal but works for now)
    const repos = [];
    const repoRegex = /<h2[^>]*>[\s\S]*?<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<\/h2>/g;

    let match;
    let count = 0;
    while ((match = repoRegex.exec(html)) !== null && count < 10) {
      const url = 'https://github.com' + match[1].trim();
      const title = match[2].replace(/<[^>]*>/g, '').trim().replace(/\s+/g, ' ');

      if (title && url) {
        repos.push({
          title: title,
          url: url,
          source: 'GitHub Trending',
          language: 'en'
        });
        count++;
      }
    }

    return repos;
  } catch (error) {
    throw new Error(`Failed to scan GitHub Trending: ${error.message}`);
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

  // Filter by theme if specified
  if (themeFilter && categorized.byCategory[themeFilter]) {
    categorized.topItems = categorized.byCategory[themeFilter].slice(0, 10);
  } else {
    categorized.topItems = topics.slice(0, 10);
  }

  return categorized;
}

/**
 * Generate report
 */
function generateReport(analyzed) {
  const date = new Date().toISOString().split('T')[0];
  const topics = analyzed.topItems;

  let report = `---
title: ${date} 科技热点
date: ${date}
type: daily_trends
total_items: ${analyzed.all.length}
sources: ${Object.keys(analyzed.bySource).join(', ')}
---

# ${date} 科技热点

> 今日共扫描 ${Object.keys(analyzed.bySource).length} 个信息源，发现 ${analyzed.all.length} 条热点

## 🔥 Top ${topics.length} 热点

`;

  topics.forEach((topic, i) => {
    // Determine categories
    const categories = [];
    for (const [category, items] of Object.entries(analyzed.byCategory)) {
      if (items.some(item => item.url === topic.url)) {
        categories.push(category);
      }
    }

    report += `### ${i + 1}. ${topic.title}
**来源:** ${topic.source} | **分类:** ${categories.join(', ') || '未分类'}
**链接:** ${topic.url}
${topic.score ? `**热度:** ${topic.score} points` : ''}
${topic.comments ? ` | ${topic.comments} comments` : ''}

`;
  });

  // Add category statistics
  report += `\n## 📊 分类统计\n\n`;
  for (const [category, items] of Object.entries(analyzed.byCategory)) {
    if (items.length > 0) {
      report += `- ${category}: ${items.length} 条\n`;
    }
  }

  // Add source statistics
  report += `\n## 📰 信息源统计\n\n`;
  for (const [source, items] of Object.entries(analyzed.bySource)) {
    report += `- ${source}: ${items.length} 条\n`;
  }

  report += `\n---\n\n*本报告由 daily-tech-trends skill 自动生成*\n`;
  report += `*扫描时间: ${new Date().toISOString()}*\n`;

  return report;
}

/**
 * Save to Obsidian
 */
async function saveToObsidian(report, analyzed) {
  const date = new Date().toISOString().split('T')[0];
  const fileName = `${date}_科技热点.md`;
  const savePath = config.obsidian.savePath;

  // Ensure directory exists
  if (!existsSync(savePath)) {
    mkdirSync(savePath, { recursive: true });
  }

  const filePath = join(savePath, fileName);
  writeFileSync(filePath, report, 'utf-8');

  console.log(`\n✅ Report saved to: ${filePath}\n`);
}

/**
 * Print summary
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
  console.log('');
}

// Run
main().catch(error => {
  console.error('❌ Fatal error:', error.message);
  process.exit(1);
});
