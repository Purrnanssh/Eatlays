---
name: database_safety
description: Strict instructions regarding database modifications.
---

# Database Safety Rules

- **NEVER** wipe out or clear the existing database of users during upgrades, corrections, or seeding.
- **NEVER** wipe out demo accounts.
- If a seed script needs to be run, ensure it only adds missing data or updates schemas without dropping or deleting existing `User` documents.
