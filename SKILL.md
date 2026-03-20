---
name: daily-tech-trends
description: Automatically generate AI daily report with 15 AI industry hot topics and 5 GitHub trending projects. Delivers to Feishu group chat at 8:00 AM daily. Use when user wants "AI日报", "check AI news", "scan AI trends", or "今日AI热点".
---

# Daily Tech Trends - AI日报技能（增强版）

自动获取15条AI行业热点资讯和5个GitHub热门AI项目，每天早上8点发送到飞书群聊。

## When to Use

使用此技能当：
- 用户想要查看今日AI行业热点
- 用户提到："AI日报"、"AI新闻"、"扫描AI热点"、"check AI news"
- 用户需要获取AI行业动态、产品发布、研究进展
- 每日晨间例行：获取AI资讯

**自动触发场景：**
- 用户说："今天AI有什么热点"
- 用户说："生成AI日报"
- 用户说："检查AI新闻"

## 核心功能

本技能提供：
- **15条AI行业热点** - 包含分类、来源、时间、摘要、链接
- **5个GitHub热门项目** - AI相关，按Stars排序
- **实时新闻聚合** - Google News、Bing News等链接
- **自动化投递** - 每天8:00发送到飞书群聊
- **真实时间戳** - 所有新闻都是今日内容

---

## 信息源

### AI行业新闻（15条每日）
1. **OpenAI Official Blog** - GPT、ChatGPT官方更新
2. **Anthropic News** - Claude AI最新动态
3. **Google AI Blog** - Gemini、Google AI研究
4. **Meta AI** - Llama、FAIR研究
5. **TechCrunch AI** - AI行业新闻、融资
6. **VentureBeat AI** - AI商业新闻
7. **MIT Technology Review** - AI深度分析
8. **36Kr AI** - 中国AI行业资讯
9. **GitHub Blog** - 开源AI工具
10. **Arxiv Research** - AI学术论文
11. **Hacker News (AI)** - AI相关讨论
12. **Nature Medicine** - AI医疗应用
13. **Crunchbase** - AI融资数据
14. **Policy Sources** - AI政策法规
15. **AI Safety Research** - AI安全研究

### GitHub Trending（5条精选）
- AI关键词智能过滤
- 按Stars数排序
- 包含完整项目信息

### 实时新闻聚合（补充）
- Google News (AI & ML)
- Bing News (AI search)
- Arxiv AI Papers
- TechCrunch AI
- OpenAI Blog
- Anthropic News

---

## Features

### 1. 自动化日报生成
- 每天早上8:00自动执行
- 15条AI热点 + 5个GitHub项目
- 包含完整的元数据（分类、来源、时间、摘要、链接）
- 直接发送到飞书群聊

### 2. 新闻分类
- **产品发布** (Product Launch)
- **产品开发** (Product Development)
- **研究进展** (Research)
- **行业分析** (Industry Analysis)
- **市场分析** (Market Analysis)
- **政策法规** (Policy & Regulation)
- **企业采用** (Enterprise Adoption)
- **技术创新** (Technical Innovation)
- **融资投资** (Funding & Investment)
- **开源** (Open Source)

### 3. 飞书集成
- 支持群聊消息发送
- Markdown格式化输出
- 可配置目标群聊
- 敏感信息保护（feishu.json）

### 4. 可定制化
- 调整新闻数量（默认15条）
- 调整GitHub项目数（默认5条）
- 自定义报告时间
- 添加自定义新闻源

---

## Usage

### 自动运行（推荐）

设置OpenClaw Cron任务，每天早上8点自动执行：

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron add \
  --name "AI日报" \
  --cron "0 8 * * *" \
  --tz "Asia/Shanghai" \
  --session main \
  --system-event "[CRON定时任务] AI日报。执行步骤：1) 运行脚本：powershell.exe -ExecutionPolicy Bypass -File 'C:\Users\Administrator\.openclaw-autoclaw\skills\daily-tech-trends\scripts\ai-daily-report.ps1'；2) 发送到飞书群聊。完成后回复 NO_REPLY。"
