# Contributing to Higress Console

If you are interested in contributing to Higress Console, you are very welcome to do so. We greatly encourage such intent. Here is the list of contribution guides for you.

## Topics

- [Contributing to Higress Console](#contributing-to-higress-console)
  - [Topics](#topics)
  - [Reporting general issues](#reporting-general-issues)
  - [Code and doc contribution](#code-and-doc-contribution)
    - [Workspace Preparation](#workspace-preparation)
    - [Branch Definition](#branch-definition)
    - [Commit Rules](#commit-rules)
      - [Commit Message](#commit-message)
      - [Commit Content](#commit-content)
    - [PR Description](#pr-description)
      - [Mandatory gate for materially agent-assisted contributions](#mandatory-gate-for-materially-agent-assisted-contributions)
  - [Test case contribution](#test-case-contribution)
  - [Engage to help anything](#engage-to-help-anything)
  - [Code Style](#code-style)
    - [Frontend](#frontend)
    - [Backend](#backend)
  - [Project structure](#project-structure)
    - [Frontend](#frontend-1)
    - [Backend](#backend-1)

## Reporting general issues

Honestly, we regard every Higress Console user as a very kind contributor. After experiencing Higress, you may have some feedback about the project. Then feel free to open an issue at any time via [NEW ISSUE](https://github.com/higress-group/higress-console/issues/new/choose).

Because Higress Console is a distributed collaborative project, we strongly advocate detailed and accurate issue reports. To improve communication efficiency, we hope everyone searches the list before opening an issue. If the corresponding issue already exists, please add your details in a comment under the existing issue instead of creating a new one.

To make the issue details as standard as possible, we set up an [issue template](./.github/ISSUE_TEMPLATE) for issue reporters. Please be sure to fill in the fields in the template according to the instructions.

There are many cases where you can open an issue:

* Bug reports
* Feature requests
* Performance issues
* Feature proposals
* Feature design
* Help needed
* Incomplete documentation
* Test improvements
* Any questions about the project
* etc.

Also we must remind you that when filling in a new issue, please be sure to remove sensitive data from your post, such as passwords, keys, network locations, private business data, and so on.

## Code and doc contribution

We encourage doing everything possible to make the Higress Console project better. On GitHub, every improvement to Higress Console can be made through a PR (the abbreviation of Pull Request).

* If you find a typo, please try to fix it!
* If you find a bug, please try to fix it!
* If you find some redundant code, please try to delete it!
* If you find that some test cases are missing, please try to add them!
* If you can enhance the features, please **do not** hesitate!
* If you find the code obscure and hard to read, please try adding comments to make it more readable!
* If you find the code ugly, please try to refactoring it!
* If you can help improve the documentation, that would be even better!
* If you find the documentation incorrect, just go ahead and fix it!
* ...

We obviously cannot list all the items in this list completely. But please keep one principle in mind:

> We look forward to any PR from you.

Since you are ready to improve Higress Console through a PR, we suggest that you can check the PR rules here.

* [Workspace Preparation](#workspace-preparation)
* [Branch Definition](#branch-definition)
* [Commit Rules](#commit-rules)
* [PR Description](#pr-description)
* [Project structure](#project-structure)

### Workspace Preparation

To submit a PR, we assume you have registered a GitHub ID. Then you can complete the preparation with the following steps:

1. **FORK** Higress to your own repository. To do this, you only need to click the Fork button on the right side of the [higress-group/higress-console](https://github.com/higress-group/higress-console) home page. Then you will get your repository in `https://github.com/<your-username>/higress-console`, where `your-username` is your GitHub user name.

2. **Clone** your own repository to your local machine and start developing. Use the `git clone git@github.com:<your-username>/higress-console.git` command to clone the repository to your local computer. Then you can create a new branch to complete the changes you want to make.

3. **Set the remote** Use the following two commands to set the repository upstream to `git@github.com:higress-group/higress-console.git`:

```bash
git remote add upstream git@github.com:higress-group/higress-console.git
git remote set-url --push upstream no-pushing
```

You can use the following command to check the current upstream setting of the local repository:

```shell
$ git remote -v
origin     git@github.com:\<your-username\>/higress-console.git (fetch)
origin     git@github.com:\<your-username\>/higress-console.git (push)
upstream   git@github.com:higress-group/higress-console.git (fetch)
upstream   no-pushing (push)
```

With this added, we can easily synchronize local branches with upstream branches.

### Branch Definition

Now we assume that every contribution through a pull request targets the [main branch](https://github.com/higress-group/higress-console/tree/main) in Higress Console. Before contributing, please note that the branch definition would be helpful.

As a contributor, please remember again that every contribution through a pull request targets the main branch. Besides the main branch, there are several other kinds of branches in the Higress Console project, which we generally call release branches (such as 0.6.0, 0.6.1), feature branches, and hotfix branches.

When a version is formally released, we will create a release branch and name it after the version number.

After the release, we will merge the commits of the release branch into the main branch.

When we find a bug in some version, we will decide to fix it in a later version, or to fix it in a specific hotfix version. When we decide to fix it in a hotfix version, we will check out a hotfix branch based on the corresponding release branch, perform the code fix and verification, and then merge it into the main branch.

For relatively large features, we will pull out a feature branch for development and verification.

### Commit Rules

Actually, in Higress Console, we take two rules seriously when committing:

* [Commit Message](#commit-message)
* [Commit Content](#commit-content)

#### Commit Message

The commit message can help reviewers better understand the purpose of submitting a PR. It can also help speed up the code review process. We encourage contributors to use explicit commit messages instead of vague ones. In general, we advocate the following commit message types:

* docs: xxxx. For example, "docs: add docs about Higress cluster installation".
* feature: xxxx.For example, "feature: use higress config instead of istio config".
* bugfix: xxxx. For example, "bugfix: fix panic when input nil parameter".
* refactor: xxxx. For example, "refactor: simplify to make codes more readable".
* test: xxx. For example, "test: add unit test case for func InsertIntoArray".
* Other readable and explicit expressions.

On the other hand, we discourage contributors from using the following commit messages:

* ~~Fix bugs~~
* ~~Update~~
* ~~Add docs~~

If you do not know what to do, please refer to [How to Write a Git Commit Message](http://chris.beams.io/posts/git-commit/) as a starting point.

#### Commit Content

The commit content means all the content changes included in a single commit. We prefer to include in a single commit the content that allows a reviewer to conduct a complete review without the help of any other commit. In other words, the content in one commit can pass CI to avoid code mess. In short, we need to keep three small rules in mind:

* Avoid making very large changes in a commit;
* Make each commit complete and reviewable.
* Check git config (`user.name`, `user.email`) when committing to make sure it is associated with your GitHub ID.

```bash
git config --get user.name
git config --get user.email
```

In addition, in the code change part, we suggest that all contributors read the Higress Console [Code Style](#code-style).

Whether it is the commit message or the commit content, we all attach great importance to the code review process.

### PR Description

A PR is the only way to change the files of the Higress Console project. To help reviewers better understand your purpose, the PR description should not be too detailed. We encourage contributors to follow the [PR template](./.github/PULL_REQUEST_TEMPLATE.md) to complete the pull request.

#### Mandatory gate for materially agent-assisted contributions

If an AI or coding agent materially participates in analysis, design,
implementation, testing, or PR preparation, the contribution **MUST** enter the
Higress Console issue-spec workflow before implementation begins. A Higress
Console maintainer must approve the Proposal and Design Issues first.
Implementation must follow the approved Design and authorized implementation
TASKs. The Design must contain a concrete Verification Plan before verification
starts, and the corresponding verification TASKs must be completed with evidence
before asking maintainers to accept the verification or review.

Material participation includes substantive analysis or design, choosing an
implementation or verification approach, producing or materially transforming
code/tests/docs/configuration, interpreting test results, or preparing
substantive PR content. Mechanical autocomplete that the author independently
directs and verifies is not automatically material. The only exception is
declared agent use limited to spelling, punctuation, whitespace, or formatting
with no substantive choice or behavioral effect. Human-only PRs are unaffected.

A canonical-repository maintainer or administrator may elect to bypass the
planning gate only after using authenticated `gh` to verify the current login
and a canonical-repository collaborator `role_name` of `maintain` or `admin` for
`higress-group/higress-console`. The PR must select the verified-maintainer/
administrator exception, ensure its GitHub author matches that login, record the
current PR number or URL, login, returned `role_name`, PR author (never a token),
attest that `GH_TOKEN` and `GITHUB_TOKEN` were unset for every verification
command, and explain the bypass. A failed or mismatched check disqualifies the
exception; the accepting or merging maintainer independently validates current
live evidence with token overrides unset. This does not waive AI disclosure,
review, merge requirements, or runtime verification for bug fixes.

All PRs that used an AI or coding agent must disclose the prompts/instructions
and provide an AI-assisted work summary with key decisions, major changes, and
important limitations. For contributions subject to this gate, the
maintainer-approved issue-spec Design Issue is the authoritative design
carrier. Materially agent-assisted PRs that do not satisfy the gate receive
**lower review priority**, and timely maintainer review is **not guaranteed**.

See the canonical
[agent-assisted contribution policy](./docs/developers/agent-assisted-contributions.md)
for definitions, current issue-spec commands, enforcement boundaries, and
runtime-verification requirements.

## Test case contribution

Any test case is welcome. Currently, Higress Console functional test cases are of high priority.

//TBD

## Engage to help anything

We choose GitHub as the primary place for Higress Console collaboration. So the latest updates of Higress Console are always here. Although contributing through a PR is a clear way to help, we still call for other ways to contribute to the project:

* Reply to others' questions if possible;
* Help solve other users' problems;
* Help review others' PR designs;
* Help review others' code in PRs;
* Discuss Higress Console to make things clearer;
* Promote the Higress technology outside of Github;
* Write blogs about Higress, and so on.

## Code Style

### Frontend

//TBD

### Backend

The backend project takes Alibaba's published "[Java Development Specifications](https://github.com/alibaba/p3c/)" as its coding standard. Everyone can click the link to download the latest PDF document.

In order to unify the code format style, we provide a configuration file for the Eclipse Code Formatter (IDEA users can install the [Adapter for Eclipse Code Formatter](https://plugins.jetbrains.com/plugin/6546-adapter-for-eclipse-code-formatter) plugin), whose path is `./backend/style/higress_formatter.xml`, so that everyone can format the code with one click during the development process. At the same time, in order to ensure the effect of the standard implementation, the P3C-PMD and CheckStyle plugins are integrated into the pom of the backend project, and they will check the coding standard when the Maven compilation is executed. If high-priority problems are found during the checking process, the plugins will report an error and interrupt the compilation process.

Meanwhile, every source file needs to add Higress's open-source license information at the head. In order to make it convenient for everyone to quickly add the open-source license text, the pom of the project has already integrated the automatic license-filling plugin through a Profile. Everyone can use the `./mvnw generate-sources -P license` command to quickly fill the license text into the code files.

## Project structure

Higress Console adopts a front-end and back-end separated architecture design, so the project consists of two parts, the frontend and the backend,

### Frontend

The frontend part is built on the React-based application development framework [Feibing (ICE)](https://v3.ice.work/).

The directory structure of the frontend part is as follows:

- build: the build artifact output directory
- public: stores some public resources, such as multi-language resource files, etc.
- src
  - components: some common components that will be used on the pages
  - interfaces: data models that will be used in the interaction between the frontend and the backend
  - pages: each frontend page
  - services: encapsulates the API calls that are actually responsible for interacting with the backend

### Backend

The backend part is built on [Spring Boot 2](https://spring.io/projects/spring-boot). It is not directly associated with a storage system. All the data is stored in external systems such as K8s. When reading and writing data, it needs to make the data convert between the model that the business model and the external system can understand and store.

The directory structure of the backend part is as follows:

- src/main/java
  - constant: constants related to the project, such as configuration item keys and values, K8s Label and Annotation keys, etc.
  - controller: Restful Controller, responsible for handling API requests
    - dto: various business-oriented data models
  - service: service interfaces and implementations responsible for handling the business model
    - kubernetes: service implementations responsible for integrating with K8s
- style: data and configuration files related to the code style

The overall backend architecture is divided into three layers, from top to bottom:

1. Controller: responsible for handling API calls. Both the input and output are business data models. It is the only layer that deals with Restful, HTTP API Request and Response;
2. Service: responsible for connecting the Controller and Engine layers. It receives the business model from the Controller layer, converts it into the data model that the Engine layer can understand and operate, and calls the Engine layer to complete the actual business operations;
3. Engine: responsible for integrating with external systems and performing the actual data read and write operations.

Taking the route management module as an example:
1. `RouteController` is responsible for accepting external requests, calling the `RouteService` interface to complete the relevant operations and returning the results to the caller;
2. The implementation of `RouteService` uses `KubernetesModelConverter` to convert the business model passed by the caller into K8s CRD data, and calls `KubernetesClientService` to complete the final read and write operations;
3. `KubernetesClientService` calls the K8s API through the Kubernetes Client SDK to complete the actual data read and write operations.
