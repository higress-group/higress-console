---
name: "Issue Spec: Apply"
description: "Implement a selected issue-spec change, directly or with managed PROCESS coordination. Not a trigger for ordinary code edits or skill maintenance."
category: "Workflow"
tags: ["workflow", "issue-spec"]
---

# Issue Spec Apply

Implement the authorized change directly in the current session. Use issue-spec-workflow for shared artifact rules and bounded reads. Design/TASK/PROCESS never requires a second code writer. Read the configured project guidance for ownership, validation and stage handoff. If Implement is selected, persist it, perform its first QUESTION pass, then author PROCESS only for actual managed coordination.

For selected issue-spec steps, the built-in phase sequence and canonical artifact carriers are authoritative; never reorder/omit steps or move open decisions. This governs workflow structure, not user authorization or unrelated tasks.

Every new typed ID MUST be `<TYPE>-<issue><three-digit sequence>`: Issue 1 starts with `QUESTION-1001`, Issue 44 with `QUESTION-44001`. Allocate 001-999 only within the target Issue and type after reading that Issue's typed comments, and never renumber a legacy ID. New writes reject wrong Issue prefixes; `--allow-legacy-id` is only for intentional legacy-compatible creates.

## Implementation and Handoff

Read the complete Design, applicable answers, selected TASKs and required SPECs/dependencies. Confirm base/worktree, ownership, shared interfaces and required checks. Implement and self-test within that scope; recover derivable facts and pause only work affected by missing or conflicting requirements. Keep durable specifications current, without turning temporary development stages into product requirements.

# Durable contract maintenance

Use during implementation when the selected workflow maintains repository durable specs. The current implementation owner reconciles the affected contracts on the implementation branch and includes them in the same reviewable change. Proposal SPECs define the requested increment; durable specs define the complete current contract after that change. Proposal-only work does not require publishing future behavior as a current durable contract.

## Reconcile the contract

Read the affected existing durable requirements together with the confirmed change requirements, current Design and effective decisions when present. Identify what is added, changed, explicitly removed or renamed. Preserve still-applicable behavior and scenarios, including meaningful failure, authorization, data lifecycle and compatibility constraints. Check code and executable tests against that intent; incomplete implementation is a gap to fix or report, not permission to weaken the contract. Resolve consequential conflicts before affected work.

Organize by lasting capability and contract ownership, reusing existing files and requirements. Proposal SPECs and durable requirements need not map one-to-one: one change may affect multiple capability files, and successive changes may update the same requirement. Keep the resulting behavior self-contained, avoid duplicate normative definitions, and retain source references separately for traceability. Do not copy change-relative wording, implementation schedules, TASK verification procedures or execution evidence into the durable contract. Preserve unrelated content; this does not authorize a repository-wide rewrite.

## Select the appropriate projection

When using the CLI's durable-spec preview/apply/check protocol for a selected Proposal, record explicit Durable Intent operations on its source SPECs for the affected paths and requirements. A MODIFIED operation replaces the entire target Requirement block, including its scenarios; it does not merge individual sentences or preserve omitted scenarios inside that block. Supply the complete intended replacement, retaining every still-applicable contract condition.

Capability identity comes from the declared path slug, not the document's display title. Requirement operations preserve existing readable titles and independent sections after Requirements (such as Implementation references); added requirements stay inside Requirements. Keep canonical Purpose and Requirements sections and Requirement headings. If preview reports unsupported or ambiguous structure, diagnose it before writing rather than changing the title or dropping other sections just to satisfy the tool. When multiple source SPECs affect the same Requirement, consolidate the final contract under one owning operation; duplicate target operations are rejected.

- Use `current-spec` only when the source SPEC already expresses the complete intended durable Requirement and scenarios, with the matching target title and no temporary change context. It is suitable for a self-contained new requirement or a complete replacement, not an incremental note about an existing requirement.
- Use `inline` when the durable Requirement needs consolidation with existing behavior or a different capability-oriented formulation. Author the complete resulting requirement and scenarios in the projection rather than expanding every Proposal SPEC into a full capability document.
- Use `SECTION_MODIFIED` only for an explicitly authorized update to an existing `Purpose` or independent trailing `Implementation references` section. Declare the exact baseline body in `before` and the complete replacement in `projection: {"source":"inline","text":"..."}`. Exclude surrounding LF delimiters, preserve internal whitespace, and keep both bodies nonempty and at most 4096 bytes without document-level Markdown headings. The original heading and surrounding delimiters remain unchanged. Duplicate section targets across source SPECs and changes that swallow neighboring headings are rejected. All other sections remain protected by the full-file check.
- Use explicit REMOVED or RENAMED operations for those intentions. Review omitted old behavior as a possible regression unless a confirmed decision authorizes its removal; absence from the Proposal is not such a decision.

Preview the declared operations against the intended baseline, inspect the complete resulting contract, apply, and check the actual candidate. If the content needs correction, revise its declared projection and regenerate; do not hand-edit the result while leaving an inconsistent projection. These commands check structure, source/baseline consistency and equality to the declared result. They do not prove semantic completeness, preservation of old behavior or implementation correctness.

For a simple-Issue change without Proposal SPECs, maintain affected durable files through the normal repository edit and review path. Do not manufacture Proposal/SPEC artifacts just to invoke projection commands. The same semantic reconciliation applies.

## Review with the implementation

Before handoff, inspect the durable diff for missing old constraints, duplicate or conflicting definitions, unauthorized scope and temporary validation details. Report updated capability paths, changed behaviors and unresolved implementation/spec mismatches with the normal implementation handoff. Preserve the project's required checks and human review; do not add a separate archive phase, receipt, reviewer or per-SPEC approval gate.


