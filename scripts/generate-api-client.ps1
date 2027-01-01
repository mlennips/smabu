$ErrorActionPreference = 'Stop'

$repositoryRoot = Resolve-Path (Join-Path $PSScriptRoot '..')
$apiDirectory = Join-Path $repositoryRoot 'src\LIT.Smabu.API'
$apiExecutable = Join-Path $apiDirectory 'bin\Debug\net11.0\LIT.Smabu.API.exe'
$openApiPath = Join-Path $apiDirectory 'openapi.json'
$apiUrl = 'http://127.0.0.1:5187'
$stdoutPath = Join-Path $env:TEMP 'smabu-openapi-generation.stdout.log'
$stderrPath = Join-Path $env:TEMP 'smabu-openapi-generation.stderr.log'

if (-not (Test-Path $apiExecutable)) {
	throw "API executable not found. Build the API project first: $apiExecutable"
}

$previousGenerationMode = $env:OpenApi__GenerationMode
$previousEnvironment = $env:ASPNETCORE_ENVIRONMENT
$previousUrls = $env:ASPNETCORE_URLS
$apiProcess = $null

try {
	$env:OpenApi__GenerationMode = 'true'
	$env:ASPNETCORE_ENVIRONMENT = 'Development'
	$env:ASPNETCORE_URLS = $apiUrl
	$apiProcess = Start-Process -FilePath $apiExecutable -WorkingDirectory $apiDirectory -PassThru -NoNewWindow -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath

	$deadline = (Get-Date).AddSeconds(30)
	$lastRequestError = $null
	while ((Get-Date) -lt $deadline) {
		if ($apiProcess.HasExited) {
			$standardOutput = Get-Content $stdoutPath -Raw -ErrorAction SilentlyContinue
			$standardError = Get-Content $stderrPath -Raw -ErrorAction SilentlyContinue
			throw "API exited before serving OpenAPI. stdout: $standardOutput`nstderr: $standardError"
		}

		try {
			Invoke-WebRequest -Uri "$apiUrl/openapi/v1.json" -OutFile $openApiPath -UseBasicParsing
			$lastRequestError = $null
			break
		}
		catch {
			$lastRequestError = $_
			Start-Sleep -Seconds 1
		}
	}

	if ($lastRequestError) {
		throw "OpenAPI endpoint did not become available: $lastRequestError"
	}

	$openApiDocument = Get-Content $openApiPath -Raw | ConvertFrom-Json
	if (-not $openApiDocument.paths) {
		throw 'Generated OpenAPI document contains no paths.'
	}

	try {
		Invoke-WebRequest -Uri "$apiUrl/customers" -UseBasicParsing | Out-Null
		throw 'OpenAPI generation mode unexpectedly exposed API endpoints.'
	}
	catch {
		if (-not $_.Exception.Response -or [int]$_.Exception.Response.StatusCode -ne 401) {
			throw
		}
	}

	$operationIds = @()
	foreach ($path in $openApiDocument.paths.PSObject.Properties) {
		foreach ($method in $path.Value.PSObject.Properties) {
			if ($method.Value.operationId) {
				$operationIds += $method.Value.operationId
			}
		}
	}
	if ($operationIds.Count -ne ($operationIds | Select-Object -Unique).Count) {
		throw 'Generated OpenAPI document contains duplicate operationIds.'
	}

	$offerReport = $openApiDocument.paths.PSObject.Properties['/offers/{offerId}/report'].Value.get
	$invoiceReport = $openApiDocument.paths.PSObject.Properties['/invoices/{invoiceId}/report'].Value.get
	foreach ($report in @($offerReport, $invoiceReport)) {
		$pdfResponse = $report.responses.'200'.content.PSObject.Properties['application/pdf'].Value
		$pdfSchema = $pdfResponse.schema
		if ($pdfSchema.'$ref') {
			$schemaName = ($pdfSchema.'$ref' -split '/')[-1]
			$pdfSchema = $openApiDocument.components.schemas.PSObject.Properties[$schemaName].Value
		}
		if (-not $pdfResponse -or $pdfSchema.format -ne 'binary') {
			throw 'PDF report response must declare application/pdf with a binary schema.'
		}
	}

	$customerUpdate = $openApiDocument.paths.PSObject.Properties['/customers/{customerId}'].Value.put
	if (-not $customerUpdate.responses.'204' -or -not $customerUpdate.responses.'400') {
		throw 'Customer update response metadata is incomplete.'
	}

	$commonEnums = $openApiDocument.paths.PSObject.Properties['/common/enums'].Value.get
	$customerList = $openApiDocument.paths.PSObject.Properties['/customers'].Value.get
	if ($commonEnums.security -or -not $customerList.security) {
		throw 'OpenAPI security metadata is inconsistent for public and protected endpoints.'
	}

	Push-Location $repositoryRoot
	try {
		dotnet nswag run nswag.json
		if ($LASTEXITCODE -ne 0) {
			throw "NSwag failed with exit code $LASTEXITCODE."
		}
	}
	finally {
		Pop-Location
	}
}
finally {
	if ($apiProcess -and -not $apiProcess.HasExited) {
		Stop-Process -Id $apiProcess.Id -Force
	}

	if ($null -eq $previousGenerationMode) { Remove-Item Env:OpenApi__GenerationMode -ErrorAction SilentlyContinue } else { $env:OpenApi__GenerationMode = $previousGenerationMode }
	if ($null -eq $previousEnvironment) { Remove-Item Env:ASPNETCORE_ENVIRONMENT -ErrorAction SilentlyContinue } else { $env:ASPNETCORE_ENVIRONMENT = $previousEnvironment }
	if ($null -eq $previousUrls) { Remove-Item Env:ASPNETCORE_URLS -ErrorAction SilentlyContinue } else { $env:ASPNETCORE_URLS = $previousUrls }
}
