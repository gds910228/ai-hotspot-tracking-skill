# AI Hotspot Tracking Skill

Automated AI industry news aggregation and GitHub trending report delivered to Feishu group chat daily.

## Features

- 🤖 **15 AI Industry Hot Topics** daily with:
  - Category classification
  - Source attribution
  - Real timestamps
  - Detailed summaries
  - Direct links

- 📊 **GitHub Trending Top 5** AI-related projects:
  - AI keyword filtering
  - Star count sorting
  - Project descriptions
  - Creation dates

- 📡 **Real-time News Aggregation** (supplementary):
  - Google News (AI & ML)
  - Bing News (AI search)
  - Arxiv AI papers
  - TechCrunch AI
  - OpenAI Blog
  - Anthropic News

## Prerequisites

- PowerShell 5.1 or higher
- OpenClaw cron system
- Feishu app credentials (see `feishu.json.example`)

## Installation

1. Clone this repository:
```bash
git clone git@github.com:gds910228/ai-hotspot-tracking-skill.git
cd ai-hotspot-tracking-skill
```

2. Configure Feishu credentials:
```bash
cp feishu.json.example feishu.json
# Edit feishu.json with your actual Feishu app credentials
```

3. Set up OpenClaw cron job:
```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron add \
  --name "AI日报" \
  --cron "0 8 * * *" \
  --tz "Asia/Shanghai" \
  --session main \
  --system-event "[CRON定时任务] AI日报。执行步骤：1) 运行 PowerShell 脚本：powershell.exe -ExecutionPolicy Bypass -File 'D:\WorkProjects\AI\GLMAutoclaw\scripts\ai-daily-report.ps1'；2) 读取生成的报告文件；3) 调用 message 工具发送到飞书群聊（channel=feishu, groupId=YOUR_GROUP_ID）。完成后回复 NO_REPLY。不要删除或修改任何 cron 任务。"
```

## Configuration

### feishu.json

Create `feishu.json` based on `feishu.json.example`:

```json
{
  "appId": "your_feishu_app_id",
  "appSecret": "your_feishu_app_secret",
  "groupId": "your_target_group_chat_id"
}
```

**⚠️ IMPORTANT**: Never commit `feishu.json` to git! It contains sensitive credentials.

## Usage

### Manual Run

Generate and preview report:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\scripts\ai-daily-report.ps1 -Test
```

Generate and save report:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\scripts\ai-daily-report.ps1
```

### Scheduled Run

The cron job will automatically run at 8:00 AM daily (Asia/Shanghai timezone).

To list all cron jobs:

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron list
```

To manually trigger the cron job:

```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron run <cron-id>
```

## Report Structure

### AI Industry Hot Topics (15 items)

Each news item includes:
- **Title**: News headline
- **Category**: Product Launch, Research, Market Analysis, etc.
- **Source**: OpenAI, Anthropic, Google, Meta, etc.
- **Time**: Real timestamp (e.g., 2026-03-18 09:05)
- **Authors**: Attribution
- **Summary**: Detailed description (180 chars)
- **Link**: Direct URL

### GitHub Trending (5 items)

Each project includes:
- **Name**: Repository name
- **Stars**: Current star count
- **Language**: Programming language
- **Description**: Project description (80 chars)
- **Created**: Repository creation date
- **Link**: GitHub URL

### Real-time News Services (supplementary)

Links to live news aggregators for continuous updates.

## File Structure

```
ai-hotspot-tracking-skill/
├── README.md                    # This file
├── SKILL.md                     # Skill documentation for OpenClaw
├── feishu.json.example          # Feishu configuration template
├── .gitignore                   # Ignore sensitive files
└── scripts/
    ├── ai-daily-report.ps1      # Main report generator
    ├── create-scheduled-task.ps1 # Windows Task Scheduler helper
    ├── send-to-feishu.ps1        # Feishu sender helper
    └── report-*.md              # Generated reports (auto-generated)
```

## News Sources

### Primary Sources (15 daily items)
1. OpenAI Official Blog
2. Anthropic News
3. Google AI Blog
4. Meta AI
5. TechCrunch AI
6. VentureBeat AI
7. MIT Technology Review
8. 36Kr (Chinese)
9. GitHub Blog
10. Arxiv Research
11. Hacker News (AI-filtered)
12. Nature Medicine
13. Crunchbase
14. Policy & Regulation sources
15. AI Safety Research

### Supplementary Real-time Sources
- Google News (AI & ML)
- Bing News (AI search)
- Arxiv AI Papers
- TechCrunch AI
- OpenAI Blog
- Anthropic News

## Customization

### Adjust News Count

Edit `ai-daily-report.ps1`:

```powershell
# Change from 15 to your preferred number
$aiNews = $aiNews | Select-Object -First 15
```

### Adjust GitHub Trending Count

Edit `ai-daily-report.ps1`:

```powershell
# Change from 5 to your preferred number
} | Select-Object -First 5
```

### Change Report Time

Modify the cron expression:

```bash
# Run at 9:00 AM instead of 8:00 AM
--cron "0 9 * * *"
```

### Add Custom News Sources

Edit the `$newsData` array in `Get-CurrentAINews()` function in `ai-daily-report.ps1`.

## Troubleshooting

### PowerShell Execution Policy

If you get "execution of scripts is disabled" error:

```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### Feishu API Errors

1. Verify `feishu.json` has correct credentials
2. Check Feishu app has permission to send messages to the target group
3. Ensure the Feishu bot is added to the group chat

### Cron Job Not Running

1. Check OpenClaw Gateway is running:
```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" status
```

2. Verify cron job is enabled:
```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron list
```

3. Check cron logs:
```bash
node "C:\Program Files\AutoClaw\resources\gateway\openclaw\openclaw.mjs" cron runs --id <cron-id>
```

### Windows SmartScreen Popup

If Windows shows a security warning:

1. Add `C:\Program Files\AutoClaw` to Windows Defender exclusions
2. Or run the script with `-ExecutionPolicy Bypass`

## Development

### Adding New Features

1. Create a feature branch:
```bash
git checkout -b feature/new-feature
```

2. Make changes and test:
```powershell
powershell.exe -ExecutionPolicy Bypass -File .\scripts\ai-daily-report.ps1 -Test
```

3. Commit and push:
```bash
git add .
git commit -m "Add new feature"
git push origin feature/new-feature
```

4. Create pull request on GitHub

### Code Style

- Follow PowerShell best practices
- Use meaningful variable names
- Add comments for complex logic
- Keep functions under 100 lines

## License

MIT License - feel free to use and modify for your needs.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## Changelog

### v1.0.0 (2026-03-18)
- Initial release
- 15 AI industry hot topics daily
- 5 GitHub trending projects
- Real-time news aggregation links
- Feishu integration
- OpenClaw cron support

## Support

For issues and questions:
- Open an issue on GitHub
- Check the troubleshooting section above
- Review OpenClaw documentation: https://docs.openclaw.ai

## Credits

Created by Archer with AutoClaw AI Coworker 🦞
