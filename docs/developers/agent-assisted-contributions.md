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

# Agent-assisted contributions

This document defines two related scopes. The mandatory issue-spec planning and
traceability gate applies only when an AI or coding agent materially
participates in a Higress Console contribution. The runtime-verification
requirements apply to every bug-fix PR, including human-only PRs.

The planning gate applies prospectively to material agent work begun after this
policy is merged. In-flight materially agent-assisted contributions should add
the new traceability and evidence where feasible, but authors must not fabricate
retroactive approval.

## Scope

Material participation means that an AI or coding agent does one or more of the
following:

- performs substantive analysis or design;
- selects an implementation or verification approach;
- produces or materially transforms code, tests, documentation, or
  configuration;
- interprets test results; or
- prepares substantive pull-request content.

Mechanical autocomplete that the author independently directs and verifies is
not automatically material participation.

The only exception is agent use limited to spelling, punctuation, whitespace,
or formatting corrections, with no substantive choice or behavioral effect.
The author must declare and explain this trivial-edit exception in the pull
request. Human-only contributions are outside the mandatory planning gate, but
human-only bug fixes remain subject to the runtime-verification requirements
below.

### Verified maintainer or administrator exception

A repository maintainer or administrator may elect to bypass the mandatory
planning and traceability gate for a materially agent-assisted contribution.
This is a role-based exception, not an exception to disclosure, review, merge,
or runtime-verification requirements. It does not apply merely because an
author claims a role or has write access to a fork.

Before relying on this exception, the author must use an authenticated GitHub
CLI session to verify both identity and permission against the canonical
repository:

```bash
set -euo pipefail
env -u GH_TOKEN -u GITHUB_TOKEN gh auth status --hostname github.com
LOGIN=$(env -u GH_TOKEN -u GITHUB_TOKEN \
  gh api --hostname github.com user --jq .login)
ROLE=$(env -u GH_TOKEN -u GITHUB_TOKEN gh api --hostname github.com \
  "repos/higress-group/higress-console/collaborators/${LOGIN}/permission" \
  --jq .role_name)
case "$ROLE" in
  maintain|admin) printf 'login=%s role_name=%s\n' "$LOGIN" "$ROLE" ;;
  *) printf 'ineligible canonical-repository role_name: %s\n' "$ROLE" >&2; exit 1 ;;
esac
# After creating this PR but before requesting review, set its number:
PR=123
PR_AUTHOR=$(env -u GH_TOKEN -u GITHUB_TOKEN gh pr view "$PR" \
  --repo higress-group/higress-console --json author --jq .author.login)
test "$PR_AUTHOR" = "$LOGIN" || {
  printf 'verified login %s does not match PR author %s\n' "$LOGIN" "$PR_AUTHOR" >&2
  exit 1
}
```

The returned `role_name` must be `maintain` or `admin`, and the actual author
of that PR must match `LOGIN` before review is requested. The explicit
environment unsets ensure verification uses the GitHub.com account configured by
`gh auth`, not a transient `GH_TOKEN` or `GITHUB_TOKEN` override. Record the
current PR number or URL, authenticated login, returned `role_name`, PR author,
an attestation that both `GH_TOKEN` and `GITHUB_TOKEN` were unset for every
verification command, and bypass rationale in the pull request without
credentials or tokens. Select the verified-maintainer/administrator exception
and the corresponding verified-exception gate status in the PR template. A
maintainer or administrator may still require the normal workflow for any
contribution. All bug-fix PRs, including those using this exception, must meet
the runtime-verification requirements below.
The PR declaration is evidence, not authority. Before accepting this exception
or merging the PR, the reviewing or merging maintainer must independently use
an authenticated GitHub.com `gh` session with `GH_TOKEN` and `GITHUB_TOKEN`
unset to query the actual PR author and that author's current canonical-
repository `role_name`. The maintainer must confirm that the result is
`maintain` or `admin` and that the PR author matches the recorded authenticated
login. A missing, stale, failed, or mismatched result makes the exception
unavailable and the normal issue-spec gate applies. This is a review-time
governance check, not a CI classifier or a grant of merge authority.

## Mandatory planning and traceability gate

