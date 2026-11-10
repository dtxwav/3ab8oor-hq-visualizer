$gitShDir = "C:\Program Files\Git\usr\bin"
$localBin = Join-Path $env:USERPROFILE ".local\bin"
$env:Path = "$gitShDir;$localBin;$env:Path"
agent worker start --name "rawi-pc"
