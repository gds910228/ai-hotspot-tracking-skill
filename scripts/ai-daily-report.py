#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
AI Daily Report - 多源热度版
实时获取AI行业热点，智能评分排序，翻译成中文，发送到飞书
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

import requests
import feedparser
from datetime import datetime, timedelta
from typing import List, Dict
import re
import json
import os

# 获取脚本目录
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
CONFIG_DIR = os.path.join(os.path.dirname(SCRIPT_DIR), 'config')

REPORT_DATE = datetime.now().strftime("%Y-%m-%d")
REPORT_DATETIME = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

# 智谱API配置（从环境变量或配置文件读取）
ZHIPU_API_KEY = os.environ.get('ZHIPU_API_KEY', '')
ZHIPU_API_URL = "https://open.bigmodel.cn/api/paas/v4/chat/completions"

# 如果环境变量没有，尝试从配置文件读取
if not ZHIPU_API_KEY:
    try:
        config_file = os.path.join(CONFIG_DIR, 'zhipu.json')
        if os.path.exists(config_file):
            with open(config_file, 'r', encoding='utf-8') as f:
                config = json.load(f)
                ZHIPU_API_KEY = config.get('api_key', '')
    except:
        pass

def translate_with_zhipu(text: str) -> str:
    """使用智谱API翻译"""
    if not text or not ZHIPU_API_KEY:
        return text

    # 如果已有中文，直接返回
    if re.search(r'[\u4e00-\u9fff]', text):
        return text

    try:
        headers = {
            "Authorization": f"Bearer {ZHIPU_API_KEY}",
            "Content-Type": "application/json"
        }

        data = {
            "model": "glm-4-air",
            "messages": [
                {
                    "role": "user",
                    "content": f"请将以下英文翻译成中文，只返回翻译结果：\n\n{text}"
                }
            ],
            "temperature": 0.1,
            "max_tokens": 500
        }

        response = requests.post(ZHIPU_API_URL, headers=headers, json=data, timeout=20)

        if response.status_code == 200:
            result = response.json()
            translated = result.get('choices', [{}])[0].get('message', {}).get('content', '').strip()
            translated = translated.strip('"\'`')

            if translated and re.search(r'[\u4e00-\u9fff]', translated):
                return translated
    except:
        pass

    return text

def calculate_hot_score(item: Dict) -> int:
    """计算热度分数"""
    score = 0

    title = item.get('title', '').lower()
    summary = item.get('summary', '').lower()
    content = title + ' ' + summary

    # 1. 时间新鲜度（60分）
    try:
        pub_time = datetime.strptime(item['published'], "%Y-%m-%d %H:%M")
        hours_ago = (datetime.now() - pub_time).total_seconds() / 3600
        if hours_ago < 6:
            score += 60
        elif hours_ago < 24:
            score += 40
        elif hours_ago < 48:
            score += 20
        elif hours_ago < 72:
            score += 10
    except:
        score += 30  # 无时间信息给中等分

    # 2. 关键词匹配（40分）
    hot_keywords = ['release', 'launch', 'announc', 'breakthrough',
                    'nvidia', 'meta', 'openai', 'google', '发布', '突破', '融资',
                    'gpt', 'model', 'claude', 'gemini', 'llama']
    keyword_count = sum(1 for kw in hot_keywords if kw in content)
    score += min(keyword_count * 8, 40)

    # 3. 来源权威性（25分）
    source_weights = {
        'Hacker News': 25,
        '36Kr': 25,
        'GitHub Trending': 20,
        'TechCrunch': 15,
        'The Verge': 15,
        'Arxiv': 5
    }
    score += source_weights.get(item.get('source', ''), 10)

    return min(score, 100)

def fetch_hacker_news(limit: int = 10) -> List[Dict]:
    """从Hacker News获取最新AI新闻（72小时内）"""
    print("🤖 获取 Hacker News...")
    news = []

    try:
        url = "https://hacker-news.firebaseio.com/v0/newstories.json"
        response = requests.get(url, timeout=10)
        story_ids = response.json()[:50]

        for story_id in story_ids:
            if len(news) >= limit:
                break

            story_url = f"https://hacker-news.firebaseio.com/v0/item/{story_id}.json"
            story_response = requests.get(story_url, timeout=5)
            story = story_response.json()

            # 筛选时间（72小时内）
            if story.get('time'):
                story_time = datetime.fromtimestamp(story['time'])
                hours_ago = (datetime.now() - story_time).total_seconds() / 3600

                if hours_ago > 72:
                    continue

            # 检查是否AI相关
            title = story.get('title', '').lower()
            url = story.get('url', '')

            ai_keywords = ['ai', 'artificial intelligence', 'machine learning', 'deep learning',
                          'gpt', 'llm', 'chatgpt', 'openai', 'anthropic', 'claude',
                          'neural', 'model', 'training', 'inference', '人工智能', '机器学习']

            if any(keyword in title for keyword in ai_keywords):
                time_str = story_time.strftime("%Y-%m-%d %H:%M") if story.get('time') else ''

                news.append({
                    'title': story.get('title', ''),
                    'source': 'Hacker News',
                    'category': '技术社区',
                    'published': time_str,
                    'summary': story.get('text', '')[:200] if story.get('text') else f"来自Hacker News技术讨论，{story.get('descendants', 0)}条评论",
                    'authors': '',
                    'url': url if url else f"https://news.ycombinator.com/item?id={story_id}"
                })

        print(f"   ✅ 获取到 {len(news)} 条AI相关新闻")
    except Exception as e:
        print(f"   ❌ 失败: {e}")

    return news

