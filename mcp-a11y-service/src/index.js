import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import express from "express";
import Ajv from "ajv";
import addFormats from "ajv-formats";
import { GoogleAuth } from "google-auth-library";
import { createRemoteJWKSet, jwtVerify } from "jose";

const GITHUB_OIDC_ISSUER = "https://token.actions.githubusercontent.com";
const GITHUB_OIDC_JWKS_URL = new URL(`${GITHUB_OIDC_ISSUER}/.well-known/jwks`);
const githubJwks = createRemoteJWKSet(GITHUB_OIDC_JWKS_URL);
const googleAuth = new GoogleAuth({
  scopes: ["https://www.googleapis.com/auth/cloud-platform"]
});

const SUPPORTED_SOURCE_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".html",
  ".htm",
  ".vue",
  ".svelte",
  ".mdx"
]);

const config = {
  port: Number.parseInt(process.env.PORT || "8080", 10),
  githubToken: process.env.GITHUB_TOKEN || "",
  axeLinterApiKey: process.env.AXE_LINTER_API_KEY || "",
  axeLinterUrl: (process.env.AXE_LINTER_URL || "https://axe-linter.deque.com").replace(/\/$/, ""),
  expectedOidcAudience: process.env.EXPECTED_OIDC_AUDIENCE || "",
  workflowPathAllowlist: process.env.WORKFLOW_PATH_ALLOWLIST || ".github/workflows/accessibility-scan.yaml",
  allowedRepositories: splitCsv(process.env.ALLOWED_REPOSITORIES || ""),
  gcpProjectId: process.env.GCP_PROJECT_ID || "",
  vertexLocation: process.env.VERTEX_LOCATION || "us-east5",
  vertexModel: process.env.VERTEX_MODEL || "gemini-3-pro-preview",
  commentMarker: process.env.COMMENT_MARKER || "<!-- accessibility-scan-report -->",
  maxFiles: Number.parseInt(process.env.MAX_FILES || "60", 10),
  maxPatchChars: Number.parseInt(process.env.MAX_PATCH_CHARS || "6000", 10)
};

validateBootConfig(config);

const scanRequestSchema = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "src/schemas/scan-request.schema.json"), "utf8")
);

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const validateScanRequest = ajv.compile(scanRequestSchema);

const app = express();
app.use(express.json({ limit: "8mb" }));

app.get("/healthz", (_req, res) => {
  res.json({ ok: true, service: "a11y-mcp-service" });
});

app.post("/mcp/scan-pr", async (req, res) => {
  const scanId = buildScanId();

  try {
    if (!validateScanRequest(req.body)) {
      throw new HttpError(400, "Invalid request payload", {
        validation_errors: validateScanRequest.errors || []
      });
    }

    const token = extractBearerToken(req.get("authorization"));
    await verifyGithubOidcToken(token, req.body);

    const result = await runAccessibilityScan({ scanId, request: req.body });

    res.status(200).json({
      status: "completed",
      scan_id: scanId,
      status_url: "",
      comment_url: result.commentUrl,
      llm_provider: req.body.llm_provider,
      llm_model: req.body.llm_model,
      message: `Scan completed: ${result.axeFindingCount} deterministic findings, ${result.llmFindingCount} model findings.`
    });
  } catch (error) {
    const statusCode = error instanceof HttpError ? error.statusCode : 500;
    const message = error instanceof Error ? error.message : "Unexpected error";

    const response = {
      status: "failed",
      scan_id: scanId,
      message
    };

    if (error instanceof HttpError && error.details) {
      response.details = error.details;
    }

    console.error("scan failed", { scanId, error });
    res.status(statusCode).json(response);
  }
});

app.listen(config.port, () => {
  console.log(`a11y-mcp-service listening on port ${config.port}`);
});

async function runAccessibilityScan({ scanId, request }) {
  const repository = request.repository;
  const prNumber = request.pr_number;

  const pr = await getPullRequest(repository, prNumber);
  const files = await listPullRequestFiles(repository, prNumber);

  const filteredFiles = files
    .filter((file) => file && file.status !== "removed")
    .filter((file) => isSupportedSourceFile(file.filename))
    .slice(0, config.maxFiles);

  const { findings: axeFindings, toolErrors } = await runAxeLinterOnFiles({
    repository,
    ref: pr.head.sha,
    files: filteredFiles
  });

  const llmAssessment = await runGeminiAssessment({
    pr,
    files,
    axeFindings,
    toolErrors
  });

  const llmFindingCount = Array.isArray(llmAssessment.findings) ? llmAssessment.findings.length : 0;

  const summaryMarkdown = await runGeminiSummary({
    pr,
    axeFindings,
    llmAssessment,
    toolErrors
  });

  const commentBody = `${config.commentMarker}
## Accessibility Scan Report

${summaryMarkdown}

---
scan_id: \`${scanId}\`
model: \`${config.vertexModel}\``;

  const commentUrl = await upsertPullRequestComment({
    repository,
    prNumber,
    commentBody
  });

  return {
    commentUrl,
    axeFindingCount: axeFindings.length,
    llmFindingCount
  };
}

