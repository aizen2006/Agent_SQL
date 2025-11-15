# 🛡️ Secure SQL Agent with Guardrails

An intelligent SQL query generator built with OpenAI Agents SDK that features dual-layer security guardrails to ensure safe database operations.

## Features

- **Input Guardrail**: Validates that user requests are SQL-related before processing
- **Output Guardrail**: Scans generated queries for dangerous operations (DROP, DELETE, TRUNCATE, SQL injection)
- **PostgreSQL Support**: Pre-configured with a sample schema (users, orders, products, order_items)
- **Structured Output**: Returns validated queries with reasoning using Zod schemas
- **Error Handling**: Clear feedback when guardrails are triggered

## Tech Stack

- OpenAI Agents SDK
- GPT-4o-mini
- Zod (Schema validation)
- Node.js