def fetch_github_trending(limit: int = 8) -> List[Dict]:
    """从GitHub获取AI热门项目（按更新时间）"""
    print("🐙 获取 GitHub Trending（按更新时间）...")
    repos = []

    try:
        date_week_ago = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
        url = f'https://api.github.com/search/repositories?q=language:python+pushed:>{date_week_ago}&sort=updated&order=desc&per_page=50'

        headers = {
            'User-Agent': 'AI-Daily-Report',
            'Accept': 'application/vnd.github.v3+json'
        }

        response = requests.get(url, headers=headers, timeout=20)

        if response.status_code == 200:
            data = response.json()

            ai_keywords = ['ai', 'gpt', 'llm', 'machine learning', 'neural', 'deep learning',
                          'chatbot', 'agent', 'openai', 'anthropic', 'transformer',
                          'diffusion', 'vision', 'nlp', '语音', '图像']

            for item in data.get('items', []):
                if len(repos) >= limit:
                    break

                if not item or 'owner' not in item or 'name' not in item:
                    continue

                desc = (item.get('description') or '').lower()
                name = item['name'].lower()

                is_ai_related = any(keyword in desc or keyword in name for keyword in ai_keywords)
                stars = item.get('stargazers_count', 0)

                try:
                    updated_at = datetime.strptime(item['updated_at'], "%Y-%m-%dT%H:%M:%SZ")
                    hours_ago = int((datetime.now() - updated_at).total_seconds() / 3600)
                except:
                    continue

                if is_ai_related or stars > 5000:
                    repos.append({
                        'title': f"{item['owner']['login']}/{item['name']} - {item.get('description', 'AI项目')[:50]}",
                        'source': 'GitHub Trending',
                        'category': '开源项目',
                        'published': updated_at.strftime("%Y-%m-%d %H:%M"),
                        'summary': f"⭐ {stars} stars | 更新于 {hours_ago}小时前 | Language: {item.get('language', 'Unknown')}",
                        'authors': item['owner']['login'],
                        'url': item['html_url']
                    })

            print(f"   ✅ 获取到 {len(repos)} 个AI项目（最近更新）")
        else:
            print(f"   ⚠️  API错误: {response.status_code}")
    except Exception as e:
        print(f"   ❌ 失败: {e}")

    return repos

def fetch_36kr_ai(limit: int = 5) -> List[Dict]:
    """从36Kr获取AI新闻"""
    print("📱 获取 36Kr AI...")
    news = []

    try:
        url = 'https://36kr.com/api/news-web/feeds/news?query=AI'
        headers = {
            'User-Agent': 'Mozilla/5.0',
            'Accept': 'application/json'
        }

        response = requests.get(url, headers=headers, timeout=20)

        if response.status_code == 200:
            data = response.json()

            if 'data' in data and 'items' in data['data']:
                for article in data['data']['items'][:limit]:
                    title = article.get('title', '')
                    published_time = article.get('published_at', '')

                    if not title:
                        continue

                    if published_time:
                        try:
                            pub_time = datetime.fromisoformat(published_time.replace('Z', '+00:00'))
                            if (datetime.now() - pub_time).total_seconds() > 72*3600:
                                continue
                            published_str = pub_time.strftime("%Y-%m-%d %H:%M")
                        except:
                            published_str = published_time[:16]
                    else:
                        published_str = ''

                    summary = article.get('summary', article.get('description', ''))[:200]
                    article_url = article.get('url', article.get('article_url', ''))

                    news.append({
                        'title': title,
                        'source': '36Kr',
                        'category': 'AI资讯',
                        'published': published_str,
                        'summary': summary,
                        'authors': article.get('author_name', ''),
                        'url': article_url
                    })

                print(f"   ✅ 获取到 {len(news)} 条")
            else:
                print(f"   ⚠️  API返回格式变化")
        else:
            print(f"   ⚠️  HTTP {response.status_code}")
    except Exception as e:
        print(f"   ❌ 失败: {e}")

    return news

