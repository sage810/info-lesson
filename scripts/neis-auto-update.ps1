<#
  NEIS 급식이 새 달 치로 올라오면 자동으로 받아서 올리는 스크립트 (이 PC 의 Windows 작업 스케줄러용)

  걸기(한 번):  pwsh scripts/neis-auto-update.ps1 -MealMonth 202701 -Register
               → 그 달 1일부터 매일 08:00 확인(PC 가 꺼져 있었으면 켜진 뒤 바로), -Until 이 지나면 스스로 끝.
  시험:        pwsh scripts/neis-auto-update.ps1 -MealMonth 202612 -DryRun
               → 받기·스냅샷·check 까지 하고 data/ 를 되돌림(커밋·push 안 함, 알림 앞에 [시험]).

  하는 일: 급식이 0일이면 그냥 끝냄. 있으면 git pull → fetch-neis(시간표 8주 + 그 달 급식) → npm run neis
          → npm run check → data/ 네 파일만 커밋 → push → 휴대폰 알림 → 작업 지움.
  알림 주제는 ~/.claude/hooks/ntfy-notify.sh 의 TOPIC 을 읽는다(공개 저장소라 여기 적지 않음).
  기록: %LOCALAPPDATA%\msi-neis-auto.log
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory)] [ValidatePattern('^\d{6}$')] [string] $MealMonth,
  [datetime] $Until,
  [switch] $Register,
  [switch] $DryRun
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8   # node·git 출력 한글이 기록에서 안 깨지게
$Root     = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$MonthFrom = [datetime]::ParseExact($MealMonth + '01', 'yyyyMMdd', $null)
if (-not $Until) { $Until = $MonthFrom.AddMonths(2).AddDays(-1) }   # 기본: 다음 달 말일까지
$TaskName  = "msi-neis-meal-$MealMonth"
$MonthText = '{0}월' -f $MonthFrom.Month
$DataFiles = 'data/meal.json', 'data/neis-snapshot.json', 'data/school.json', 'data/timetable.json'

# ---------------------------------------------------------------------------
if ($Register) {
  # winget 설치본은 버전 들어간 실제 경로 대신 실행 별칭을 써야 업데이트 뒤에도 안 깨짐
  $alias = Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\pwsh.exe'
  $pwsh  = if (Test-Path $alias) { $alias } else { (Get-Process -Id $PID).Path }
  $arg  = "-NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`" -MealMonth $MealMonth -Until $($Until.ToString('yyyy-MM-dd'))"
  $action   = New-ScheduledTaskAction -Execute $pwsh -Argument $arg -WorkingDirectory $Root
  $trigger  = New-ScheduledTaskTrigger -Daily -At $MonthFrom.AddHours(8)
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
                -ExecutionTimeLimit (New-TimeSpan -Hours 1) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -Description "NEIS $MonthText 급식이 올라오면 받아서 push (scripts/neis-auto-update.ps1)" -Force | Out-Null
  Write-Host "✔ 작업 '$TaskName' — $($MonthFrom.ToString('yyyy-MM-dd')) 부터 매일 08:00, $($Until.ToString('yyyy-MM-dd')) 까지"
  exit 0
}

# ---------------------------------------------------------------------------
$LogFile = Join-Path $env:LOCALAPPDATA 'msi-neis-auto.log'
function Write-Log([string]$m) {
  $line = '{0}  [{1}] {2}' -f (Get-Date -Format 'yyyy-MM-dd HH:mm:ss'), $MealMonth, $m
  Add-Content -Path $LogFile -Value $line -Encoding utf8
  Write-Host $line
}
function Send-Phone([string]$msg, [string]$tag = 'white_check_mark') {
  if ($DryRun) { $msg = "[시험] $msg" }
  try {
    $hook  = Join-Path $HOME '.claude/hooks/ntfy-notify.sh'
    $topic = [regex]::Match((Get-Content $hook -Raw), 'TOPIC="([^"]+)"').Groups[1].Value
    if (-not $topic) { Write-Log '알림 주제를 못 찾음'; return }
    $url = "https://ntfy.sh/$topic`?message=$([uri]::EscapeDataString($msg))"
    Invoke-RestMethod -Method Post -Uri $url -Headers @{ Title = 'info-lesson'; Tags = $tag } -TimeoutSec 15 | Out-Null
  } catch { Write-Log "알림 실패: $($_.Exception.Message)" }
}
function Remove-Task {
  if ($DryRun) { return }
  Unregister-ScheduledTask -TaskName $TaskName -Confirm:$false -ErrorAction SilentlyContinue
  Write-Log "작업 '$TaskName' 지움"
}
function Invoke-Step([string]$name, [scriptblock]$block) {
  $global:LASTEXITCODE = 0
  $out = & $block 2>&1 | Out-String
  if ($LASTEXITCODE -ne 0) { throw "$name 실패 (코드 $LASTEXITCODE)`n$out" }
  return $out
}

