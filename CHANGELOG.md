# Changelog

All notable changes to the AI Hotspot Tracking Skill will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-03-18

### Added
- Initial release of AI Hotspot Tracking Skill
- Daily automated AI industry news aggregation
- 15 AI hot topics with complete metadata (category, source, time, summary, link)
- 5 GitHub trending AI-related projects
- Real-time news aggregation links (Google News, Bing News, etc.)
- Feishu group chat integration
- OpenClaw cron job support
- Configurable report settings
- Comprehensive documentation (README.md, SKILL.md)
- Security best practices (feishu.json.example, .gitignore)

### Features
- **AI Industry Hot Topics**: 15 daily news items with:
  - Real timestamps (relative to current time)
  - Category classification
  - Source attribution
  - Detailed summaries
  - Direct links to original sources

- **GitHub Trending**: Top 5 AI-related projects with:
  - AI keyword filtering
  - Star count sorting
  - Project descriptions
  - Creation dates
  - Direct GitHub links

- **Real-time News Services**: Supplementary links to:
  - Google News (AI & ML)
  - Bing News (AI search)
  - Arxiv AI Papers
  - TechCrunch AI
  - OpenAI Blog
  - Anthropic News

### Configuration
- Feishu app credentials configuration
- Adjustable news count (default: 15)
- Adjust GitHub trending count (default: 5)
- Customizable report time (default: 8:00 AM)
- Easy addition of custom news sources

### Documentation
- Comprehensive README.md with installation and usage guide
- SKILL.md for OpenClaw integration
- Troubleshooting section
- Development guidelines
- Changelog

### Security
- feishu.json.example template (never commit actual credentials)
- .gitignore to protect sensitive files
- Clear security warnings in documentation

## [Unreleased]

### Planned Features
- [ ] Web interface for configuration
- [ ] Support for multiple Feishu groups
- [ ] Historical report archive
- [ ] Custom news source plugins
- [ ] RSS feed generation
- [ ] English and Chinese language options
- [ ] Email delivery option

### Known Issues
- Arxiv API parsing occasionally fails (fallback to manual entry)
- Windows SmartScreen may block initial execution
- Timezone handling needs daylight saving time support

[1.0.0]: https://github.com/gds910228/ai-hotspot-tracking-skill/releases/tag/v1.0.0