def fetch_arxiv_papers(limit: int = 5) -> List[Dict]:
    """从Arxiv获取论文"""
    print("📚 获取 Arxiv 论文...")
    papers = []

    try:
        url = 'http://export.arxiv.org/api/query?'
        params = {
            'search_query': 'cat:cs.AI',
            'start': 0,
            'max_results': limit,
            'sortBy': 'submittedDate',
            'sortOrder': 'descending'
        }

        response = requests.get(url, params=params, timeout=20)
        feed = feedparser.parse(response.content)

        for entry in feed.entries[:limit]:
            authors = ', '.join([a.name for a in entry.authors[:2]]) + ' 等'
            summary = re.sub(r'\s+', ' ', entry.summary).strip()[:300]

            papers.append({
                'title': entry.title,
                'source': 'Arxiv',
                'category': '学术论文',
                'published': datetime(*entry.published_parsed[:6]).strftime("%Y-%m-%d %H:%M"),
                'summary': summary,
                'authors': authors,
                'url': entry.id
            })

        print(f"   ✅ 获取到 {len(papers)} 篇")
    except Exception as e:
        print(f"   ❌ {e}")

    return papers

def fetch_techcrunch_ai(limit: int = 5) -> List[Dict]:
    """从TechCrunch获取AI新闻"""
    print("📰 获取 TechCrunch AI 新闻...")
    news = []

    try:
        url = 'https://techcrunch.com/category/artificial-intelligence/feed/'
        feed = feedparser.parse(url)

        for entry in feed.entries:
            if len(news) >= limit:
                break

            pub_time = datetime(*entry.published_parsed[:6])
            if (datetime.now() - pub_time).total_seconds() > 48*3600:
                continue

            summary = re.sub(r'<[^>]+>', '', entry.get('description', ''))
            summary = re.sub(r'\s+', ' ', summary).strip()[:300]

            news.append({
                'title': entry.title,
                'source': 'TechCrunch',
                'category': '科技新闻',
                'published': pub_time.strftime("%Y-%m-%d %H:%M"),
                'summary': summary,
                'authors': entry.get('author', ''),
                'url': entry.link
            })

        print(f"   ✅ 获取到 {len(news)} 条")
    except Exception as e:
        print(f"   ❌ 失败: {e}")

    return news

def fetch_the_verge_ai(limit: int = 5) -> List[Dict]:
    """从The Verge获取AI新闻"""
    print("📱 获取 The Verge AI 新闻...")
    news = []

    try:
        url = 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml'
        feed = feedparser.parse(url)

        for entry in feed.entries:
            if len(news) >= limit:
                break

            pub_time = datetime(*entry.published_parsed[:6])
            if (datetime.now() - pub_time).total_seconds() > 48*3600:
                continue

            summary = re.sub(r'<[^>]+>', '', entry.get('description', ''))
            summary = re.sub(r'\s+', ' ', summary).strip()[:300]

            news.append({
                'title': entry.title,
                'source': 'The Verge',
                'category': '科技新闻',
                'published': pub_time.strftime("%Y-%m-%d %H:%M"),
                'summary': summary,
                'authors': entry.get('author', ''),
                'url': entry.link
            })

        print(f"   ✅ 获取到 {len(news)} 条")
    except Exception as e:
        print(f"   ❌ 失败: {e}")

    return news

def process_news(news_items: List[Dict]) -> List[Dict]:
    """翻译并评分"""
    print(f"\n🔤 正在翻译并评分（共 {len(news_items)} 条）...")

    processed = []
    for idx, item in enumerate(news_items, 1):
        if idx <= 5 or idx % 5 == 0:
            print(f"   ⏳ [{idx}/{len(news_items)}] {item.get('source', '')}: {item.get('title', '')[:30]}...")

        # 翻译标题
        title_cn = translate_with_zhipu(item.get('title', ''))

        # 翻译摘要
        summary_cn = translate_with_zhipu(item.get('summary', '')[:200])

        # 计算热度
        hot_score = calculate_hot_score(item)

        # 热度标签
        if hot_score >= 80:
            reason = "🔥 爆款"
        elif hot_score >= 65:
            reason = "⭐ 热门"
        elif hot_score >= 50:
            reason = "📈 关注"
        else:
            reason = "📄 资讯"

        processed.append({
            **item,
            'title_cn': title_cn,
            'summary_cn': summary_cn,
            'hot_score': hot_score,
            'reason': reason
        })

    print(f"   ✅ 处理完成")
    return processed