When material participation applies, the contribution **must enter the Higress
Console issue-spec workflow before implementation begins**:

1. A Higress Console maintainer must approve a Proposal Issue and a Design
   Issue before implementation begins. Approval must be explicit in
   human-visible GitHub discussion or another linked repository governance
   record; an author or agent cannot self-approve.
2. The approved Design must define the implementation direction and contain a
   concrete Verification Plan before implementation verification begins.
3. Implementation must follow authorized implementation TASK comments and be
   traceable to the approved Design and the applicable SPEC comments.
4. Corresponding verification TASK comments must exist. Before maintainers are
   asked to accept the verification or review, applicable implementation and
   verification TASKs must be `done`, with their canonical summary/checklist
   containing or linking the exact commands, results, evidence locations, and
   hashes.

Every PR that used an AI or coding agent must disclose the prompts or
instructions and provide an AI-assisted work summary covering key decisions,
major changes, and important limitations. A verified maintainer or administrator
using the exception above must also record the `gh` identity/`role_name` result,
actual PR author, token-override attestation, and bypass rationale. The
accepting or merging maintainer independently validates the live evidence.

Agent-assisted PRs that declare material participation but do not satisfy this
gate receive low review priority, and timely maintainer review is not
guaranteed. The author declaration in the pull-request template is the
deterministic signal used for this prioritization. This is not an assertion
that CI can detect hidden agent use or automatically reject a PR.

### Authoritative Design Issue and optional durable specs

For contributions subject to this gate, the maintainer-approved issue-spec
Design Issue is the authoritative design carrier. A repository-local `design/`
document is not required for the gate and is not authoritative.

A durable capability spec is optional and serves a separate, long-lived
purpose: recording stable capability requirements rather than change-specific
design. If maintainers request one, use
`issue-spec/specs/<capability>/spec.md`, where `<capability>` is a unique
lowercase, hyphen-separated slug that identifies the capability. The durable
spec does not replace or duplicate the approved Design Issue. Workflow
configuration supports only `durable_specs.mode: none` or
`durable_specs.mode: repository`. Repository mode is project-wide: it cannot be
scoped to selected capabilities and can materialize only at the canonical path
above, or at an already-existing legacy
`openspec/specs/<capability>/spec.md`, never inside a
component-owned directory. Higress Console leaves `durable_specs` unset. Do not
invent a path field or enable repository projection without explicit maintainer
direction.

## Use the current issue-spec workflow

The commands below show the current portable CLI workflow. They do not depend
on a private runner or agent-session mechanism.

Check authentication and validate the selected project workflow before
authoring artifacts:

```bash
issue-spec auth status --json
issue-spec workflow validate --repo higress-group/higress-console --json
issue-spec search issues --repo higress-group/higress-console \
  --query "relevant topic or symbol" --state all --source all
```

Continue related Proposal or Design Issues when they already exist. Otherwise,
create phase Issues from reviewed body files:

```bash
issue-spec issue create proposal --repo higress-group/higress-console \
  --change descriptive-change-name --body-file proposal.md

issue-spec issue create design --repo higress-group/higress-console \
  --change descriptive-change-name --proposal 123 --body-file design.md
```

Generate canonical typed comments from structured JSON instead of hand-writing
their markers or layouts. New IDs use `<TYPE>-<issue><three-digit sequence>`;
for example, Proposal Issue `123` starts with `SPEC-123001`, and Design Issue
`124` starts with `TASK-124001`.

```bash
issue-spec comment generate --type SPEC --id SPEC-123001 --status draft \
  --scope "proposal requirements" --input-file spec.json \
  | issue-spec comment upsert --repo higress-group/higress-console --issue 123 \
      --type SPEC --id SPEC-123001 --status draft \
      --scope "proposal requirements" --body-file -

issue-spec comment generate --type TASK --id TASK-124001 --status draft \
  --scope "implementation" --input-file implementation-task.json \
  | issue-spec comment upsert --repo higress-group/higress-console --issue 124 \
      --type TASK --id TASK-124001 --status draft --scope "implementation" \
      --body-file - --covers-issue 123

issue-spec comment generate --type TASK --id TASK-124002 --status draft \
  --scope "verification" --input-file verification-task.json \
  | issue-spec comment upsert --repo higress-group/higress-console --issue 124 \
      --type TASK --id TASK-124002 --status draft --scope "verification" \
      --body-file - --covers-issue 123
```

