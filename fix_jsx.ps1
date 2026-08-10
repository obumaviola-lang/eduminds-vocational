# PowerShell script to fix missing closing div tags in ResourceHub.tsx
$file = "c:\Users\h\eduminds-vocational\frontend\web\src\components\ResourceHub.tsx"
$content = Get-Content $file -Raw

# Fix 1: Close the header flex div (between </p> and </header>)
$content = $content -replace "`"`r`n            </div>`r`n        </header>", "`"`r`n            </div>`r`n          </div>`r`n        </header>"

# Fix 2: Close the search input div and add proper opening for md:col-span-5
$content = $content -replace "`"`r`n`r`n          <div className=`"md:col-span-5`">", "`"`r`n          </div>`r`n`r`n          <div className=`"md:col-span-5`">"

# Fix 3: Close the asset-type filter div before {filtered.length}
$content = $content -replace "            </div>`r`n        </div>`r`n`r`n        {filtered.length === 0", "            </div>`r`n          </div>`r`n        </div>`r`n`r`n        {filtered.length === 0"

# Fix 4: Close the diagram preview overlay div before </section>
$content = $content -replace "          </div>`r`n      )}`r`n    </section>", "          </div>`r`n        </div>`r`n      )}`r`n    </section>"

Set-Content $file -Value $content -NoNewline
Write-Output "Done fixing JSX tags"
