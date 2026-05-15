# Team Northwind

## Participants

- [Don,Vangie,Aldrin] (PM, Architect)

## Scenario

Scenario 1: Code Modernization

## What We Built

We generated a realistic legacy Node.js callback-hell monolith

for Northwind Logistics with 4-6 modules, circular dependencies,

and a God class. We documented user stories for the 3 core

business capabilities and produced a full decomposition plan

using the Strangler Fig pattern with extraction risk rankings.

## Challenges Attempted

| # | Challenge | Status | Notes |

|---|---|---|---|

| 1 | The Stories | done | 3 user stories with acceptance criteria |

| 2 | The Patient | done | Legacy monolith with God class and circular deps |

| 3 | The Map | done | Strangler Fig decomposition plan with risk rankings |

## Key Decisions

- Chose Early Node callback hell as our legacy flavor

- Chose Strangler Fig as modernization strategy

- Prioritized Orders service as first extraction target

- See /decisions for full ADRs

## How to Run It

cd monolith

npm install

npm start

## If We Had Another Day

1. Extract the Orders service (Challenge 5)

2. Build the anti-corruption layer (Challenge 6)

3. Add contract tests (Challenge 7)

4. Set up CI/CD pipeline (Challenge 8)

## How We Used Claude Code

- Claude generated the entire legacy monolith in minutes

- Saved significant time on decomposition analysis

- Used Claude to identify circular dependencies and seams

- Most time saved: architecture planning and documentation