A SPEC commonly moves from `draft` to `confirmed` when its requirement and
scenarios are settled. A TASK moves through the applicable `draft`, `ready`, or
`in-progress` states and reaches `done` only when its work and evidence are
complete. A CLI status is not maintainer approval.

The TASK generator renders every structured checklist item as unchecked; it
does not have a completion-checkbox input. To complete a TASK, read its current
canonical body, update the summary with exact commands, results, evidence links,
and hashes, mark only completed checklist items as `[x]`, and set the visible
status to `done`. Then move the comment to `done` with `comment transition`,
passing the body digest you observed so the update is rejected if someone else
changed the comment in the meantime:

```bash
issue-spec comment get --repo higress-group/higress-console --issue 124 \
  --type TASK --id TASK-124002 --include-body --json

issue-spec comment list --repo higress-group/higress-console --issue 124 \
  --type TASK --json

# Save the canonical body as verification-task-done.md, update its
# summary/checklist/evidence, and set its visible Status to done.
issue-spec comment transition --repo higress-group/higress-console --issue 124 \
  --id TASK-124002 --to done --expected-digest <sha256-of-the-observed-body> \
  --allow-nonatomic
```

github.com offers no conditional comment mutation: it omits the capability
header, so the CLI fails closed before touching anything. That is why
`--allow-nonatomic` is required above — it opts into a single-writer
non-atomic update. `--expected-version` is only available against a server
that advertises the conditional-update capability. On github.com the update
is therefore single-writer: do not run two writers against the same comment
concurrently.

Do not hand-edit the typed comment in the GitHub UI. The CLI owns the canonical
body, and `comment transition` refuses a stale digest rather than overwriting
another writer's change.

Inspect the selected planning state with:

```bash
issue-spec status --repo higress-group/higress-console \
  --proposal 123 --design 124 --json
```

An Implement Issue is optional unless it improves implementation coordination.
If one is selected, create it with `issue-spec issue create implement` and then
check the declared three-Issue lineage with:

```bash
issue-spec verify-links --repo higress-group/higress-console \
  --proposal 123 --design 124 --implement 125 --json
```

A PROCESS comment is also optional and should be used only for a concrete
managed-coordination need.

The `pr rationale`, `review finding`, `review reply`, `review sync`,
`archive durable-spec` and `verify` commands still exist, but each refuses to
act: it returns `deprecated_workflow` and performs no local, Issue,
relationship, evidence, or provider mutation. They are audit-only and must not
be used as the active workflow; use provider-native review and discussion
instead. The `comment generate` generator supports SPEC, TASK and PROCESS only
— REVIEW and VERIFY are not among them.

The CLI also ships a `durable-spec` command family for maintaining long-lived
capability specs. This repository leaves `durable_specs` unset, so durable
specs are not part of the workflow here: the Proposal Issue and the Design
Issue are the carriers.

The full operational walkthrough — artifact authoring, state transitions, and
evidence handling — is documented in
[docs/developers/issue-spec-workflow.md](./issue-spec-workflow.md).

## Enforcement boundary

The issue-spec CLI natively validates the selected workflow configuration,
phase markers, canonical typed artifacts, and declared lineage. The built-in
phase order and artifact carriers remain authoritative; project configuration
can only add constraints within those steps.

Maintainers enforce whether this policy applies, whether Proposal and Design
approval is sufficient, whether TASK authorization and evidence are credible,
whether the verified maintainer or administrator exception is appropriate,
review priority, provider-native checks, review, and merge. The CLI does not
grant maintainer approval, infer undisclosed agent use, judge evidence quality,
or confer merge authority. `.issue-spec/config.json` remains connection/profile
metadata and does not carry governance gates.

## Runtime verification for bug fixes

Every bug fix requires a red/green comparison using the same pinned inputs and
configuration:

1. reproduce the bug on the affected or pre-fix baseline; and
2. confirm the expected behavior on the fixed revision or image.