async function verifyGithubOidcToken(token, requestBody) {
  let verification;

  try {
    verification = await jwtVerify(token, githubJwks, {
      issuer: GITHUB_OIDC_ISSUER,
      audience: config.expectedOidcAudience
    });
  } catch (error) {
    throw new HttpError(401, "OIDC token verification failed", { reason: String(error) });
  }

  const claims = verification.payload;
  const claimedRepository = String(claims.repository || "");

  if (!claimedRepository || claimedRepository !== requestBody.repository) {
    throw new HttpError(403, "Token repository claim does not match request repository");
  }

  const claimedEvent = String(claims.event_name || "");
  if (!["pull_request", "workflow_dispatch"].includes(claimedEvent)) {
    throw new HttpError(403, "Token event_name claim is not allowed", {
      event_name: claimedEvent
    });
  }

  if (claimedEvent !== requestBody.event_name) {
    throw new HttpError(403, "Token event_name claim does not match request payload");
  }

  const sub = String(claims.sub || "");
  const expectedPrefix = `repo:${requestBody.repository}:`;
  const isAllowedSubject = sub === `${expectedPrefix}pull_request` || sub.startsWith(`${expectedPrefix}ref:`);
  if (!isAllowedSubject) {
    throw new HttpError(403, "Token subject claim is not allowed", { sub });
  }

  const workflowRef = String(claims.job_workflow_ref || claims.workflow_ref || "");
  if (!workflowRef.includes(config.workflowPathAllowlist)) {
    throw new HttpError(403, "Token workflow claim does not match allowlist", {
      workflow_ref: workflowRef,
      expected_path: config.workflowPathAllowlist
    });
  }

  if (config.allowedRepositories.length > 0 && !config.allowedRepositories.includes(requestBody.repository)) {
    throw new HttpError(403, "Repository is not allowlisted for this service");
  }
}

async function getPullRequest(repository, prNumber) {
  return githubApi(`/repos/${repository}/pulls/${prNumber}`);
}

async function listPullRequestFiles(repository, prNumber) {
  const files = [];

  for (let page = 1; page <= 10; page += 1) {
    const response = await githubApi(
      `/repos/${repository}/pulls/${prNumber}/files?per_page=100&page=${page}`
    );

    if (!Array.isArray(response) || response.length === 0) {
      break;
    }

    files.push(...response);

    if (response.length < 100) {
      break;
    }
  }

  return files;
}

async function listIssueComments(repository, issueNumber) {
  const comments = [];

  for (let page = 1; page <= 10; page += 1) {
    const response = await githubApi(
      `/repos/${repository}/issues/${issueNumber}/comments?per_page=100&page=${page}`
    );

    if (!Array.isArray(response) || response.length === 0) {
      break;
    }

    comments.push(...response);

    if (response.length < 100) {
      break;
    }
  }

  return comments;
}

async function getFileContent(repository, filePath, ref) {
  const encodedPath = filePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  const response = await githubApi(
    `/repos/${repository}/contents/${encodedPath}?ref=${encodeURIComponent(ref)}`
  );

  if (!response || Array.isArray(response) || response.type !== "file") {
    return "";
  }

  if (response.encoding !== "base64" || typeof response.content !== "string") {
    return "";
  }

  return Buffer.from(response.content, "base64").toString("utf8");
}

async function runAxeLinterOnFiles({ repository, ref, files }) {
  const findings = [];
  const toolErrors = [];

  for (const file of files) {
    try {
      const source = await getFileContent(repository, file.filename, ref);
      if (!source || source.trim().length === 0) {
        continue;
      }

      const lintResult = await lintSourceWithAxe(file.filename, source);
      const fileFindings = normalizeAxeErrors(file.filename, lintResult?.report?.errors || []);
      findings.push(...fileFindings);
    } catch (error) {
      toolErrors.push({
        tool: "axe-linter",
        file: file.filename,
        message: error instanceof Error ? error.message : String(error)
      });
    }
  }

  return { findings, toolErrors };
}

async function lintSourceWithAxe(filename, source) {
  const response = await fetch(`${config.axeLinterUrl}/lint-source`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: config.axeLinterApiKey
    },
    body: JSON.stringify({
      source,
      filename,
      config: {}
    })
  });

  if (!response.ok) {
    const body = await safeReadText(response);
    throw new Error(`axe-linter request failed: HTTP ${response.status} ${body}`);
  }

  return response.json();
}

