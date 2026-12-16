<!--
Copyright 2026 alibaba

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
-->

# Higress Console issue-spec workflow guide

This guide is the operational companion to
[the agent-assisted contribution policy](./agent-assisted-contributions.md).
Where the two disagree, the policy wins.

> Every command in this guide was checked against the `issue-spec` CLI build
> `v0.0.0-20261210024051-93915cce5f25` (2026-12-10), the build that generated
> the workflow artifacts committed under `.agents/` and `.claude/` in this
> repository. The command surface of that build differs from the build the
> upstream main repository documents; the differences are collected in
> [§4.4 What changed in this CLI build](#44-what-changed-in-this-cli-build).

The CLI ships the authoritative operational guidance for the artifacts
themselves. Read it before writing anything:

| File | Content |
|---|---|
| `.agents/skills/issue-spec-workflow/SKILL.md` | The umbrella protocol: read routing, phase order, the cutover boundary, ownership rules |
| `.agents/skills/issue-spec-workflow/references/progressive-reading.md` | How to read a change without dumping every comment body |
| `.agents/skills/issue-spec-workflow/references/planning-scope.md` | What a SPEC must define and what a Design/TASK must own |
| `.agents/skills/issue-spec-workflow/references/question-decisions.md` | How to author and record a QUESTION/ANSWER decision |
| `.agents/skills/issue-spec-workflow/references/implementation-review.md` | Implementation, self-test, and human review handoff |
| `.agents/skills/issue-spec-workflow/references/durable-maintenance.md` | Durable spec reconciliation — **not used here**, see §5 |
| `.agents/skills/issue-spec-workflow/references/workflow-feedback.md` | Reporting reproducible CLI/workflow friction |
| `.agents/skills/issue-spec-propose/SKILL.md` | Proposal/Design/SPEC/TASK authoring rules |
| `.agents/skills/issue-spec-apply/SKILL.md` | Implementation and handoff rules |
| `.agents/skills/issue-spec-github/SKILL.md` | When to use `gh` instead of the `issue-spec` CLI |
| `.agents/skills/issue-spec-feedback/SKILL.md` | The standalone feedback skill |

This guide does not repeat them. It covers what is specific to Higress
Console: which carrier belongs to which gate, what the console's build gates
are, and which CLI invocation does what.

### Placeholder convention

```sh
REPO=higress-group/higress-console   # target repository, owner/name is mandatory
P=<proposal-issue-number>            # Proposal Issue number
D=<design-issue-number>              # Design Issue number
I=<implement-issue-number>           # Implement Issue number (optional, see §0)
PR=<pull-request-number>             # the pull request you open
```

Every concrete issue number, file name, and SHA below is a **format example**,
not a value to copy.

---

## 0. Panorama

```
Developer                                          Maintainer
────────────────────────────────────────────────────────────────────
①  Create Proposal Issue  #P
    └─ problem, direction of the change, scope boundary
                                          ──────→ ②  Review the Proposal body
                                                  └─ comment "Proposal approved"
③  Register SPEC-${P}001 (confirmed)
    └─ requirement + scenarios
④  Create Design Issue  #D
    └─ how to change / Decisions / Verification Plan
                                          ──────→ ⑤  Review the Design + Verification Plan
                                                  └─ comment "Design approved"
⑥  Implement + open PR #PR
    └─ implement, run the gates, compare against a real gateway
⑦  Register TASK-${D}001 / TASK-${D}002 (done)
    └─ one implementation TASK + one verification TASK
⑧  Publish the SPEC ↔ TASK coverage edge (last registration step)
                                          ──────→ ⑨  Review the PR code
                                                  └─ approve
⑩  Fill in PR template sections IV / V
                                          ──────→ ⑪  Merge
```

Two different things constrain the order above, and it matters which is which:

- **The policy** (this repository's `docs/developers/agent-assisted-contributions.md`
  and `issue-spec/config.yaml`) requires that a maintainer approve the Proposal
  **and** the Design before implementation begins, and that the implementation
  TASKs be authorized by the approved Design.
- **The CLI** enforces the *mechanical* rules: a canonical typed body, a
  correct typed ID, a predecessor that really is a Proposal/Design issue of the
  same change, a TASK that covers at least one SPEC, and a coverage edge that
  resolves to the SPEC's canonical URL. The CLI does **not** check that a
  human approved anything, and it does not require a SPEC to exist before a
  Design Issue is created.

The **Implement Issue is optional**. It exists only when a concrete
coordination need justifies it; do not create one just to satisfy a command.

---

## 1. Prepare the environment (once)

### 1.1 Install the CLI

```sh
go install github.com/higress-group/issue-spec/cmd/issue-spec@v0.0.0-20261210024051-93915cce5f25
```

The `cmd/issue-spec` package path is mandatory. The module root carries no
`main` package, so the short form fails:

```sh
go install github.com/higress-group/issue-spec@v0.0.0-20261210024051-93915cce5f25
# go: module github.com/higress-group/issue-spec@... does not contain package github.com/higress-group/issue-spec
```

Pin the version. A contributor who installs a different build will meet a
different command surface.

Check what you actually installed:

```sh
issue-spec version
```

A binary built from a local checkout reports `development` / `revision=unknown`
plus a `requirements_skill_content_id` digest; that is the build identity, and
it is the value to compare against when you report an environment problem.
The module version pinned above is the source of truth for the command
surface described in this guide.

### 1.2 Authenticate

```sh
gh auth login          # if you are not signed in yet
gh auth status
issue-spec auth status --json
issue-spec doctor agent --repo "$REPO" --operation issue.read
```

`auth status` should list the `repo` scope. `doctor agent` is a read-only
capability probe: it reports whether the backend, the network, and the
credential can actually reach the repository for the operation you are about to
perform. Use it when a write fails for an unclear reason — it separates
"your token cannot see this repository" from "the payload is wrong".

> **Trap — token resolution order.** The CLI resolves a token as
> `ISSUE_SPEC_TOKEN` → `GH_TOKEN` → `GITHUB_TOKEN` → system keyring →
> credential file. Environment variables win over `gh auth login`, so a
> permanently exported `GH_TOKEN` produces a workflow that works on your
> machine and fails for a maintainer. Keep `GH_TOKEN` and `GITHUB_TOKEN`
> unset.

### 1.3 Validate the repository workflow configuration (read-only)

```sh
issue-spec workflow validate --repo "$REPO" --json
issue-spec workflow which --repo "$REPO" --json
```

`workflow validate` reports `workflow validation OK` and the resolved schema
(`issue-spec`). `workflow which` shows which configuration file the CLI
resolved — this repository keeps it in `issue-spec/config.yaml`, and it also
reports the artifact types the schema knows about.

To see what a machine-layer refresh *would* change, without writing anything:

```sh
issue-spec workflow update --repo "$REPO" --dry-run
```

Always dry-run first. In this build `workflow update` regenerates the
`.agents/skills/**` layer only, so a real run reports three changes:

```
update .agents/skills/issue-spec-workflow/release.json
remove .claude/commands/issue-spec/apply.md
remove .claude/commands/issue-spec/propose.md
workflow update: 3 changes, 0 conflicts, dry_run=true
```

A real run also rewrites the manifest, and it drops the slash commands this
repository ships.

### 1.4 Do not run `issue-spec init`

Contributors never run `issue-spec init` here, and neither should a maintainer
routinely. The workflow artifacts are already committed. What `init` does in
this build:

| Effect | Consequence |
|---|---|
| `--delivery` defaults to **`skills`**, so a default `init` regenerates `.agents/skills/**` and the `.claude/skills/*` symlinks | Any local edit to those files is **silently overwritten**; the files are CLI output, not yours to maintain |
| `.claude/commands/**` is written **only** with `--delivery commands` or `--delivery both` | The default `init` does not touch the slash commands this repository ships |
| Rewrites `.issue-spec/config.json` | Your connection/profile metadata is replaced (`repo`, `hostname`, `profile`, `version`) |
| Writes `issue-spec/config.yaml` **only** when `--language` is passed | The hand-written governance rules in this repository survive an `init` that does not pass `--language` |
| `--create-labels` now defaults to **true** | `init` writes repository labels unless you pass `--skip-labels` |
| `--install-global-prompts` now defaults to **false** | Unlike the older build, it no longer writes into your home directory unless you ask for it |
| `--plan` is a **self-hosted-only** flag | On the `github` profile it fails with `self-hosted init flags require a self-hosted --profile`. There is no preview mode on github.com — use `issue-spec workflow update --dry-run` (§1.3) to see what a refresh would change |
| `--language` is not applied with `--tools none` | With `--tools none`, `init` leaves the project workflow configuration untouched |

The generated layer is described by
`.agents/skills/issue-spec-workflow/release.json`, a sha256 manifest of the
generated files. If a generated file and the manifest disagree, the file was
edited by hand: regenerate it, do not patch it.

`--repo` is mandatory for every command below; omitting it fails with
`repo must be owner/name, got ""`.

---

## 2. Developer view

### 2.0 Artifact ownership

Two categories of text appear in the workflow. They are not
interchangeable, and only one of them constitutes approval.

| Artifact | Produced by | Meaning | Is it an approval? |
|---|---|---|---|
| "Proposal approved" / "Design approved" — a maintainer's comment on the issue | Maintainer, by hand | The two approval gates the policy requires | Yes |
| SPEC / TASK / QUESTION typed comments | The developer | Structured carriers for requirements and execution | No |
| `issue-spec status` output | The CLI | A machine-readable summary of what exists | No |

An agent asserting "the design is approved", or a green `issue-spec status`
line, is not maintainer approval.

The workflow schema knows **six** artifact types, and only these six:

| Artifact | Carrier | Owner |
|---|---|---|
| `proposal` | The Proposal Issue body | Developer writes, maintainer approves |
| `SPEC` | A typed comment on the Proposal Issue | Developer |
| `QUESTION` | A typed comment on the Proposal or Design Issue | Developer raises, human answers |
| `design` | The Design Issue body | Developer writes, maintainer approves |
| `TASK` | A typed comment on the Design Issue | Developer |
| `PROCESS` | A typed comment on the Implement Issue | Developer — **only** for managed coordination |

`REVIEW`, `VERIFY` and `ARCHIVE` are **historical only**. They are gone from
the schema, and the retired gates return `deprecated_workflow` before any
local, Issue, relationship, evidence, or provider mutation (§4.4).

The carriers answer three different questions: the Proposal Issue `#P` body
answers **why change** (Background / Goals / Scope) and carries the **SPEC**
(requirement + scenarios); the Design Issue `#D` body answers **how to change
and how to verify** (Decisions / Verification Plan) and carries the **TASKs**
(summary / checklist / evidence).

**One change point = one carrier set.** If a change has several genuinely
independent parts, run a separate Proposal → SPEC → Design → PR for each. One
Proposal covering several parts makes the approved scope ambiguous and leaves
reviewers unable to tell which comment belongs to which part.

### 2.1 Create the Proposal Issue

```sh
issue-spec issue create proposal --repo "$REPO" \
  --change <change-name> --body-file proposal.md \
  --title "Proposal: <subject>"
```

The first line of the body should carry the marker (the CLI adds it, but
writing it explicitly is more predictable):

```markdown
<!-- issue-spec:issue=proposal change=<change-name> version=1 -->
```

| Section | What to write |
|---|---|
| Background | the symptom, how to reproduce it, why it is worth changing |
| Goals | what this change is meant to achieve |
| Scope | **what this change explicitly does not do** |
| Related Specs Analysis | new configuration needed, existing contracts reused |
| Existing Assumptions Impact | compatibility impact and downstream effects |

The five sections are advisory — an empty one is an info-level
`authoring_incomplete` diagnostic and does not block creation — but
`## Scope` decides the review width of everything that follows, and
`## Existing Assumptions Impact` is where compatibility risk has to be visible.
Do not leave them empty and do not park a placeholder in them.

To revise the body later, run `issue-spec issue update --repo "$REPO" --issue
"$P" --body-file proposal.md --summary "<what changed>"`; it replaces the body
and appends an update-summary comment.

Before opening a new Proposal, look for an existing one:

```sh
issue-spec search issues --repo "$REPO" --query "<change name>" --scope proposal --state all
```

`--scope proposal` searches Proposal titles and bodies; `--scope discussion`
searches all issues and their comments. The default scope is `proposal`.

### 2.2 Wait for maintainer approval of the Proposal

A maintainer comments "Proposal approved" or asks for changes. **Do not start
implementing before that** — the policy requires it. That comment approves the
**Proposal Issue**, not the SPEC: the policy has exactly two approval gates.
Requirements about how the SPEC must be written are normally given in the
approval comment itself or in a follow-up comment.

### 2.3 Register the SPEC

The SPEC is a typed comment on the **Proposal Issue**. Generate the canonical
body from structured JSON — do not hand-write its marker or layout:

```sh
issue-spec comment generate --type SPEC --id "SPEC-${P}001" --status confirmed \
  --scope "<one line: what this SPEC constrains>" --input-file spec.json \
  | issue-spec comment upsert --repo "$REPO" --issue "$P" \
      --type SPEC --id "SPEC-${P}001" --status confirmed \
      --scope "<one line: what this SPEC constrains>" --body-file -
```

`spec.json` (field names match the CLI struct tags exactly):

```json
{
  "requirement": {
    "title": "<requirement title>",
    "text": "<requirement body, MUST / SHALL wording>"
  },
  "scenarios": [
    {
      "title": "<scenario title>",
      "when": "<trigger>",
      "then": "<machine-checkable result>"
    }
  ]
}
```

The generator refuses to emit a noncanonical body:

```
generate typed comment: generated SPEC body is not canonical: missing normative MUST or SHALL language
```

- `requirement.text` **must** contain `MUST` or `SHALL`.
- Every path the implementation touches needs a requirement or a scenario. The
  SPEC is where implementation traceability ends; a path in neither traces to
  nothing.
- The generated body carries the visible header, including
  `Status: <status>` and a `Links:` block whose keys are `Proposal Issue`,
  `Design Issue`, `Implement Issue`, `Related Comments`, `PR`. Fill the ones
  you know; leave the rest as `N/A`.
- `--status confirmed` is the developer's own sign-off that the carrier is
  settled. It is not a maintainer approval.

Once the body already carries a visible header, the `--status` flag of
`comment upsert` no longer sets the visible status — the header in the body
file wins. Use `comment transition` to move a carrier's status (§2.7).

### 2.4 Create the Design Issue

```sh
issue-spec issue create design --repo "$REPO" \
  --change <change-name> --proposal "$P" --body-file design.md \
  --title "Design: <subject>"
```

`--proposal` is required, and the CLI validates the predecessor: the Proposal
Issue must carry exactly one supported issue-spec marker whose kind is
`proposal`, whose change name matches yours, and whose marker version is `1`.
A mismatch fails with `invalid proposal predecessor: ...` and no issue is
created. The same check applies to `issue create implement --design "$D"`.

`design.md` is the body you pass with `--body-file`. The CLI's own Design
template — the one `issue-spec issue create design` generates when you do not
supply a body — has this structure, with **exact** second-level headings:

```markdown
<!-- issue-spec:issue=design change=<change-name> version=1 -->

# Design: <change-name>

## Question Convergence Check
## Current Implementation Locations
## Involved Modules
## Impact Scope
## Unaffected Modules
## Search Entry Points / Key Files
## Risk Hotspots
## Candidate Plans
## Decisions
## Rejected Alternatives
## Test Strategy and Acceptance Criteria
## Rollout / Rollback Notes
## Confirmation Checklist
```

The CLI's template also emits a `## Human Review Projection` section, but only
when HTML review is enabled. This repository sets `html_review.enabled: false`
in `issue-spec/config.yaml`, so that heading does not appear here.

The CLI's own completeness check is **advisory**: it looks at four of those
headings only — `Current Implementation Locations`, `Impact Scope`,
`Candidate Plans` and `Decisions` — and reports a missing or empty one at
`info` level. It never produces a blocking gate or an error, so a Design
without one of them is still created. It does match `## <section>` **line by
line**: merging two sections into `## Impact Scope and Decisions` makes the
CLI report both `Impact Scope` and `Decisions` as empty, and adding a word to
a heading does the same for that section. The diagnostics are info-level and do
not block, but they hide content you have already written. If there is only one
candidate plan, write "there is only one way to do this" and why — an empty
section and a missing section look identical to the checker.

**Repository policy requirement — `## Verification Plan`.** The CLI neither
generates nor checks a heading by that name; it is not part of the CLI's
template and not part of its advisory check. It is this repository's own
policy requirement (§0), and it is the core of the maintainer's approval. Add
a `## Verification Plan` section to the Design body, in addition to the
sections above, naming the concrete gates from §5 — the backend package build
and its unit tests, the frontend lint run, the plugin snapshot render test,
the review of the console configuration surface the change touches, and the
decisive runtime evidence against a real Console and a real gateway — with
exact copyable commands, fixed inputs, and machine-checkable assertions. A
Design that omits it does not satisfy the policy, whatever the CLI reports.

If the implementation and its experiments both predate the Design, the Design
body must say so: the policy forbids fabricating retroactive approval. Write
"the implementation and the experiments below both predate this Design; this is
a backfilled record, not a prior approval", and leave the matching PR time
items unticked.

### 2.5 Wait for maintainer approval of the Design

A maintainer comments "Design approved". The repository's habit is to raise
revision comments first and give the approval separately afterwards, so the
approval point in time is unambiguous.

### 2.6 Implement and open the PR

Ordinary development, plus: run every applicable gate from §5 and record the
exact command and result; produce the decisive runtime evidence against a real
Console and a real gateway; package the evidence and record its SHA-256.

### 2.7 Register the TASKs and complete them

TASKs live on the **Design Issue**. Register at least one implementation TASK
and one verification TASK.

Generate the canonical body from JSON (the generator renders every checklist
item **unchecked**):

```sh
issue-spec comment generate --type TASK --id "TASK-${D}001" --status draft \
  --scope "implementation" --input-file implementation-task.json > task-draft.md
```

The generated body has an `### Implementation Checklist`, an
`### Execution Planning` block and a `### Covers` list. `implementation-task.json`
must name the SPECs the TASK covers:

```json
{
  "title": "implement the provider token append",
  "summary": "Append the token instead of replacing the stored credential.",
  "checklist": ["Register the append path", "Test that both tokens survive"],
  "covers": ["SPEC-123001"],
  "execution_planning": {
    "owned_areas": ["backend/**"],
    "shared_touchpoints": [],
    "dependencies": [],
    "coupling": "low: one service boundary",
    "execution_mode": "single-owner",
    "complexity": "small: implement and test in one task"
  }
}
```

Then register it. The TASK upsert needs the `--covers-issue` flag that names
the issue holding the SPECs, and the CLI resolves the canonical SPEC URLs into
the TASK's `Related Comments` for you:

```sh
issue-spec comment upsert --repo "$REPO" --issue "$D" \
  --type TASK --id "TASK-${D}001" --status draft \
  --scope "implementation" --covers-issue "$P" --body-file task-draft.md
```

The flag applies to `--type TASK` only — on a SPEC the CLI answers
`--covers-issue only applies to --type TASK, got "SPEC"`. The CLI also rejects
a TASK upsert whose `### Covers` names SPEC targets without it:

```
--covers-issue is required when TASK ### Covers names canonical SPEC targets
```

**To complete a TASK** the canonical body is owned by the CLI. Do not hand-edit
the typed comment in the GitHub UI, and do not silently re-upsert a body whose
status line you typed yourself. The sanctioned path is:

1. Read the current canonical body back:

```sh
issue-spec comment get --repo "$REPO" --issue "$D" \
  --id "TASK-${D}002" --json --include-body
```

2. Edit the **content** locally: update the summary with the exact commands,
   results, evidence links and hashes, and mark the completed checklist items
   `[x]`. Leave the visible `Status:` line as it is.
3. Write the edited body back with the same upsert and the same `--covers-issue`
   flag used for the registration, so the canonical SPEC URLs are re-published
   in the `Related Comments` links.
4. Move the carrier's visible status with `comment transition`, guarded by the
   digest of the body you just observed:

```sh
issue-spec comment transition --repo "$REPO" --issue "$D" \
  --id "TASK-${D}002" --to done \
  --expected-digest <sha256-of-the-observed-body> --allow-nonatomic
```

- `comment transition` is the sanctioned way to move a carrier to `done`. It
  refuses a stale digest instead of overwriting another writer's change:
  `comment body digest conflict: expected=... current=...`. Re-read the
  comment and retry when that happens.
- `--allow-nonatomic` is required on GitHub.com: GitHub does not advertise the
  conditional-comment-mutation capability, so the CLI fails closed and refuses
  to write without it (`conditional transition unsupported; no write
  performed`). The digest guard is what protects the single-writer case.
  `--expected-version` is not available on GitHub.com — it needs a
  conditional backend, and only the self-hosted server advertises one.
- The generator renders **only unchecked** boxes (`- [ ]`), so marking work as
  finished requires the manual edit described above.
- `--agent-session` is deprecated in this build and is ignored; use `--agent`
  if you want a non-default logical agent identity in the visible header.
- `comment list --json` returns parsed metadata rather than the comment body.
  List the comments on the Design Issue to see what exists —
  `issue-spec comment list --repo "$REPO" --issue "$D" --type TASK --json` —
  and use `issue-spec comment get` for the body.

### 2.8 Publish the SPEC ↔ TASK coverage edge

The TASK is the sole writer of its SPEC coverage edge: the CLI resolves the
canonical SPEC URLs into the TASK's `Related Comments` and never fans a
reverse edge out across the SPEC comments. So the coverage edge is published by
the TASK upsert itself, using `--covers-issue` (§2.7).

`issue-spec link` remains available for an explicit owner-oriented write:

```sh
issue-spec link --repo "$REPO" \
  --from "SPEC-${P}001" --from-issue "$P" \
  --to "TASK-${D}001" --to-issue "$D" \
  --allow-nonatomic --expected-digest <sha256-of-the-observed-owner-body>
```

The command writes the **owner end only** — for a SPEC ↔ TASK pair the owner is
the TASK comment, because the CLI resolves the sole writer of the
`task-covers-spec` relationship semantically (the TASK whose `### Covers`
section names the SPEC) — and it reports `reverse writes: 0`. It does **not**
patch both ends: publishing the reverse edge on the SPEC comment is a
separate, explicit write that you perform yourself. On github.com the command
fails closed without the two flags, because GitHub does not advertise the
conditional-comment-mutation capability:

```
conditional mutation unsupported; --allow-nonatomic and --expected-digest are required
```

`--expected-digest` must be the digest observed on the owner comment — the
same kind of guard `comment transition` uses (§2.7). Full order, including the
`Links` backfill:

```
①  Register the SPEC                       → the requirement lives on #P
②  Register TASK-${D}001 / TASK-${D}002    → with --covers-issue, so the
                                              canonical SPEC URLs land in the
                                              TASK's Related Comments
③  Backfill the SPEC's Links and write it back once → add Design Issue / PR
④  issue-spec link (optional)              → only if you want the reverse
                                              edge on the SPEC as well; this
                                              writes the owner (TASK) end
                                              only, so the reverse edge on the
                                              SPEC is still a separate
                                              explicit write
```

Step ③ must not drop the `Related Comments` that step ② added, otherwise the
coverage edge is erased (§4.5).

### 2.9 Self-check

```sh
issue-spec status --repo "$REPO" --proposal "$P" --design "$D" --json
```

Use `status` rather than `verify-links` for the routine self-check (§4.1).

- `counts` holds the per-type artifact status counts (e.g.
  `SPEC: {confirmed: N}`, `TASK: {done: N}`).
- `traceability.errors` lists the traceability errors, e.g.
  `TASK-124001 must cover at least one SPEC` or
  `TASK-124001 coverage for SPEC-123001 is missing its canonical SPEC URL`.
- `next_gates` names the next outstanding gate(s), e.g.
  `malformed typed comments must be regenerated, migrated, or superseded`.
- `gate.ready` tells you whether the selected gate is satisfied.

Target state: SPEC `confirmed`, TASKs `done`, `traceability.errors` empty, no
pending item in `next_gates`.

Two variants are available:

```sh
issue-spec status --repo "$REPO" --proposal "$P" --gate proposal --json
issue-spec status --repo "$REPO" --proposal "$P" --design "$D" --gate design --json
issue-spec status --repo "$REPO" --proposal "$P" --design "$D" --implement "$I" \
  --gate implement --json --summary
```

`--gate design` requires `--design`, `--gate implement` requires `--design`
**and** `--implement`. `--summary` requires `--json` and prints the compact
versioned projection instead of the full report.

### 2.10 Fill in the PR template

Section IV, "Agent participation and issue-spec gate":

| Field | What to write |
|---|---|
| Agent participation | the tier that actually applies |
| Approved Proposal Issue URL | the Proposal Issue link plus the approval comment link |
| Approved Design Issue URL | the Design Issue link plus the approval comment link |
| Maintainer approval link(s) | permalinks of the two approval comments |
| Authorized implementation TASK link(s) | permalinks of the implementation TASKs |
| Verification Plan and verification TASK/evidence link(s) | the Verification Plan anchor, the verification TASK, the evidence package |

Section V, "How to verify it":

| Field | What to write |
|---|---|
| Test and deterministic rerun commands | exact, copyable commands |
| Environment and configuration | OS and architecture, JDK 21, Node 16, Python 3 |
| Exact tested revision, configuration, and expected/actual results | full source SHA, the configuration used, expected and actual output |
| Baseline reproduction evidence for bug fixes | required for bug fixes; otherwise N/A with a reason |
| Fixed-version verification evidence for bug fixes | as above |
| Configuration surface review | required whenever the change touches `backend/console/src/main/resources/application.properties` or a `higress-console.*` configuration key |

The three timed obligations must be answered honestly. In a retroactive
backfill, "Before implementation began" cannot truthfully be ticked — the
implementation really did come first. Leave it unticked, select
"Noncompliant", and explain the retroactive acknowledgement in the gate-status
explanation. Do not backdate an approval.

---

## 3. Maintainer view

### 3.1 Review the Proposal

- [ ] The problem is described clearly, with a reproduction.
- [ ] `## Scope` explicitly lists what is **not** changed — this is the
      boundary every later review comment will be judged against.
- [ ] Compatibility impact is declared.
- [ ] It does not duplicate an existing issue.

The approval comment must state, from the maintainer's own account: the
approved direction and its boundary; whether the implementation preceded the
approval (a retroactive acknowledgement, not prior approval) and what evidence
was reviewed; and the next step — the SPEC/TASK registration and verification
records required by the Design's Verification Plan.

Close maintainer feedback at the carrier that was named — neither repeat it in
every carrier nor fix only one and call it closed:

| Feedback type | Carrier |
|---|---|
| Requirement not written as a traceable spec | SPEC comment on the Proposal Issue |
| Scope too narrow, sibling paths missed | Proposal Issue `## Scope` |
| Compatibility impact undeclared | Proposal Issue `## Existing Assumptions Impact` |
| Implementation scope widened | Proposal Issue `## Scope` **and** the SPEC scenario |
| Approach and trade-offs | Design Issue `## Impact Scope` / `## Candidate Plans` / `## Decisions` |
| Verification coverage insufficient | Design Issue `## Verification Plan` |
| Evidence links, exact commands, hashes | PR template section V |
| User-visible compatibility impact | PR sections I / VI |

The most common miss is fixing the Design while the Proposal's `## Scope` and
`## Existing Assumptions Impact` stay stale — readers entering from the PR
never see that the output behaviour changes.

### 3.2 Review the SPEC

> **There is no separate approval gate here.** The SPEC is a developer-written
> carrier; its `status: confirmed` is a field the developer wrote. Review the
> **content** and land the conclusion elsewhere: either fold it into the
> "Proposal approved" comment (stating that the SPEC was reviewed and matches
> the approved scope), or raise revision comments and ask for an update before
> approving. **Do not post "SPEC approved"** — that reads as a third gate that
> does not exist.

```sh
issue-spec comment list --repo "$REPO" --issue "$P" --type SPEC --json
```

- [ ] The requirement contains `MUST`/`SHALL` normative wording.
- [ ] Every scenario has a verifiable WHEN/THEN.
- [ ] The scenarios cover the real risk surface, not generic statements.
- [ ] They agree with the Proposal's `## Scope`.

If the Design widened the implementation scope beyond the approved Proposal
scope, the implementation traces to no SPEC. Either update the Proposal's
`## Scope` and the SPEC's requirement and scenario and ask the maintainer to
confirm the widened scope again, or declare in the Design that the path stays
out of scope and give the number of the separate Proposal that tracks it.
Record the split in the Design's `## Decisions` either way.

### 3.3 Review the Design

This is the most important step.

- [ ] The approach is concrete down to file and function level.
- [ ] What is **not** changed is listed explicitly.
- [ ] The Verification Plan is executable: exact commands, fixed inputs,
      explicit round counts, machine-checkable assertions.
- [ ] Baseline and candidate use the same toolchain and configuration.
- [ ] The evidence can be reproduced independently and carries a SHA-256.
- [ ] Cleanup requirements are stated (no leftover containers, ports, or
      threads).
- [ ] Pre-existing problems unrelated to this change are listed honestly, with
      the boundary of what the evidence actually proves.
- [ ] In a retroactive scenario, the Design says the implementation predates
      it.

The approval comment must state: the confirmed approach, Verification Plan, and
evidence chain, plus what was actually reviewed; that the implementation and
verification TASKs are to be registered per this Design, each TASK covering
the applicable SPECs so that the coverage edge resolves to the canonical SPEC
URL, and the TASK summary carrying the exact commands, results, evidence links,
and hashes with status `done`; and, in a retroactive scenario, that the
implementation predates the Design, so "Before implementation began" stays
unticked and merging waits for the TASKs.

> The typed comments are owned by the CLI. Do not repair a carrier by editing
> it in the GitHub UI — ask the author to re-publish it, or do it yourself with
> the CLI.

### 3.4 Review the code

Standard code review, unrelated to issue-spec. Close each comment and mark it
resolved before merging.

### 3.5 Confirm the gate is closed

```sh
issue-spec status --repo "$REPO" --proposal "$P" --design "$D" --json
```

- [ ] The Proposal is approved.
- [ ] The SPEC is `confirmed`.
- [ ] The Design is approved.
- [ ] The implementation TASK and the verification TASK are both `done`.
- [ ] PR template section IV is complete.
- [ ] PR template section V evidence is complete (source SHA, commands,
      results, and the configuration surface review where applicable).
- [ ] `traceability.errors` is empty and `next_gates` has no pending item.
- [ ] The approval was published from the maintainer's own account — an
      author or an agent cannot self-approve.

---

## 4. Common traps

### 4.1 The gates the CLI actually enforces

The CLI enforces mechanical validity, not approval. The blocking diagnostics
it reports are:

| Code | Meaning | How to clear it |
|---|---|---|
| `artifact.noncanonical` | The typed body does not match the canonical layout | Regenerate with `comment generate` and write it back; `status` reports "malformed typed comments must be regenerated, migrated, or superseded" |
| `spec.status.invalid` | A SPEC is not `confirmed` (or `done`) | Move it with `comment transition --to confirmed` |
| `question.blocked` | A QUESTION has no effective answer or resolution | Answer it with `question answer` or resolve it with `question resolve` |
| `traceability.invalid` | A TASK covers an unknown SPEC, or the coverage edge is missing | Fix the `### Covers` list and re-publish the TASK with `--covers-issue` |
| `workflow.invalid` / `workflow.unknown` | The project workflow config does not validate | `issue-spec workflow validate --repo "$REPO" --json` |

`next_gates` is the flattened list of these messages; `gate.ready` is the
single yes/no answer for the selected gate.

Two creation rules are hard blocks:

| Rule | Error |
|---|---|
| `issue create design` needs `--proposal`, and that issue must really be a Proposal of the same change | `invalid proposal predecessor: ...` |
| A TASK upsert whose `### Covers` names SPEC targets needs `--covers-issue` | `--covers-issue is required when TASK ### Covers names canonical SPEC targets` |

Everything else is a policy gate (§0), enforced by humans and by the PR
template, not by the CLI.

The Implement Issue is optional. `verify-links` accepts
`--proposal`/`--design`/`--implement`; do not create a placeholder Implement
Issue merely to satisfy a command.

### 4.2 `Related Comments` and the TASK coverage edge

This is the most frequent mistake. The symptoms:

```
TASK-124001 must cover at least one SPEC
TASK-124001 covers unknown SPEC SPEC-123001
TASK-124001 coverage for SPEC-123001 is missing its canonical SPEC URL
```

A TASK must name at least one SPEC in its `### Covers` section, that SPEC
must exist and be a SPEC, and the TASK's `Related Comments` must carry the
canonical URL of that SPEC comment. The `--covers-issue` flag on the TASK
upsert resolves those URLs for you; a manual approval permalink in `Related
Comments` resolves to nothing and leaves the traceability error in place.

| Carrier | `Related Comments` must point at |
|---|---|
| TASK | the canonical URL of the SPEC comments it covers |
| SPEC | the artifact links, if you publish the reverse edge yourself — `issue-spec link` writes the owner (TASK) end only, so the SPEC-side edge is a separate explicit write (§2.8) |

Put a maintainer approval permalink in the TASK's summary body or in a
separate ordinary comment instead. The trap is easy to fall into because,
before the TASKs exist, the only "related comment" the author can think of is
the approval comment. Register the TASKs first, publish the coverage edge,
then backfill the SPEC's `Links` — and keep only artifact links in
`Related Comments`.

### 4.3 Do not use `--allow-noncanonical`

```sh
--allow-noncanonical   # write-time migration bypass only, no durable approval
```

The CLI warns explicitly that the flag "does not create durable approval;
status, verify, and archive keep reporting the noncanonical state". Fix the
body instead — for a SPEC, that usually means adding `MUST` or `SHALL` to
`requirement.text`.

### 4.4 What changed in this CLI build

The main repository's documentation and the pre-upgrade notes in this
repository describe a different command surface. This build replaces it. Three
things are easy to get wrong: a command can be **retired but still present**,
it can be **present but missing from `--help`**, and it can be **not
supported by the generator**.

**Retired but still present.** These commands still exist and still parse;
they are *gated*, not deleted. Each one answers with a structured refusal and
performs no mutation — it returns `deprecated_workflow` before any local,
Issue, relationship, evidence, or provider mutation:

```
{"ok":false,"code":"deprecated_workflow","command":"pr rationale",
 "message":"pr rationale belongs to the retired final-evidence workflow and performs no mutation",
 "replacement":"provider-native discussion"}
```

| Command | Use instead |
|---|---|
| `issue-spec pr rationale` | Provider-native discussion (`gh pr comment`) |
| `issue-spec review finding` | Provider-native review |
| `issue-spec review reply` | Provider-native review |
| `issue-spec review sync` | Provider-native review |
| `issue-spec archive durable-spec` | `issue-spec durable-spec preview\|apply\|check\|detail` |
| `issue-spec verify` | The project tests and the human review handoff |

The whole `review`, `archive` and `verify` groups behave the same way, and the
`REVIEW`/`VERIFY`/`ARCHIVE` artifact types are gone from the workflow schema.
The retired gates are audit-only history: a reader following the older
documentation finds the command, but it refuses to run.

**Not supported by the generator.** `comment generate` accepts `SPEC`, `TASK`
and `PROCESS` only:

```
unsupported --type "QUESTION" for comment generate; supported types: SPEC, TASK, PROCESS
unsupported --type "REVIEW" for comment generate; supported types: SPEC, TASK, PROCESS
```

A QUESTION is created with `issue-spec question create`, not with the
generator. (`comment generate --example` is narrower still — it prints an
example for `SPEC` and `TASK` only.)

**Present but not listed in `--help`.** Two surfaces work in this build even
though the top-level `--help` does not list them, and older notes claim they
do not exist. Both are used in §2.7, so use them:

| Command | Notes |
|---|---|
| `issue-spec comment get --repo "$REPO" --issue "$D" --id "TASK-${D}002" --json --include-body` | Reads one typed comment: metadata, links, the representation digest, and — with `--include-body` — the exact remote Markdown. `--comment-id` addresses the provider comment id from a prior read; `--include-all-links` returns every link instead of at most ten per relation. A missing ID is a domain error (`typed comment X was not found on issue #1`), not an "unknown command" error |
| `issue-spec comment upsert --repo "$REPO" --issue "$D" --type TASK --id "TASK-${D}001" --status draft --scope "implementation" --covers-issue "$P" --body-file task.md` | The TASK coverage flag. It names the issue holding the SPEC comments listed in `### Covers`, and the CLI resolves the canonical SPEC URLs into the TASK's `Related Comments`. It applies to `--type TASK` only — on a SPEC the CLI answers `--covers-issue only applies to --type TASK, got "SPEC"` |

**New in this build** and worth knowing about:
`issue-spec version`, `issue-spec doctor agent`,
`issue-spec issue list|close|reopen`,
`issue-spec comment create|edit|delete`,
`issue-spec comment transition`, `issue-spec question answer`,
`issue-spec projection validate|upsert`,
`issue-spec durable-spec preview|apply|check|detail`,
`issue-spec workflow update`,
`issue-spec workflow workspace prepare|inspect|complete|integrate|reconcile|cleanup`,
`issue-spec read issue|pr`, `issue-spec code-change attach|link-process`,
`issue-spec requirements setup|status`, `issue-spec role complete`,
`issue-spec runner serve`, and the global `--profile` flag.
`issue-spec search issues` and `issue-spec issue create simple` are also part
of the current surface:

| Command | Notes |
|---|---|
| `issue-spec search issues --repo "$REPO" --query "<text>" --scope proposal\|discussion --state all --page 1 --limit 10` | Searches Proposal titles/bodies (`--scope proposal`, the default) or all issues and comments (`--scope discussion`). `--scope discussion` cannot be combined with `--source issue` or `--stage`; the default `--source all` is fine |
| `issue-spec issue create simple --repo "$REPO" --title "..." --body-file report.md` | An ordinary issue that carries no Proposal/Design semantics — the right carrier for an unconfirmed investigation or a feedback report |

This repository leaves `durable_specs` unset, so the `durable-spec` family is
**not** part of the workflow here even though the commands exist. The Proposal
Issue and the Design Issue are the carriers.

### 4.5 Link after upsert

An upsert replaces the whole comment body. A body written without the
`Related Comments` links drops them, and the CLI says so:

```
warning: TASK TASK-124001 on issue #124 dropped 1 Related Comments link(s): https://...
```

Correct order: generate and register the SPEC → register the TASKs with
`--covers-issue` (so the canonical SPEC URLs land in `Related Comments`) →
write the finished TASK body back with the same `--covers-issue` flag → then
backfill the SPEC's `Links` and write it back once, keeping the `Related
Comments` that the coverage step added.

---

## 5. Console specifics

The Higress Console does not run plugin code itself and has no local
Kubernetes cluster to test against, so the runtime-verification evidence the
main repository asks for does not exist here. Use this instead:

| Concern | Console answer |
|---|---|
| Backend build, unit tests, static analysis | `mvn clean package -f ./backend/pom.xml -Dpmd.language=en` from the repository root, on JDK 21. The package phase runs the backend unit tests together with the PMD and Checkstyle gates |
| Backend formatting | Not a build gate. No pom in this repository declares a formatter plugin; `backend/style/higress_formatter.xml` is the Eclipse Code Formatter configuration for the IDEA "Adapter for Eclipse Code Formatter" plugin, so formatting is a manual, developer-side step |
| Backend bytecode target | Java 8 (`<release>8</release>`). No Java 9+ syntax in new code |
| Frontend gate | `npm install && npm run lint` inside `frontend/`, on Node 16 |
| Frontend unit tests | There is none. Assert pure functions by running the TypeScript file directly under Node |
| Configuration surface | The Console has no ORM layer — it reads its configuration from Spring properties and from the Kubernetes ConfigMap that `ConfigService` reads, not from a database. Review `backend/console/src/main/resources/application.properties` together with the `higress-console.*` keys declared in `backend/console/src/main/java/com/alibaba/higress/console/constant/SystemConfigKey.java`, and verify the change by starting the Console and observing the resulting configuration — the unit tests do not cover it |
| Plugin snapshot | `python3 tools/test_render_plugin_snapshot.py` from the repository root |
| Not a gate | `npm run check-i18n` — the baseline already fails on unmodified `main` |
| Decisive runtime evidence | The real Console against a real gateway: create or edit the provider, save, and confirm the gateway-side configuration |
| Hashed evidence object | The persisted configuration fragment, redacted, or the captured page assertion output — never a plugin binary |

The full list with the reasoning behind each entry is in
[the policy](./agent-assisted-contributions.md#higress-console-control-plane-fixes).

Two console-specific notes on the CLI side:

- The backend unit tests never load the Spring context (the `@SpringBootTest`
  class in `backend/console/src/test/java/com/alibaba/higress/console/HigressConsoleApplicationTests.java`
  declares no test method), so a green suite says nothing about whether the
  Spring properties or the ConfigMap took effect. Starting the Console and
  observing the resulting configuration is part of the Verification Plan, not
  an optional extra.
- The frontend has no test framework, and `check-i18n` is not a CI gate. Do
  not cite either as verification evidence.

---

## 6. Command cheat sheet

All commands are run from the repository root and target
`higress-group/higress-console`.

```bash
# ── read-only self-checks ─────────────────────────────
issue-spec version
issue-spec auth status --json
issue-spec doctor agent --repo higress-group/higress-console --operation issue.read
issue-spec workflow validate --repo higress-group/higress-console --json
issue-spec workflow which  --repo higress-group/higress-console --json
issue-spec workflow update --repo higress-group/higress-console --dry-run
issue-spec search issues --repo higress-group/higress-console --query "text" --scope proposal --state all
issue-spec read issue --repo higress-group/higress-console --issue "$P"
issue-spec issue list --repo higress-group/higress-console --state all --json
issue-spec comment list --repo higress-group/higress-console --issue "$D" --type TASK --json
issue-spec status --repo higress-group/higress-console --proposal "$P" --design "$D" --json
issue-spec verify-links --repo higress-group/higress-console --proposal "$P" --design "$D" --json

# ── developer: create the carriers ─────────────────────
issue-spec issue create proposal --repo higress-group/higress-console \
  --change descriptive-change-name --body-file proposal.md
issue-spec issue create design --repo higress-group/higress-console \
  --change descriptive-change-name --proposal "$P" --body-file design.md
issue-spec issue create implement --repo higress-group/higress-console \
  --change descriptive-change-name --design "$D" --body-file implement.md
issue-spec issue update --repo higress-group/higress-console --issue "$P" \
  --body-file proposal.md --summary "what changed"

# ── developer: register typed comments ─────────────────
# The generated body carries the visible Status line, so generate it with the
# status the carrier must end in. To move an existing carrier later, use
# comment transition (shown below), not another upsert.
issue-spec comment generate --type SPEC --id "SPEC-${P}001" --status confirmed \
  --scope "proposal requirements" --input-file spec.json \
  | issue-spec comment upsert --repo higress-group/higress-console --issue "$P" \
      --type SPEC --id "SPEC-${P}001" --status confirmed \
      --scope "proposal requirements" --body-file -

# ── developer: register the TASKs ───────────────────────
# --covers-issue names the issue holding the SPECs; the CLI resolves the
# canonical SPEC URLs into the TASK's Related Comments. TASK only.
issue-spec comment generate --type TASK --id "TASK-${D}001" --status draft \
  --scope "implementation" --input-file implementation-task.json > task-draft.md
issue-spec comment generate --type TASK --id "TASK-${D}002" --status draft \
  --scope "verification" --input-file verification-task.json > verification-task.md

issue-spec comment upsert --repo higress-group/higress-console --issue "$D" \
  --type TASK --id "TASK-${D}001" --status draft \
  --scope "implementation" --covers-issue "$P" --body-file task-draft.md
issue-spec comment upsert --repo higress-group/higress-console --issue "$D" \
  --type TASK --id "TASK-${D}002" --status draft \
  --scope "verification" --covers-issue "$P" --body-file verification-task.md

# ── developer: read a typed comment back ────────────────
issue-spec comment get --repo higress-group/higress-console --issue "$D" \
  --id "TASK-${D}002" --json --include-body

# ── developer: move a carrier's status ─────────────────
issue-spec comment transition --repo higress-group/higress-console --issue "$D" \
  --id "TASK-${D}002" --to done \
  --expected-digest <sha256-of-the-observed-body> --allow-nonatomic

# ── link the SPEC to the TASKs (after the upserts) ─────
# The CLI writes the owner (TASK) end only. --expected-digest is the digest
# observed on that owner comment.
issue-spec link --repo higress-group/higress-console \
  --from "SPEC-${P}001" --from-issue "$P" \
  --to "TASK-${D}001" --to-issue "$D" \
  --allow-nonatomic --expected-digest <sha256-of-the-observed-owner-body>

# ── blocking questions (optional) ──────────────────────
issue-spec question create --repo higress-group/higress-console \
  --issue "$D" --id "QUESTION-${D}001" --question "..."
issue-spec question resolve --repo higress-group/higress-console \
  --issue "$D" --id "QUESTION-${D}001" --resolution-file resolution.md
```

ID rule: `<TYPE>-<issue><three-digit sequence>`. The sequence is allocated per
(target issue, target type) from 001 to 999. It never crosses issues and
historical IDs are never renumbered. The first SPEC on Proposal Issue `123` is
`SPEC-123001`; the first TASK on Design Issue `124` is `TASK-124001`; the
first QUESTION on Design Issue `124` is `QUESTION-124001`, and the first
ANSWER answering it is `ANSWER-124001`. New writes reject an ID whose issue
prefix does not match the target issue.

The block above shows the initial registration state. The required final states
are `confirmed` for the SPEC (§2.3) and `done` for the TASKs (§2.7).

---

## 7. A compliant timeline

The order below is what the flow requires; the spacing between steps is up to
you.

| # | Action | Carrier | Producer |
|---|---|---|---|
| 1 | Create the Proposal Issue | `#P` | Developer |
| 2 | **"Proposal approved"** | comment on `#P` | Maintainer |
| 3 | Register the SPEC (`confirmed`) | `#P` / `SPEC-${P}001` | Developer |
| 4 | Create the Design Issue | `#D` | Developer |
| 5 | **"Design approved"** | comment on `#D` | Maintainer |
| 6 | Implement and open the PR | PR `#PR` | Developer |
| 7 | Register the implementation TASK and the verification TASK (`done`) | `#D` / `TASK-${D}001`, `TASK-${D}002` | Developer |
| 8 | `--covers-issue` on the TASK upsert publishes the SPEC ↔ TASK edge | both comment bodies | Developer (CLI) |
| 9 | Backfill the SPEC's `Links` and write it back once | `#P` / `SPEC-${P}001` | Developer |
| 10 | Fill in PR template sections IV and V, including the evidence hashes | PR `#PR` | Developer |
| 11 | Review, close every comment, approve | PR `#PR` | Maintainer |

> **The usual misordering** is implementation and verification running ahead of
> the carriers. When that happens, do not backdate an approval: mark the
> Design honestly ("the implementation and the experiments below both predate
> this Design; this is a backfilled record"), leave the matching PR time items
> unticked, and explain the retroactive acknowledgement in the gate-status
> explanation.

---

## 8. Related documents

| Document | Content |
|---|---|
| [`../../AGENTS.md`](../../AGENTS.md) | The gate, the repository layout, and the build/verification gates for agents |
| [`./agent-assisted-contributions.md`](./agent-assisted-contributions.md) | **The policy** — it wins when it conflicts with this guide |
| [`../../CONTRIBUTING.md`](../../CONTRIBUTING.md) | Contribution guide (Chinese) |
| [`../../CONTRIBUTING_EN.md`](../../CONTRIBUTING_EN.md) | Contribution guide (English) |
| [`../../.github/PULL_REQUEST_TEMPLATE.md`](../../.github/PULL_REQUEST_TEMPLATE.md) | The pull request template that sections IV and V refer to |
| [`../../.agents/skills/issue-spec-workflow/SKILL.md`](../../.agents/skills/issue-spec-workflow/SKILL.md) | The CLI-generated umbrella protocol — the authoritative operational guidance |
| `issue-spec/config.yaml` | This project's workflow configuration (hand-written; `durable_specs` unset) |
| `.issue-spec/config.json` | Connection and profile metadata (`repo`, `hostname`, `profile`, `version`) — CLI output, not governance |
