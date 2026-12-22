# Medical Passport contributor guidance

- Preserve the documented phase sequence and inspect `PROJECT_LOG.md` before continuing work.
- Keep health information private, tenant-scoped, and source-linked. Never use real patient data in development.
- Treat blank allergy and medication fields as “not recorded,” never as “none.”
- Keep API validation and authorization on the server. Do not put secrets in `NEXT_PUBLIC_*` variables.
- Run the relevant test, lint, type-check, and production build commands before claiming completion.
- Update `PROJECT_LOG.md` and the related architecture documentation for each meaningful change.

## Audit-fix workflow

- Use synthetic data only.
- Never commit secrets or databases.
- Ask before pushing, using force commands, or deleting files.
- Never weaken a rule or test just to make it pass.
- Run the relevant checks before claiming something works.
- Commit after each completed task.
- Decide technical details independently. Ask only for information or access only the user can provide.
- Explain results in simple English.