function normalizeAxeErrors(filename, errors) {
  return errors.map((item) => ({
    source: "axe-linter",
    severity: "medium",
    title: item.ruleId,
    wcag_criterion: "unspecified",
    file_path: filename,
    line: item.lineNumber,
    column: item.column,
    impact: "Potential accessibility defect detected by deterministic linting.",
    evidence: item.description,
    help_url: item.helpURL,
    recommended_action: "Review the linked rule details and apply the suggested code change."
  }));
}

async function runGeminiAssessment({ pr, files, axeFindings, toolErrors }) {
  const prompt = buildAssessmentPrompt({ pr, files, axeFindings, toolErrors });
  const responseText = await generateWithVertexGemini({
    prompt,
    maxOutputTokens: 4096,
    temperature: 0.1
  });

  const parsed = tryParseModelJson(responseText);
  if (parsed) {
    return parsed;
  }

  return {
    findings: [],
    overall_risk: "medium",
    summary: "Model response was not valid JSON; continuing with deterministic findings.",
    raw_response: responseText
  };
}

async function runGeminiSummary({ pr, axeFindings, llmAssessment, toolErrors }) {
  const prompt = buildSummaryPrompt({ pr, axeFindings, llmAssessment, toolErrors });

  return generateWithVertexGemini({
    prompt,
    maxOutputTokens: 3072,
    temperature: 0.1
  });
}

async function generateWithVertexGemini({ prompt, maxOutputTokens, temperature }) {
  const accessToken = await getGoogleAccessToken();

  const endpoint = `https://${config.vertexLocation}-aiplatform.googleapis.com/v1/projects/${config.gcpProjectId}/locations/${config.vertexLocation}/publishers/google/models/${config.vertexModel}:generateContent`;

  const requestBody = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      maxOutputTokens,
      temperature
    }
  };

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const body = await safeReadText(response);
    throw new Error(`Vertex Gemini request failed: HTTP ${response.status} ${body}`);
  }

  const data = await response.json();
  const text = extractGeminiText(data);

  if (!text) {
    throw new Error("Vertex Gemini response did not include text content");
  }

  return text;
}

async function getGoogleAccessToken() {
  const client = await googleAuth.getClient();
  const tokenResult = await client.getAccessToken();
  const token = typeof tokenResult === "string" ? tokenResult : tokenResult?.token;

  if (!token) {
    throw new Error("Unable to obtain Google access token for Vertex API call");
  }

  return token;
}

function extractGeminiText(payload) {
  const candidate = payload?.candidates?.[0];
  if (!candidate) {
    return "";
  }

  const parts = candidate?.content?.parts;
  if (!Array.isArray(parts)) {
    return "";
  }

  return parts
    .map((part) => (typeof part?.text === "string" ? part.text : ""))
    .filter(Boolean)
    .join("\n")
    .trim();
}

function buildAssessmentPrompt({ pr, files, axeFindings, toolErrors }) {
  const slimPr = {
    number: pr.number,
    title: pr.title,
    body: pr.body || "",
    base_ref: pr.base?.ref,
    head_ref: pr.head?.ref,
    additions: pr.additions,
    deletions: pr.deletions,
    changed_files: pr.changed_files
  };

  const slimFiles = files.slice(0, config.maxFiles).map((file) => ({
    filename: file.filename,
    status: file.status,
    additions: file.additions,
    deletions: file.deletions,
    patch: (file.patch || "").slice(0, config.maxPatchChars)
  }));

  const toolInput = {
    pr: slimPr,
    files: slimFiles,
    deterministic_findings: axeFindings.slice(0, 300),
    deterministic_tool_errors: toolErrors
  };

  return [
    "You are an accessibility reviewer for pull request code changes.",
    "Analyze the PR context and provide additional accessibility findings.",
    "",
    "Requirements:",
    "1. Focus on concrete, testable issues only.",
    "2. Include WCAG 2.2 criterion number and name when possible.",
    "3. Include file path and line where possible.",
    "4. Do not suggest speculative findings.",
    "",
    "Return only valid JSON in this shape:",
    "{",
    "  \"findings\": [",
    "    {",
    "      \"severity\": \"critical|high|medium|low\",",
    "      \"title\": \"short title\",",
    "      \"wcag_criterion\": \"e.g. 1.3.1 Info and Relationships\",",
    "      \"file_path\": \"path/to/file\",",
    "      \"line\": 0,",
    "      \"impact\": \"who is impacted\",",
    "      \"evidence\": \"what code indicates the issue\",",
    "      \"recommended_action\": \"specific action\"",
    "    }",
    "  ],",
    "  \"overall_risk\": \"critical|high|medium|low\",",
    "  \"summary\": \"short summary\"",
    "}",
    "",
    "PR context JSON:",
    JSON.stringify(toolInput)
  ].join("\n");
}

