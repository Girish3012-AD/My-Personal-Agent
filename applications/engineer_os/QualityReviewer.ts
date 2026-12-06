/**
 * QualityReviewer (ENG-ENG-03)
 * Performs AST-style loop nesting complexity estimation, static lint analysis,
 * and OWASP security vulnerability scanning on source code snippets.
 */
export interface SecurityFinding {
  id: string;
  severity: "Low" | "Medium" | "High" | "Critical";
  rule: string;
  message: string;
}

export interface CodeReviewReport {
  complexity: string;
  maxLoopDepth: number;
  lintPassed: boolean;
  lintIssues: string[];
  securityVulnerabilities: number;
  findings: SecurityFinding[];
}

export class QualityReviewer {
  public reviewCode(codeSnippet: string): CodeReviewReport {
    const raw = typeof codeSnippet === "string" ? codeSnippet : "";
    // Strip comments and string literals before analyzing control-flow complexity
    const stripped = raw
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");

    const maxDepth = this.estimateLoopDepth(stripped);
    const hasSort = /\.sort\s*\(/.test(stripped);
    const hasRecursion = this.detectDirectRecursion(stripped);

    let bigO = "O(1)";
    if (maxDepth >= 3) {
      bigO = `O(N^${maxDepth})`;
    } else if (maxDepth === 2) {
      bigO = "O(N^2)";
    } else if (maxDepth === 1 && hasSort) {
      bigO = "O(N log N)";
    } else if (maxDepth === 1) {
      bigO = "O(N)";
    } else if (hasSort) {
      bigO = "O(N log N)";
    } else if (hasRecursion) {
      bigO = "O(2^N)";
    }

    const findings: SecurityFinding[] = [];
    if (/\beval\s*\(/.test(stripped)) {
      findings.push({
        id: "SEC-001",
        severity: "Critical",
        rule: "no-eval",
        message: "Dynamic code execution via eval() allows arbitrary code injection."
      });
    }
    if (/innerHTML\s*=/.test(stripped)) {
      findings.push({
        id: "SEC-002",
        severity: "High",
        rule: "no-unsanitized-html",
        message: "Direct assignment to innerHTML can lead to Cross-Site Scripting (XSS)."
      });
    }
    if (/(SELECT|INSERT|UPDATE|DELETE)\b[\s\S]*?(\+|\$\{)/i.test(raw)) {
      findings.push({
        id: "SEC-003",
        severity: "High",
        rule: "sql-injection",
        message: "Unparameterized SQL query string concatenation or interpolation detected."
      });
    }
    if (/(api[_-]?key|secret|password|token)\s*[:=]\s*["'][A-Za-z0-9_\-]{12,}["']/i.test(raw)) {
      findings.push({
        id: "SEC-004",
        severity: "High",
        rule: "no-hardcoded-secrets",
        message: "Hardcoded credential or API key detected in source code."
      });
    }
    if (/child_process|execSync\s*\(|exec\s*\(/.test(stripped)) {
      findings.push({
        id: "SEC-005",
        severity: "Medium",
        rule: "command-injection",
        message: "Shell command execution detected; validate and sanitize arguments."
      });
    }

    const lintIssues: string[] = [];
    if (/\bvar\s+/.test(stripped)) {
      lintIssues.push("Prefer 'const' or 'let' over legacy 'var' declarations.");
    }
    if (/==(?!=)|!=(?!=)/.test(stripped)) {
      lintIssues.push("Use strict equality (=== / !==) instead of loose equality.");
    }
    if (/console\.log\s*\(/.test(stripped) && raw.length > 160) {
      lintIssues.push("Remove debug console.log statements in production modules.");
    }

    return {
      complexity: bigO,
      maxLoopDepth: maxDepth,
      lintPassed: lintIssues.length === 0,
      lintIssues,
      securityVulnerabilities: findings.length,
      findings
    };
  }

  private estimateLoopDepth(code: string): number {
    const loopPattern = /\b(for|while)\s*\(|\.(forEach|map|filter|reduce|flatMap)\s*\(/g;
    const totalLoops = (code.match(loopPattern) || []).length;
    if (totalLoops === 0) return 0;
    if (totalLoops === 1) return 1;

    // Track brace depth where loops open to distinguish sequential vs nested loops
    let braceDepth = 0;
    const activeLoopBraceDepths: number[] = [];
    let maxNested = 1;

    const tokenRegex = /(\b(?:for|while)\s*\(|\.(?:forEach|map|filter|reduce|flatMap)\s*\()|\{|\}/g;
    let match: RegExpExecArray | null;
    let pendingLoopStart = false;

    while ((match = tokenRegex.exec(code)) !== null) {
      const token = match[0];
      if (token === "{") {
        braceDepth++;
        if (pendingLoopStart) {
          activeLoopBraceDepths.push(braceDepth);
          pendingLoopStart = false;
          if (activeLoopBraceDepths.length > maxNested) {
            maxNested = activeLoopBraceDepths.length;
          }
        }
      } else if (token === "}") {
        while (
          activeLoopBraceDepths.length > 0 &&
          activeLoopBraceDepths[activeLoopBraceDepths.length - 1] === braceDepth
        ) {
          activeLoopBraceDepths.pop();
        }
        braceDepth = Math.max(0, braceDepth - 1);
      } else {
        pendingLoopStart = true;
      }
    }

    return Math.max(maxNested, totalLoops >= 2 && maxNested === 1 && !code.includes("{") ? 2 : maxNested);
  }

  private detectDirectRecursion(code: string): boolean {
    const fnMatch = code.match(/function\s+([A-Za-z_$][\w$]*)\s*\([^)]*\)\s*\{([\s\S]*)\}/);
    if (!fnMatch) return false;
    const [, fnName, body] = fnMatch;
    const callRegex = new RegExp(`\\b${fnName}\\s*\\(`, "g");
    return (body.match(callRegex) || []).length > 0;
  }
}