def format_report(news_items: List[Dict]) -> str:
    """格式化报告（只输出Top 15）"""
    sorted_news = sorted(news_items, key=lambda x: x.get('hot_score', 0), reverse=True)[:15]

    report = f"""📅 AI日报 - {REPORT_DATE}
═══════════════════════════════════════════════════════════

🤖 AI行业热点 - Top 15（多源热度排名）
───────────────────────────────────────────────────────────
"""

    for idx, item in enumerate(sorted_news, 1):
        report += f"\n{idx}. **{item.get('title_cn', item.get('title', ''))}**\n"
        report += f"   来源: {item.get('source', '')} | "
        report += f"分类: {item.get('category', '')} | "
        report += f"热度: ⭐ {item.get('hot_score', 0)}/100 {item.get('reason', '')}\n"
        report += f"   时间: {item.get('published', '')}\n"

        if item.get('authors'):
            report += f"   作者: {item['authors']}\n"

        if item.get('summary_cn'):
            summary = item['summary_cn']
            if len(summary) > 120:
                summary = summary[:120] + '...'
            report += f"   摘要: {summary}\n"

        if item.get('url'):
            report += f"   链接: {item['url']}\n"
        report += "\n"

    # 数据源统计
    source_count = {}
    for item in news_items:
        source = item.get('source', '')
        source_count[source] = source_count.get(source, 0) + 1

    avg_score = sum(item.get('hot_score', 0) for item in sorted_news) // max(len(sorted_news), 1)
    max_score = sorted_news[0].get('hot_score', 0) if sorted_news else 0

    report += f"""📊 今日数据统计
───────────────────────────────────────────────────────────
"""
    for source, count in sorted(source_count.items(), key=lambda x: x[1], reverse=True):
        report += f"  • {source}: {count} 条\n"

    report += f"""
平均热度: ⭐ {avg_score}/100
最高热度: ⭐ {max_score}/100
生成时间: {REPORT_DATETIME}

═══════════════════════════════════════════════════════════
🤖 Generated by AutoClaw AI Coworker 🦞
📅 {REPORT_DATE}
"""
    return report

def send_to_feishu(report: str) -> bool:
    """发送报告到飞书"""
    print("\n📤 发送到飞书群...")

    # 从配置文件读取飞书配置
    config_file = os.path.join(CONFIG_DIR, 'feishu.json')

    try:
        if os.path.exists(config_file):
            with open(config_file, 'r', encoding='utf-8') as f:
                feishu_config = json.load(f)

            app_id = feishu_config.get('appId', '')
            app_secret = feishu_config.get('appSecret', '')
            group_id = feishu_config.get('groupId', '')
        else:
            print("   ❌ 配置文件不存在: config/feishu.json")
            return False

        # 获取 tenant_access_token
        token_url = "https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal"
        token_data = {
            "app_id": app_id,
            "app_secret": app_secret
        }

        token_response = requests.post(token_url, json=token_data)
        token_result = token_response.json()

        if token_result.get('code') == 0:
            tenant_access_token = token_result['tenant_access_token']

            # 发送消息
            message_url = "https://open.feishu.cn/open-apis/im/v1/messages?receive_id_type=chat_id"
            message_data = {
                "receive_id": group_id,
                "msg_type": "text",
                "content": json.dumps({"text": report}, ensure_ascii=False)
            }

            headers = {
                "Authorization": f"Bearer {tenant_access_token}",
                "Content-Type": "application/json; charset=utf-8"
            }

            message_response = requests.post(message_url, json=message_data, headers=headers)
            message_result = message_response.json()

            if message_result.get('code') == 0:
                print("   ✅ 发送成功！")
                return True
            else:
                print(f"   ❌ 发送失败: {message_result.get('msg')}")
                return False
        else:
            print(f"   ❌ 获取token失败: {token_result.get('msg')}")
            return False
    except Exception as e:
        print(f"   ❌ 发送出错: {e}")
        return False

def main():
    print("=" * 60)
    print("🤖 AI Daily Report - 多源热度版")
    print("=" * 60)
    print()

    # 收集所有数据源
    all_news = []

    # 按优先级获取
    all_news.extend(fetch_hacker_news(10))
    all_news.extend(fetch_github_trending(8))
    all_news.extend(fetch_36kr_ai(5))
    all_news.extend(fetch_techcrunch_ai(5))
    all_news.extend(fetch_the_verge_ai(5))
    all_news.extend(fetch_arxiv_papers(5))

    print(f"\n📊 总计获取 {len(all_news)} 条资讯")

    if not all_news:
        print("\n⚠️  未获取到任何资讯，退出")
        return

    # 翻译并评分
    processed = process_news(all_news)

    # 生成报告
    report = format_report(processed)

    # 保存到文件
    report_file = os.path.join(SCRIPT_DIR, f"report-{REPORT_DATE}.md")
    with open(report_file, 'w', encoding='utf-8') as f:
        f.write(report)
    print(f"\n💾 报告已保存: {report_file}")

    # 发送到飞书
    send_to_feishu(report)

    print("\n✅ AI日报生成完成！")

if __name__ == "__main__":
    main()
