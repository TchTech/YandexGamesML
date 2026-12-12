# Proposal

## Why

Architecture and visual decisions currently move directly into implementation, so alternatives, evidence, and owner approval are not captured in a reusable way. A GitHub-portable research-to-approval workflow will let the team compare options against the hackathon rubric before implementation begins.

## What Changes

- Define an architecture experiment loop with independent, research-only proposals, source-backed evidence, an independent scorecard, architect recommendation, and an explicit product-owner approval gate.
- Establish portable guidance for Copilot/agent and Claude sessions, role ownership, task briefs, review, GitHub handoff, installed skills, and the existing pre-commit hook.
- Add repeatable experiment and evaluation templates and GitHub Actions for the existing npm checks.
- Keep current product code, UI, ranking behavior, and the user-provided hook implementation unchanged.

## Capabilities

### New Capabilities

None. This change documents and automates contributor workflow; it does not add product behavior.

### Modified Capabilities

None. This change has no product-level requirement deltas. The change metadata sets `skip_specs: true`.

## Impact

Adds repository-level agent guidance and planning templates, a Claude guidance file, and a GitHub Actions workflow. Documents but does not enable or modify `.githooks/pre-commit`. It does not change application dependencies, runtime APIs, product UI, or ranking behavior.
