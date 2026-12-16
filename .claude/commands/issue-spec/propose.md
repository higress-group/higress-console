---
name: "Issue Spec: Propose"
description: "Author planning artifacts for a selected issue-spec change; not standalone research, design discussion, or skill maintenance."
category: "Workflow"
tags: ["workflow", "issue-spec"]
---

# Issue Spec Propose

Use for /issue-spec:propose or issue-native planning in a selected issue-spec change, not ordinary research, design discussion, or editing these skills. Use issue-spec-workflow for shared reads, provider routing, and recovery.

For selected issue-spec steps, the built-in phase sequence and canonical artifact carriers are authoritative; never reorder/omit steps or move open decisions. This governs workflow structure, not user authorization or unrelated tasks.

Every new typed ID MUST be `<TYPE>-<issue><three-digit sequence>`: Issue 1 starts with `QUESTION-1001`, Issue 44 with `QUESTION-44001`. Allocate 001-999 only within the target Issue and type after reading that Issue's typed comments, and never renumber a legacy ID. New writes reject wrong Issue prefixes; `--allow-legacy-id` is only for intentional legacy-compatible creates.

# Requirement scope and verification ownership

Before authoring Proposal SPECs, inspect current code, applicable durable specs and representative tests. Summarize the existing capability, what can be reused, the actual gap or changed behavior, and inherited constraints in the Proposal's existing sections, with repository references. Distinguish observed implementation from intended contracts; do not present unverified assumptions as working capabilities. This is authoring context, not a new artifact or approval step.

Each Proposal SPEC defines a new, changed or corrected observable product contract within the confirmed scope. Explain what must become possible or behave differently on top of that baseline. A new consumer or integration boundary can need a SPEC even when its underlying engine is reused. Keep unchanged capabilities as baseline and inherited contracts as constraints; do not restate them as separate new deliverables unless the change modifies or newly exposes that contract.

WHEN/THEN scenarios describe product inputs, states, outcomes and meaningful failure behavior. They remain precise enough to reject an incorrect implementation, without prescribing private helpers or a test procedure. Platforms and environments belong in SPEC only when they define supported product behavior, not merely where a check happens to run.

Design explains the implementation and overall verification strategy. Its TASKs carry concrete verification work: relevant cases, environment or platform matrix, commands or test entry points, and expected results/evidence. Put this in a Verification subsection of the TASK summary or actionable checklist items while preserving canonical TASK fields. A dedicated integration-validation TASK is useful only when it is a coherent work unit; link it to the actual SPECs it verifies rather than inventing a validation-only SPEC for coverage. If existing behavior only needs evidence, keep that work in the selected Design/TASK or simple Issue; it does not create a new product requirement. A Proposal-only request does not require creating Design or TASK early.

For changes to a user-facing critical path, describe in the existing Design/TASK when the user can proceed, which dependencies must be resolved first, and what bounds the synchronous work. Keep unrelated history and optional maintenance outside that path; justify any unavoidable full scan.

Keep the affected contract self-contained: change scope is incremental, but an implementer must not reconstruct intended behavior from a patch description. Repository durable specs describe the complete current contract after the change, including still-applicable behavior; do not replace them with delta-only notes.

For example, when an existing router gains a headless client, SPEC can require that client's CLI configuration and task-based routing through the existing engine. Existing routing algorithms are baseline unless changed. Running a Linux tool-call journey and collecting the selected-model evidence belongs in a Design TASK; adding Linux as a newly supported product platform would itself be a requirement.


1. Validate workflow config, search related issues, and open only selected discussions. If the issue is already in a later phase, continue that phase rather than duplicating it.
2. Keep unconfirmed investigation in a simple issue with issue-spec issue create simple; a proposal states a confirmed problem and intended change, so never promote an investigation issue into the proposal or attach SPEC/Design to it. Create phase issues with body files, starting with issue-spec issue create proposal --repo higress-group/higress-console --body-file <file>. Follow `rules.language` and `rules.language_instructions`. For localized titles, pass an explicit `--title` for Proposal, Design, and Implement; the derived title retains an English stage prefix. Keep standardized stage prefixes and avoid style-only title rewrites.
3. Perform the Proposal's first QUESTION discovery/create pass. Record each genuine unresolved decision as a blocking typed QUESTION with issue-spec question create, attaching credible options; never leave an open decision as body or projection prose. Do not manufacture a question or reopen a settled choice; keep unresolved decisions distinct from evidence-dependent items. Resolve routine private details within the confirmed scope; self-contained contracts need not prescribe every helper or layout.
4. Generate canonical SPEC comments with issue-spec comment generate --type SPEC; add --example --id <SPEC-id> for input JSON. Use testable requirements and WHEN/THEN scenarios. --allow-noncanonical is for migration only.
5. Persist the authoritative self-contained Design, perform its first QUESTION discovery/create pass, then complete TASK planning.
6. Generate TASK comments with issue-spec comment generate --type TASK; add --example for input JSON. Execution Planning must identify Design-invariant cohesion and major entry points, bounded role-context pressure, stable interfaces, owned areas, shared touchpoints, dependencies, coupling, and acceptance consequences. File ownership and parallelism are scheduling context, not semantic PROCESS boundaries. TASKs organize the current owner’s work; delegation and PROCESS are optional.
7. Upsert each TASK with --covers-issue so it publishes its complete canonical SPEC coverage and verify planning relationships. Proposal, Design, Implement, TASK, and PROCESS remain optional aids and never certify delivery acceptance.

## Project Workflow

- Workflow Source: `builtin`
- Workflow Schema: `issue-spec`
- Workflow Config: `issue-spec/config.yaml`
- Read the workflow config once for project context, rules and references. Load only guidance.shared and the current phase's guidance.propose, guidance.apply or guidance.review. Paths are relative to the repository root. Project files supplement this shared workflow; do not edit generated skills to customize it.

Project workflow templates are declarative only. Active proposal, design, implement, SPEC, TASK, PROCESS, and QUESTION artifacts remain in the selected issue backend's issue-native storage; historical REVIEW and VERIFY artifacts are audit-only. Repository-mode durable specs are materialized and checked on the implementation branch.

The built-in phase sequence and canonical artifact carriers are authoritative. Project workflow context, rules, and artifact instructions may constrain work only within an existing step; they MUST NOT reorder or omit an enabled step or move a genuine unresolved decision out of its blocking typed QUESTION carrier. Keep the enabled phase order: persist the phase issue body, perform its first QUESTION discovery/create pass, then author the selected next typed children. Issue-body prose never carries an open decision.
