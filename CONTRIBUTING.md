# Wayfare UPTBS – Git Branching and Merging Strategy

## 1. Branching Strategy

- `main`: Stores the stable and tested version of the system.
- `develop`: Used for subsystem integration and testing.
- `feature/*`: Used for individual feature development.
- `bugfix/*`: Used for fixing defects.
- `hotfix/*`: Used for urgent fixes to the stable system.
- `docs/*`: Used for documentation updates.

## 2. Branch Naming Conventions

All branch names must use lowercase letters, meaningful descriptions and hyphens instead of spaces.

Example: `feature/journey-search`

Feature branches must be created from the latest `develop` branch.

## 3. Pull Request Procedures

- Developers must commit and push their changes to their respective feature branches.
- A pull request must be created to merge changes into `develop`.
- Each pull request must include a meaningful title, description and relevant testing results.
- At least one other group member must review and approve the pull request before merging.
- Direct pushes to `main` are prohibited under the team policy.

## 4. Code Review Procedures

Reviewers must examine code correctness, coding standards, security, functional requirements and integration compatibility.

Any identified issues must be resolved before approval and merging.

## 5. Merge Conflict Resolution

Developers must communicate with the relevant group members when merge conflicts occur.

Conflicts must be resolved and the affected functionality must be tested before merging.

The Backend Developer & System Architect will assist with architectural and technical disagreements.

## 6. Integration and Release

Completed features will be merged into `develop` after approval.

The Testing, QA & Integration role will verify integrated functionality.

The `develop` branch will be merged into `main` after successful testing and approval.

## 7. Team Responsibilities

All group members must follow the agreed branching, pull request, code review and merging procedures.
