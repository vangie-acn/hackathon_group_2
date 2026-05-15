# CLAUDE.md

## Project Context

Northwind Logistics — Legacy modernization project
Scenario: Code Modernization (Hackathon)

## Legacy System

- Type: Early Node.js callback hell
- Stack: Express 3, MongoDB/Mongoose, deep callbacks
- Problems: God class (OrderManager), circular dependencies, logic in pre-save hooks

## Modernization Strategy

- Pattern: Strangler Fig (planned)
- First extraction target: Orders service
- Goal: Incremental extraction, monolith stays live

## Definition of Done

- Extracted service has clean REST API contract
- Monolith still works after extraction
- Both deploy independently
- Tests pass on both sides

## Conventions

- Use modern Node.js with async/await in new services
- REST API for new services
- Write tests for everything new
- Never break the monolith

## Roles Played

- PM: User stories and acceptance criteria (Challenge 1)
- Architect: Legacy monolith generation (Challenge 2)

## What We Would Do Next

- Decomposition plan using Strangler Fig (Challenge 3)
- Characterization tests (Challenge 4)
- Extract Orders service (Challenge 5)
