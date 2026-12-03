#!/usr/bin/env bun
import { readFileSync } from "fs";

interface StopInput {
  session_id: string;
  cwd: string;
  modified_files?: string[];
}

interface RiskPattern {
  patterns: RegExp[];
  risks: string[];
}

const riskPatterns: Record<string, RiskPattern> = {
  react_docs: {
    patterns: [/docs\/content\/react\/components\/.*\.mdx$/, /examples\/react\/.*\.tsx$/],
    risks: [
      "Is the ComponentExample wrapper present?",
      "Are import paths correct? (@/components/ui vs @seed-design/react)",
      "Does it include a Korean description?",
      "Is the doc-gen:file path correct?",
    ],
  },
  headless: {
    patterns: [
      /packages\/react-headless\/.*\/src\/.*\.ts$/,
      /packages\/react-headless\/.*\/src\/.*\.tsx$/,
    ],
    risks: [
      "Is the headless component free of styling logic?",
      "Are data attributes defined correctly? (data-checked, data-disabled, etc.)",
      "Is forwardRef applied where needed?",
      "Is the custom hook's return shape correct?",
    ],
  },
  guidelines: {
    patterns: [
      /docs\/content\/docs\/components\/.*\.mdx$/,
      /packages\/rootage\/components\/.*\.yaml$/,
    ],
    risks: [
      "Does the ComponentSpecBlock id match the Rootage metadata.id?",
      "Is the props table present?",
      "Are image paths .webp?",
      "Do the props match the Rootage YAML definition?",
    ],
  },
};

try {
  const input: StopInput = JSON.parse(readFileSync(0, "utf-8"));

  const modifiedFiles = input.modified_files || [];
  if (modifiedFiles.length === 0) {
    process.exit(0);
  }

  const detectedRisks: Set<string> = new Set();

  for (const file of modifiedFiles) {
    for (const [, config] of Object.entries(riskPatterns)) {
      const isMatch = config.patterns.some((pattern) => pattern.test(file));

      if (isMatch) {
        config.risks.forEach((risk) => {
          detectedRisks.add(risk);
        });
      }
    }
  }

  if (detectedRisks.size > 0) {
    let message = "\nDocs quality checklist. Please check the following:\n\n";

    Array.from(detectedRisks).forEach((risk, index) => {
      message += `  ${index + 1}. ${risk}\n`;
    });

    message += "\nReview these items before finishing.\n";

    // systemMessage is non-blocking.
    console.log(
      JSON.stringify({
        systemMessage: message,
      }),
    );
  }
} catch {
  // Fail open so a hook error never blocks stopping.
}