function buildSummaryPrompt({ pr, axeFindings, llmAssessment, toolErrors }) {
  const payload = {
    pr: {
      number: pr.number,
      title: pr.title,
      head_sha: pr.head?.sha,
      changed_files: pr.changed_files
    },
    deterministic_findings: axeFindings,
    model_findings: llmAssessment,
    deterministic_tool_errors: toolErrors
  };

  return [
    "Create a GitHub PR comment in markdown from two sources:",
    "1) Deterministic axe-linter findings",
    "2) Model-based findings",
    "",
    "Instructions:",
    "1. Merge duplicates.",
    "2. Order actionable findings by severity: critical, high, medium, low.",
    "3. Include file paths and line numbers where available.",
    "4. Keep recommendations concrete.",
    "5. Include a section that distinguishes deterministic vs model-derived findings.",
    "6. Keep output concise and scannable.",
    "",
    "Output markdown only with sections:",
    "- Summary",
    "- Actionable Findings (ordered by severity)",
    "- Deterministic Findings Snapshot",
    "- Notes / Caveats",
    "",
    "Data JSON:",
    JSON.stringify(payload)
  ].join("\n");
}

function tryParseModelJson(text) {
  const trimmed = text.trim();

  try {
    return JSON.parse(trimmed);
  } catch {
    // noop
  }

  const blockMatch = trimmed.match(/```json\s*([\s\S]*?)```/i);
  if (blockMatch && blockMatch[1]) {
    try {
      return JSON.parse(blockMatch[1]);
    } catch {
      // noop
    }
  }

  const first = trimmed.indexOf("{");
  const last = trimmed.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try {
      return JSON.parse(trimmed.slice(first, last + 1));
    } catch {
      // noop
    }
  }

  return null;
}

async function upsertPullRequestComment({ repository, prNumber, commentBody }) {
  const comments = await listIssueComments(repository, prNumber);
  const existing = comments.find(
    (comment) => typeof comment.body === "string" && comment.body.includes(config.commentMarker)
  );

  if (existing?.id) {
    const updated = await githubApi(`/repos/${repository}/issues/comments/${existing.id}`, {
      method: "PATCH",
      body: { body: commentBody }
    });

    return updated?.html_url || "";
  }

  const created = await githubApi(`/repos/${repository}/issues/${prNumber}/comments`, {
    method: "POST",
    body: { body: commentBody }
  });

  return created?.html_url || "";
}

async function githubApi(route, options = {}) {
  const url = `https://api.github.com${route}`;
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${config.githubToken}`,
    "User-Agent": "a11y-mcp-service",
    "X-GitHub-Api-Version": "2022-11-28",
    ...(options.headers || {})
  };

  const response = await fetch(url, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (!response.ok) {
    const body = await safeReadText(response);
    throw new Error(`GitHub API failed (${response.status}) ${route}: ${body}`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function extractBearerToken(authorizationHeader) {
  if (!authorizationHeader) {
    throw new HttpError(401, "Missing Authorization header");
  }

  const [scheme, token] = authorizationHeader.split(" ");
  if (!scheme || !token || scheme.toLowerCase() !== "bearer") {
    throw new HttpError(401, "Invalid Authorization header. Expected: Bearer <token>");
  }

  return token;
}

function splitCsv(value) {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function isSupportedSourceFile(filePath) {
  const extension = path.extname(filePath).toLowerCase();
  return SUPPORTED_SOURCE_EXTENSIONS.has(extension);
}

function buildScanId() {
  const timestamp = new Date().toISOString().replace(/[-:.TZ]/g, "").slice(0, 14);
  const random = crypto.randomBytes(4).toString("hex");
  return `scan_${timestamp}_${random}`;
}

function validateBootConfig(currentConfig) {
  const required = [
    ["GITHUB_TOKEN", currentConfig.githubToken],
    ["AXE_LINTER_API_KEY", currentConfig.axeLinterApiKey],
    ["EXPECTED_OIDC_AUDIENCE", currentConfig.expectedOidcAudience],
    ["GCP_PROJECT_ID", currentConfig.gcpProjectId]
  ];

  const missing = required.filter(([, value]) => !value).map(([name]) => name);
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

async function safeReadText(response) {
  try {
    return await response.text();
  } catch {
    return "";
  }
}

class HttpError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.details = details;
  }
}
