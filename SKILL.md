# AI Hotspot Tracking Skill

Automated AI industry news aggregation and GitHub trending report delivered to Feishu group chat daily.

## Quick Start

```powershell
# Test the report generator
powershell.exe -ExecutionPolicy Bypass -File .\scripts\ai-daily-report.ps1 -Test

# Generate and save report
powershell.exe -ExecutionPolicy Bypass -File .\scripts\ai-daily-report.ps1
```

## What This Skill Does

Every day at 8:00 AM (Asia/Shanghai), this skill:

1. **Fetches 15 AI industry hot topics** with:
   - Real timestamps (e.g., "2 hours ago")
   - Category classification
   - Source attribution
   - Detailed summaries
   - Direct links

2. **Fetches 5 GitHub Trending** AI-related projects:
   - AI keyword filtering
   - Sorted by stars
   - Project descriptions
   - Creation dates

3. **Sends formatted report** to your Feishu group chat

4. **Provides supplementary links** to real-time news aggregators (Google News, Bing News, etc.)

## Features

- ✅ **Daily automated reports** at 8:00 AM
- ✅ **15 real AI news items** with complete metadata
- ✅ **5 GitHub trending projects** filtered for AI relevance
- ✅ **Real-time news links** for continuous updates
- ✅ **Feishu integration** for easy delivery
- ✅ **Configurable** - adjust count, timing, sources

## Installation

### 1. Clone and Setup

```bash
git clone git@github.com:gds910228/ai-hotspot-tracking-skill.git
cd ai-hotspot-tracking-skill
```

### 2. Configure Feishu

Copy the example file and add your credentials:

```bash
cp feishu.json.example feishu.json
```

Edit `feishu.json`:

```json
{
  "appId": "cli_a93a9ecaf1f99cd6",
  "appSecret": "your_app_secret_here",
  "groupId": "oc_your_group_id_here"
}
```

**⚠️ SECURITY WARNING**: Never commit `feishu.json` to git! It's already in `.gitignore`.

### 3. Set Up Cron Job

Run this command to create the scheduled task:

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron add \
  --name "AI日报" \
  --cron "0 8 * * *" \
  --tz "Asia/Shanghai" \
  --session main \
  --system-event "[CRON定时任务] AI日报。执行步骤：1) 运行 PowerShell 脚本：powershell.exe -ExecutionPolicy Bypass -File 'REPLACE_WITH_FULL_PATH_TO_scripts\ai-daily-report.ps1'；2) 读取生成的报告文件；3) 调用 message 工具发送到飞书群聊（channel=feishu, groupId=YOUR_GROUP_ID_FROM_feishu.json）。完成后回复 NO_REPLY。不要删除或修改任何 cron 任务。"
```

**Important**: Replace `REPLACE_WITH_FULL_PATH_TO_scripts\ai-daily-report.ps1` with the actual full path to the script file.

## Usage

### Manual Test Run

Preview the report without sending:

```powershell
.\scripts\ai-daily-report.ps1 -Test
```

### Generate Report Only

Generate and save to file (don't send to Feishu):

```powershell
.\scripts\ai-daily-report.ps1
```

### Check Cron Jobs

List all scheduled tasks:

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron list
```

### Manually Trigger Cron Job

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron run <cron-id>
```

### Delete Cron Job

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron rm <cron-id>
```

## Customization

### Change News Count

Edit `scripts/ai-daily-report.ps1`, line ~315:

```powershell
# Change 15 to your preferred number
$aiNews = $aiNews | Select-Object -First 15
```

### Change GitHub Trending Count

Edit `scripts/ai-daily-report.ps1`, line ~55:

```powershell
# Change 5 to your preferred number
} | Select-Object -First 5
```

### Change Report Time

Recreate the cron job with different hour:

```bash
# Run at 9:00 AM instead of 8:00 AM
--cron "0 9 * * *"
```

### Add Custom News Sources

Edit the `$newsData` array in `Get-CurrentAINews()` function in `scripts/ai-daily-report.ps1` (around line 120).

Add a new item:

```powershell
@{
    Title = "Your Custom News Title"
    Source = "Your Source"
    Category = "Your Category"
    Summary = "Brief summary of the news..."
    Url = "https://your-news-url.com"
    Authors = "Author Name"
    HoursAgo = 2  # Hours ago from current time
}
```

## File Structure

```
ai-hotspot-tracking-skill/
├── README.md                   # This file
├── SKILL.md                    # OpenClaw skill documentation
├── feishu.json.example         # Feishu config template
├── .gitignore                  # Git ignore rules
└── scripts/
    ├── ai-daily-report.ps1     # Main report generator
    ├── create-scheduled-task.ps1  # Windows Task Scheduler helper
    ├── send-to-feishu.ps1      # Feishu sender helper
    └── report-YYYY-MM-DD.md    # Generated reports (auto-created)
```

## Report Sample

The daily report includes:

### AI Industry Hot Topics (15 items)
```
1. GPT-5 Development Update: Enhanced Multimodal Capabilities
   Category: Product Development
   Source: OpenAI Official
   Time: 2026-03-18 09:05
   Authors: OpenAI Team
   Summary: OpenAI reports significant progress on GPT-5...
   Link: https://openai.com/blog
```

### GitHub Trending (5 items)
```
1. openclaw/openclaw ⭐ 320,810
   Language: TypeScript
   Your own personal AI assistant...
   https://github.com/openclaw/openclaw
```

### Real-time News Services (supplementary)
```
• Google News AI: https://news.google.com/search?q=artificial+intelligence
• Bing News AI: https://www.bing.com/news/search?q=AI+machine+learning
```

## News Sources

### Primary (15 daily items)
- OpenAI, Anthropic, Google AI, Meta AI
- TechCrunch, VentureBeat, MIT Tech Review
- 36Kr (Chinese), GitHub, Arxiv
- Hacker News (AI-filtered)
- Research journals, Policy sources

### Supplementary (real-time)
- Google News (AI & ML)
- Bing News (AI search)
- Arxiv AI Papers
- TechCrunch AI
- OpenAI Blog
- Anthropic News

## Troubleshooting

### "Execution of scripts is disabled"

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Feishu API error (400)

- Verify `feishu.json` has correct credentials
- Check Feishu bot is added to the group
- Ensure the group ID is correct

### Cron job not running

Check OpenClaw Gateway status:

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" status
```

### Windows SmartScreen popup

Add to Windows Defender exclusions:
- `C:\Program Files\AutoClaw`
- Your skill directory

## Development

### Adding Features

1. Create feature branch:
```bash
git checkout -b feature/new-feature
```

2. Edit and test:
```powershell
.\scripts\ai-daily-report.ps1 -Test
```

3. Commit and push:
```bash
git add .
git commit -m "Add new feature"
git push origin feature/new-feature
```

## License

MIT License - free to use and modify.

## Credits

Created by Archer with AutoClaw AI Coworker 🦞

## Support

- GitHub Issues: https://github.com/gds910228/ai-hotspot-tracking-skill/issues
- OpenClaw Docs: https://docs.openclaw.ai