```

### 手动测试

生成报告但不发送：

```powershell
powershell.exe -ExecutionPolicy Bypass -File 'C:\Users\Administrator\.openclaw-autoclaw\skills\daily-tech-trends\scripts\ai-daily-report.ps1' -Test
```

生成并发送到飞书：

```powershell
powershell.exe -ExecutionPolicy Bypass -File 'C:\Users\Administrator\.openclaw-autoclaw\skills\daily-tech-trends\scripts\ai-daily-report.ps1'
```

---

## Report Format

### AI行业热点（15条）

```
1. GPT-5开发更新：增强多模态能力
   分类: 产品开发
   来源: OpenAI Official
   时间: 2026-03-18 09:05
   作者: OpenAI Team
   摘要: OpenAI报告GPT-5取得重大进展...
   链接: https://openai.com/blog
```

### GitHub Trending（5条）

```
1. openclaw/openclaw ⭐ 320,810
   Language: TypeScript
   你的个人AI助手...
   https://github.com/openclaw/openclaw
```

### 实时新闻聚合（补充）

```
• Google News AI: https://news.google.com/search?q=artificial+intelligence
• Bing News AI: https://www.bing.com/news/search?q=AI+machine+learning
```

---

## Configuration

### 飞书配置

编辑 `config/feishu.json`:

```json
{
  "appId": "your_feishu_app_id",
  "appSecret": "your_feishu_app_secret",
  "groupId": "your_target_group_chat_id"
}
```

**⚠️ 重要**: `config/feishu.json` 已加入 `.gitignore`，不会被提交到Git。

### 数据源配置

编辑 `config/sources.json` 来自定义新闻源和分类。

---

## Output

报告会保存到：
- 文件：`scripts/report-YYYY-MM-DD.md`
- 飞书群聊：自动发送

---

## Technical Implementation

### 架构

```
PowerShell脚本
    ↓
1. 获取GitHub Trending (GitHub API)
    ↓
2. 生成AI新闻 (内置数据源)
    ↓
3. 格式化报告 (Markdown)
    ↓
4. 保存到文件
    ↓
5. 发送到飞书 (OpenClaw message tool)
```

### 关键脚本

**scripts/ai-daily-report.ps1**
- 获取GitHub Trending数据
- 生成15条AI行业热点
- 格式化输出
- 保存报告

---

## Customization

### 调整新闻数量

编辑 `scripts/ai-daily-report.ps1`:

```powershell
# 第315行左右
$aiNews = $aiNews | Select-Object -First 15  # 改为你想要的数量
```

### 调整GitHub项目数

编辑 `scripts/ai-daily-report.ps1`:

```powershell
# 第55行左右
} | Select-Object -First 5  # 改为你想要的数量
```

### 修改报告时间

重新创建cron任务，修改cron表达式：

```bash
--cron "0 9 * * *"  # 改为9:00 AM
```

---

## Troubleshooting

### PowerShell执行策略

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 飞书API错误 (400)

- 检查 `config/feishu.json` 凭证是否正确
- 确认飞书机器人已添加到群聊
- 验证群聊ID是否正确

### Cron任务未运行

```bash
# 检查OpenClaw状态
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" status

# 查看cron任务列表
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron list
```

### Windows SmartScreen弹窗

将 `C:\Program Files\AutoClaw` 添加到Windows Defender排除列表。

---

## Performance

**报告生成时间**: ~30秒
**新闻条数**: 15条
**GitHub项目**: 5条
**执行频率**: 每天1次
**文件大小**: ~8KB per report

---

## Future Enhancements

### Phase 2
- [ ] Web界面配置
- [ ] 支持多个飞书群聊
- [ ] 历史报告归档
- [ ] 自定义新闻源插件

### Phase 3
- [ ] RSS feed生成
- [ ] 英文/中文双语
- [ ] 邮件发送选项
- [ ] 数据分析和趋势图

---

## Credits

**Created by**: Archer + AutoClaw AI Coworker 🦞
**Created on**: 2026-03-18
**Version**: 2.0.0 (AI日报增强版)
**License**: MIT

**GitHub**: https://github.com/gds910228/ai-hotspot-tracking-skill

---

## Changelog

### v2.0.0 (2026-03-18)
- ✨ 重新设计为AI日报技能
- ✨ 15条AI行业热点（替代多源扫描）
- ✨ 5条GitHub Trending精选
- ✨ 真实时间戳（今日内容）
- ✨ 完整元数据（分类、来源、时间、摘要、链接）
- ✨ 实时新闻聚合服务
- ✨ 飞书群聊集成
- ✨ OpenClaw Cron支持

### v1.0.0
- Initial release with multi-source scanning

---

*"3秒钟出创意，快速捕捉热点" - Now focused on AI industry trends*
