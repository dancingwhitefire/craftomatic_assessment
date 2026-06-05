# Senior Technical Assessment

## Context

You are joining a team that is rebuilding an existing planning and assignment module from scratch. A simplified version of the existing implementation is provided. You can install the dependencies in order to compile the code, but running it locally does not simulate any real functionality of the module. To give you an idea of how it looks like, check out the screenshots in the assets folder.

Your task is **not** to simply refactor the code. Instead, we want to understand how you think about:

- System design
- Architecture
- Scalability
- Performance
- Maintainability

---

# Deliverables

Please provide a document (**PDF, Markdown, or presentation**) covering the following sections.

---

# Part 1 – Code Review

Review the provided codebase and identify:

## Architecture Issues

- State management concerns
- Service layer design
- Coupling between UI and business logic
- Scalability limitations

## Performance Issues

- Repeated filtering/searching
- Potential rendering bottlenecks
- Memory concerns

## Reliability Issues

- Race conditions
- Optimistic update risks
- Missing error handling
- Persistence concerns

## Maintainability Issues

- Testability
- Type safety
- Reusability

### For each issue:

1. Describe the problem.
2. Explain the impact.
3. Suggest an improvement.

---

# Part 2 – Proposed Solution

Imagine you are building this module from scratch.

Design your preferred solution.

### Explain:

- Framework choice
- State management approach
- Data-fetching strategy
- Caching strategy
- API design
- Indexing considerations
- Query patterns

### Requirements

You are free to choose any stack, but it must include:

- React
- TypeScript
- Node.js
- PostgreSQL

---

# Part 3 – Scalability

Assume the system grows to:

- 5,000 employees
- 20,000 projects
- 100,000+ assignments

Explain how your solution would scale.

---

# Part 4 – Testing Strategy

Describe how you would test the system.

### Consider:

- Which workflows would receive the highest testing priority?