Set-Location $Root
try {
  if ((Get-Date).Date -gt $Until.Date) {
    Write-Log "기한 $($Until.ToString('yyyy-MM-dd')) 지남 — 끝냄"
    Send-Phone "$MonthText 급식이 $($Until.ToString('M/d'))까지 NEIS에 안 올라와 자동 확인을 끝냈어요" 'information_source'
    Remove-Task; exit 0
  }

  # 1) 올라왔는지 임시 폴더로 확인
  $probe = Join-Path ([IO.Path]::GetTempPath()) "msi-neis-probe-$MealMonth"
  New-Item -ItemType Directory -Force $probe | Out-Null
  Invoke-Step 'NEIS 확인' { & $PSScriptRoot/fetch-neis.ps1 -TimetableWeeks 1 -MealMonth $MealMonth -OutDir $probe } | Out-Null
  $days = @((Get-Content (Join-Path $probe 'meal.json') -Raw | ConvertFrom-Json).days.PSObject.Properties).Count
  Remove-Item $probe -Recurse -Force -ErrorAction SilentlyContinue
  if ($days -eq 0) { Write-Log '급식 0일 — 아직 안 올라옴'; exit 0 }
  Write-Log "급식 ${days}일 — 받기 시작"

  # 2) 저장소 준비 (data/ 에 손댄 게 있으면 덮어쓰지 않음)
  if ((git branch --show-current) -ne 'main') { throw 'main 브랜치가 아님' }
  if (git status --porcelain -- data) { throw 'data/ 에 커밋 안 된 변경이 있음' }
  if (-not $DryRun) { Invoke-Step 'git pull' { git pull --ff-only } | Out-Null }

  # 3) 받기 → 스냅샷 → 검사
  try {
    Invoke-Step 'NEIS 받기' { & $PSScriptRoot/fetch-neis.ps1 -TimetableWeeks 8 -MealMonth $MealMonth } | Out-Null
    $neis = Invoke-Step 'npm run neis' { npm run neis }
    Invoke-Step 'npm run check' { npm run check } | Out-Null
  } catch { git checkout -- @DataFiles; throw }
  $tt = node -e "const s=require('./data/neis-snapshot.json');const d=new Set();for(const g of Object.values(s.timetable))for(const c of Object.values(g))for(const k of Object.keys(c.days||c))d.add(k);const a=[...d].sort();console.log(a.length?a[0]+'~'+a.at(-1):'없음')"
  Write-Log "스냅샷 완료 — 시간표 $tt · $($neis.Trim().Split("`n")[-2].Trim())"

  if ($DryRun) {
    git checkout -- @DataFiles
    Send-Phone "$MonthText 급식 ${days}일치 받기·검사 통과 (커밋 안 함)"
    Write-Log '시험 끝 — data/ 되돌림'; exit 0
  }

  # 4) 커밋 → push
  git add -- @DataFiles
  $msg = "$MonthText 급식 자동 업데이트 — 급식 ${days}일 · 시간표 $tt`n`n(scripts/neis-auto-update.ps1, 작업 스케줄러)"
  Invoke-Step 'git commit' { git commit -m $msg -- @DataFiles } | Out-Null
  Invoke-Step 'git push' { git push } | Out-Null
  Write-Log 'push 완료'
  Send-Phone "$MonthText 급식 ${days}일치 자동 업데이트 push 완료 — 몇 분 뒤 사이트 반영"
  Remove-Task
  exit 0
} catch {
  Write-Log "✖ $($_.Exception.Message)"
  Send-Phone "$MonthText 급식 자동 업데이트 실패 — Claude에게 「급식 자동 업데이트 실패 확인해줘」라고 해 주세요" 'warning'
  exit 1
}
