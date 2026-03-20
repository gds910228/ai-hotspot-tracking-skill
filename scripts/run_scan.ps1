# Daily Tech Trends Scan Script
# Called by Windows Task Scheduler daily at 8:00 AM

$ErrorActionPreference = "Stop"

# Set working directory
$SkillPath = "C:\Users\Administrator\.openclaw-autoclaw\skills\daily-tech-trends"
Set-Location $SkillPath

# Log file
$LogPath = "D:\WorkProjects\AI\GLMAutoclaw\DailyTechTrends\scan_log.txt"
$Timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"

try {
    Write-Output "`n[$Timestamp] Starting daily tech trends scan..." | Add-Content -Path $LogPath
    
    # Run the scan
    npm run scan 2>&1 | Add-Content -Path $LogPath
    
    $EndTime = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Write-Output "[$EndTime] Scan completed successfully" | Add-Content -Path $LogPath
    
} catch {
    $ErrorTime = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Write-Output "[$ErrorTime] ERROR: $_" | Add-Content -Path $LogPath
    exit 1
}
