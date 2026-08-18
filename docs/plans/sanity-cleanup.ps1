# Sanity content cleanup — trim skills to 8 essentials, delete placeholder experience doc.
# Run this yourself in PowerShell. Reads the write token from Windows Credential Manager
# (target: portfolio-sanity-write-token) — never displays or logs it.
#
# Requires the CredentialManager module (already installed earlier this session).
# If you get an error that Get-StoredCredential isn't recognized, run:
#   Import-Module CredentialManager

$cred = Get-StoredCredential -Target "portfolio-sanity-write-token"
$token = $cred.GetNetworkCredential().Password
$projectId = "l60w9avc"
$dataset = "production"
$headers = @{ Authorization = "Bearer $token" }
$base = "https://$projectId.api.sanity.io/v2023-01-01/data"

# --- Skills to delete (keeping: CSS 3, HTML 5, JavaScript (ES6+), React, Redux, Node.js, Express.js, Git) ---
$deleteNames = @("API","Sass","jQuery","LESS","GSAP","WordPress","Joomla","OpenCart","Webpack","Gulp","NPM")

$skillsQuery = [uri]::EscapeDataString('*[_type == "skills"]{_id, name}')
$skills = (Invoke-RestMethod -Uri "$base/query/$dataset`?query=$skillsQuery" -Headers $headers).result
$skillsToDelete = $skills | Where-Object { $deleteNames -contains $_.name }

# --- Placeholder experience to delete ---
$expQuery = [uri]::EscapeDataString('*[_type == "experiences" && year == "2019 - current time"]{_id, year}')
$expToDelete = (Invoke-RestMethod -Uri "$base/query/$dataset`?query=$expQuery" -Headers $headers).result

Write-Host "`nAbout to delete these SKILLS:" -ForegroundColor Yellow
$skillsToDelete | Format-Table name, _id

Write-Host "About to delete this EXPERIENCE:" -ForegroundColor Yellow
$expToDelete | Format-Table year, _id

$confirm = Read-Host "`nType YES to proceed with deletion"
if ($confirm -ne "YES") { Write-Host "Aborted, nothing deleted." -ForegroundColor Red; exit }

$mutations = @()
$skillsToDelete | ForEach-Object { $mutations += @{ delete = @{ id = $_._id } } }
$expToDelete | ForEach-Object { $mutations += @{ delete = @{ id = $_._id } } }

$body = @{ mutations = $mutations } | ConvertTo-Json -Depth 5
Invoke-RestMethod -Uri "$base/mutate/$dataset" -Method Post -Headers $headers -Body $body -ContentType "application/json"

Write-Host "`nDone. Final state:" -ForegroundColor Green
$finalSkills = (Invoke-RestMethod -Uri "$base/query/$dataset`?query=$skillsQuery" -Headers $headers).result
$finalSkills | Format-Table name, _id

$token = $null
$headers = $null
