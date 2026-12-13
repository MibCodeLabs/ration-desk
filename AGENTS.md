# AGENTS.md: rules for AI in this project

## 1. About the project
Ration Desk manages family registration, eligibility, food stock, monthly distribution, and reports.

It helps manage ration distribution for families while maintaining accurate records, eligibility rules, and stock information.

## 2. Tech and folders
- Next.js (App Router) with TypeScript.
- Vitest for automated testing.
- app/: UI, pages, layouts, and application components.
- lib/: Business logic and application utilities.
- lib/ration-desk.ts: Required business logic function contracts.
- tests/: Automated tests for acceptance criteria.
- specs/: Feature specifications, implementation plans, and task tracking.

## 3. Commands
- Install: `npm install`
- Run the app: `npm run dev`, then open http://localhost:3000
- Run tests: `npm test`
- Check the build: `npm run build`

## 4. How we work
- Read AGENTS.md and all relevant specifications before starting.
- Follow this workflow: spec → plan → tasks → tests → implementation.
- Commit specifications, plans, and tasks before starting implementation.
- Update documentation before changing requirements.
- Ask for clarification whenever requirements are unclear.
- Never run unfamiliar commands without approval.
- Complete only one task at a time.
- Do not begin another task until the current task is tested and reviewed.
- Do not skip workflow steps.
- If the specification, plan, tasks, and code disagree, stop and identify the conflict.
- Never silently change an approved requirement.
- Treat approved specifications as the source of truth for feature requirements.
- Do not assume undocumented business rules.

## 5. Code rules
- Write clean, reusable, maintainable TypeScript.
- Keep business logic in lib/ration-desk.ts and UI in app/.
- Separate business logic, UI, and storage.
- Each Ration Desk instance must maintain independent data.
- Business functions must return data or results, never UI messages.
- Preserve all existing function names, inputs, and outputs.
- Do not introduce React, localStorage, or database code into lib/ration-desk.ts.

## 6. Testing rules
- Follow Test-Driven Development (TDD): write tests before implementation.
- Cover all acceptance criteria, normal cases, invalid inputs, and boundary conditions.
- Include requirement IDs in test names (e.g., R3-a).
- Run npm test after every task.
- Never delete, skip, weaken, or modify existing tests just to make them pass.
- Never use .skip or .only in committed tests.
- Never change expected test results simply to make implementation pass.
- Every acceptance criterion must have at least one corresponding test.
- Test normal cases, minimum limits, maximum limits, and invalid inputs where applicable.
- Confirm that tests fail for the expected reason before implementing the feature.

## 7. Git rules
- Keep main stable.
- Never commit feature work directly to main.
- Create one branch per feature.
- Commit specifications, plans, and tasks before implementation.
- Use meaningful commit messages.
- Push feature branches and open pull requests.
- Review changes and verify tests and builds before merging.

## 8. Safety and data
- Never expose complete CNICs. Always use maskCnic() when displaying CNICs.
- Never commit secrets or credentials.
- Validate inputs before processing or saving.
- Ask for approval before installing packages or deleting files.
- Follow approved eligibility, stock, and distribution rules.
- Never invent client requirements, eligibility thresholds, stock quantities, or distribution rules.
- Use clearly identified sample data only for demonstrations and tests.
- Never use real family CNICs, phone numbers, or personal information in test fixtures.
- Never expose complete CNICs in logs, errors, reports, or UI.
- Never store secrets, passwords, or credentials in source code.
- Do not change eligibility or distribution rules without updating the specification first.

## 9. A task is done when
A task is complete only when:
- All acceptance criteria for the task have corresponding passing tests.
- No existing tests have been skipped or weakened.
- No unfinished placeholders remain in the task's implementation.
- The pull request describes the requirement IDs implemented.
- Specifications, plans, and tasks have been committed.
- Tests were written before implementation.
- All tests pass.
- npm run build succeeds.
- Implementation matches the approved specifications.
- Existing features and tests remain intact.
- Task tracking is updated.
- Changes have been reviewed through a pull request.

## 10. Function names (do not change)
The lead's tests use these functions in `lib/ration-desk.ts`.

- Preserve all existing function names, inputs, and outputs.
- Build the function implementations without changing their contracts.
- Keep business rules in lib/ration-desk.ts. Do not add React, localStorage, or database code.
- If a change card introduces a new requirement, document the proposed contract change first.
- Obtain approval before adding new functions or changing existing function signatures.
- Update the contract documentation after an approved change.

## 11. Next.js instructions
- Follow conventions for the installed Next.js version.
- Consult official Next.js documentation when working on Next.js features.
- Avoid deprecated APIs.
- Do not modify framework-generated files unless necessary and approved.
- Preserve auto-generated agent instruction blocks.
- Follow relevant upgrade warnings from Next.js commands.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