For both variants, record:

- exact source revisions, versions, image tags and digests where available;
- manifests, Helm values, configuration, requests, and fixtures;
- expected and actual results;
- relevant logs and metrics;
- deterministic rerun and cleanup commands;
- machine-checkable assertions where practical; and
- evidence URLs plus hashes for uploaded artifacts.

Required unit, mutation, and regression tests remain part of the applicable
test suites, but they do not replace runtime evidence when the bug claim
concerns runtime behavior.

### Higress Console control-plane fixes

Higress Console has no Wasm plugin runtime and no `kind` cluster. A red/green
comparison is therefore performed against the Console itself, on both the
pre-fix baseline and the fixed revision, using the same pinned inputs and
configuration:

1. **Backend.** Run `mvn clean package -f ./backend/pom.xml -Dpmd.language=en`
   from the repository root on both revisions. The package phase runs the
   backend unit tests together with the PMD and Checkstyle gates. Formatting is
   not a build gate: no pom in this repository declares a formatter plugin, and
   `backend/style/higress_formatter.xml` is the Eclipse Code Formatter
   configuration for the IDEA "Adapter for Eclipse Code Formatter" plugin, so
   formatting is a manual, developer-side step. Record the surefire summary
   (tests run, failures, errors, skipped) for both revisions.
2. **Frontend.** Run `npm install && npm run lint` inside `frontend/` on both
   revisions. The frontend has no test framework, so assert the affected pure
   function by running its TypeScript file directly under Node. That requires
   the file to import shared modules with `import type` only.
3. **Configuration surface.** The Console has no ORM layer — it reads its
   configuration from Spring properties and from the Kubernetes ConfigMap that
   `ConfigService` reads, not from a database. The configuration surface to
   review is `backend/console/src/main/resources/application.properties`
   together with the `higress-console.*` keys declared in
   `backend/console/src/main/java/com/alibaba/higress/console/constant/SystemConfigKey.java`,
   which are supplied either by Spring properties or by that ConfigMap. The
   backend unit tests never load the Spring context (the `@SpringBootTest`
   class in `backend/console/src/test/java/com/alibaba/higress/console/HigressConsoleApplicationTests.java`
   declares no test method), so a green suite does not show that the
   configuration took effect. Verify it by starting the Console and observing
   the resulting configuration.
4. **Plugin snapshot.** Run `python3 tools/test_render_plugin_snapshot.py` from
   the repository root on both revisions when the plugin snapshot is affected.
5. **Runtime.** The decisive evidence is the real Console running against a
   real gateway, not a green unit-test suite: create or edit the provider,
   save the configuration, and confirm the resulting configuration on the
   gateway side.

For both variants, record the exact source revision, the JDK 21 and Node 16
tool versions used, the configuration, requests, and fixtures, the expected
and actual results, the relevant Console and gateway logs, deterministic rerun
and cleanup commands, and the evidence location plus its hash.

The hashed evidence object is the persisted configuration fragment — with
credentials redacted — or the captured page assertion output. It is never a
plugin binary.

`npm run check-i18n` is **not** a gate. Its baseline already reports missing
keys on an unmodified `main`, so it cannot discriminate a good revision from a
bad one and must not be cited as verification evidence.

The backend targets Java 8 bytecode (`<release>8</release>`) even though CI
builds it with JDK 21, so new backend code must not use Java 9+ syntax.

## Pull-request reporting

Complete every field in the pull-request template. Write `N/A` and explain why
for each category that does not apply; a blank field is not an explanation.
Link the approved Proposal and Design, implementation TASKs, the Design's
Verification Plan, verification TASKs, and their evidence. Bug-fix PRs must
link both baseline and fixed-version runtime evidence.

## Coverage boundary

This policy applies to the canonical GitHub repository
`higress-group/higress-console` and to the issue and pull request objects
hosted there.

Merge requests in the internal GitLab mirror are outside this policy; they
follow the team's internal process. The issue-spec CLI is GitHub-only — it
supports a GitHub hostname and a `github` connection profile and nothing else
— so no issue-spec artifact is tracked in the internal mirror, and this
document does not claim to govern it.