For user-facing critical paths, inspect added scans, subprocesses, recomputation and synchronous refreshes. Reuse results within the operation while their inputs remain valid; recheck mutable authorization and external state at the boundary that requires them. Use a focused regression to show that growing unrelated state does not add heavyweight work, and measure through the point when the user can actually proceed.

When adding or changing an execution script, exercise its actual launch entry, including setup and exit. If the changed behavior depends on an external system, verify the smallest authorized real end-to-end path early, before expanding test coverage; record missing prerequisites as gaps.

Run affected checks and explicit gates. After they pass, expand testing only for a change, failure or concrete unresolved risk. Evidence names the revision actually checked; after a repair rerun affected checks and preserve reused evidence at its original revision. Report the candidate, results, gaps and remaining review needs. Self-tests do not constitute independent review or approval. Do not dispatch a reviewer, publish, push or merge as a workflow side effect.

Delegation remains optional and requires actual authorization. Each assigned owner implements and tests its bounded package; any designated convergence owner handles shared changes and integration. Do not manufacture phase artifacts, PROCESS or role receipts to record ordinary single-owner work.

# Implementation Review and Publication

Read for requested review or publication, not ordinary planning or implementation. Load the project's `guidance.review` references from `issue-spec/config.yaml` when configured. A project may place review at a stage boundary under a coordinator; issue-spec does not prescribe that role.

The current owner implements and self-tests, then reports the exact base/candidate, checks, gaps and review needs. Do not automatically spawn a reviewer or require a PR/MR. Self-tests are not independent review. Perform the review the user requested, within the host's capabilities and project ownership rules.

Review against the actual candidate and inspect existing evidence before rerunning checks. An actionable finding names a concrete failure path or violated invariant. Send repairs to the responsible owner, then check the changed candidate and affected regressions; unchanged evidence retains its original revision. Do not claim an independent reviewer was used when it was not.

For changed user-facing critical paths, check that each added wait is necessary, unrelated state growth does not add heavyweight work, and completion evidence reaches the point when the user can proceed.

Publication, push, approval and merge require actual authorization. If provider comments are requested, validate anchors against the published candidate and preserve the writer's authorship. Report failed writes with the rendered content for recovery. Explanations should cover non-obvious decisions, with no quota or mandatory rationale ceremony.

Findings and handoff are ordinary review context. Do not create typed REVIEW/VERIFY, readiness receipts, rationale evidence, finalization or Archive gates. They never certify provider mergeability. Follow required provider checks and project gates before an authorized merge.


For selected managed PROCESS work, use the assignment below with its actual owner, which may be the current agent. Preserve exact base, ownership, DCO, tests, generators, dependency order, managed worktree isolation, and bounded handoff. These controls are implementation safety only: they do not create review, verification, rationale evidence, receipt, coverage, finalization, or delivery-acceptance authority.

## Implementation Role Packet

Apply this packet only when managed PROCESS execution is selected. A delegated owner receives the bounded assignment; a direct owner may execute it in its assigned worktree.

1. Accept only the sealed implementation assignment for the exact PROCESS, base revision, worktree, write ownership, focused tests, generators, result schema, and design_context. Do not load proposal bodies, the complete DAG, link matrices, human merge policy, provider routing, or unrelated artifacts.
2. Require design_context.read_mode=complete-issue-body and conflict_policy=design-authoritative-stop. Read the complete Design with issue-spec read issue --repo higress-group/higress-console --issue <design_context.source_url> without comments, timeline, history, or gates. Recover derivable metadata. Stop and report any conflict in scope, authority, ownership, or contracts; routine private choices are not conflicts.
3. Work only in the assigned worktree and owned paths. Preserve the named invariant, decisions, must_preserve, must_not, and minimum_verification exactly. Do not collect or pass runtime session IDs.
4. Implement the invariant, run assigned generators, finish exactly one DCO commit when required, and leave the tree clean. Collect zero or more line-rationale drafts only for non-obvious decisions: repository-relative path, stable symbol plus changed-line anchor, and concise why/tradeoff/risk without secret, raw payload, or credential. Do not guess a provider diff position or create filler. If cohesion fails, stop with stable-interface split options and acceptance consequences.
5. Complete the assigned behavior and fix introduced failures. Run every assigned generator and focused test; expand or repeat only for changes, failures, concrete risks, or required gates. Return the exact result commit, changed paths, command outcomes, decisions, risks, and line-rationale drafts. Do not create a role receipt, decision file, or evidence carrier. Provider access and final diff positions are not worker responsibilities.
6. An amendment invalidates the returned revision; rerun affected and explicitly required checks. Reused results keep their original revision and require justified applicability. Leave shared integration and lifecycle completion to the designated convergence owner. Do not impersonate another writer when publishing rationale.

## Project Workflow

- Workflow Source: `builtin`
- Workflow Schema: `issue-spec`
- Workflow Config: `issue-spec/config.yaml`
- Read the workflow config once for project context, rules and references. Load only guidance.shared and the current phase's guidance.propose, guidance.apply or guidance.review. Paths are relative to the repository root. Project files supplement this shared workflow; do not edit generated skills to customize it.

Project workflow templates are declarative only. Active proposal, design, implement, SPEC, TASK, PROCESS, and QUESTION artifacts remain in the selected issue backend's issue-native storage; historical REVIEW and VERIFY artifacts are audit-only. Repository-mode durable specs are materialized and checked on the implementation branch.

The built-in phase sequence and canonical artifact carriers are authoritative. Project workflow context, rules, and artifact instructions may constrain work only within an existing step; they MUST NOT reorder or omit an enabled step or move a genuine unresolved decision out of its blocking typed QUESTION carrier. Keep the enabled phase order: persist the phase issue body, perform its first QUESTION discovery/create pass, then author the selected next typed children. Issue-body prose never carries an open decision.
