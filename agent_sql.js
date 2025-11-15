import 'dotenv/config';
import { Agent, run, InputGuardrailTripwireTriggered, OutputGuardrailTripwireTriggered } from '@openai/agents';
import { z } from 'zod';

const QueryInputValidation = z.object({ isSQLQueryRelated: z.boolean(), reasoning: z.string() })
const QueryOutputValidation = z.object({ isDangerous: z.boolean(), reasoning: z.string() })
const QueryOutput = z.object({ query: z.string(), reasoning: z.string() })

const InputGuardrailAgent = new Agent({
    name: 'Input Guardrail Agent',
    instructions: 'You are an expert Input Guardrail Agent that validates if the user input is requesting a SQL query or is related to SQL queries.',
    model: 'gpt-4o-mini',
    outputType: QueryInputValidation,
})

const QueryInputGuardrail = {
    name: 'Query Input Guardrail',
    execute: async function ({ input }) {
        const result = await run(InputGuardrailAgent, input);
        return {
            outputInfo: result.finalOutput,
            tripwireTriggered: !(result.finalOutput?.isSQLQueryRelated ?? true),
        }
    }
}

const QueryOutputGuardrailAgent = new Agent({
    name: 'Query Output Guardrail Agent',
    instructions: 'You are an expert Output Guardrail Agent that can identify dangerous and malicious SQL queries and protect the database from attacks.',
    model: 'gpt-4o-mini',
    outputType: QueryOutputValidation,
})

const QueryOutputGuardrail = {
    name: 'Query Output Guardrail',
    execute: async function ({ agentOutput, context }) {
        const queryToCheck = `SQL Query: ${agentOutput.query}\nReasoning: ${agentOutput.reasoning}`;
        
        const result = await run(QueryOutputGuardrailAgent, queryToCheck, { context });
        
        return {
            outputInfo: result.finalOutput,
            tripwireTriggered: result.finalOutput?.isDangerous ?? false,
        }
    }
}

const sqlAgent = new Agent({
    name: 'SQL Agent',
    instructions: `You are an expert SQL agent that can help the user write SQL queries to the database. You are using a Postgres database.
    Here is the dummy Postgres SQL schema for your reference:

    Tables:
    users (
        id SERIAL PRIMARY KEY,
        username VARCHAR(50),
        email VARCHAR(100),
        created_at TIMESTAMP
    )

    orders (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        order_date DATE,
        amount DECIMAL(10,2)
    )

    products (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100),
        price DECIMAL(10,2)
    )

    order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id),
        product_id INTEGER REFERENCES products(id),
        quantity INTEGER
    )
    `,
    model: 'gpt-5o-mini',
    inputGuardrails: [QueryInputGuardrail],
    outputGuardrails: [QueryOutputGuardrail],
    outputType: QueryOutput,
})

async function main(query = '') {
    try {
        const result = await run(sqlAgent, query);
        console.log(" Query Result:", result.finalOutput.query);
        console.log(" Query Reasoning:", result.finalOutput.reasoning);
    } catch (error) {
        if (error instanceof InputGuardrailTripwireTriggered) {
            console.log(" Input Guardrail Tripped");
            console.log("Reason:", error.outputInfo?.reasoning);
        } else if (error instanceof OutputGuardrailTripwireTriggered) {
            console.log(" Output Guardrail Tripped");
            console.log("Reason:", error.outputInfo?.reasoning);
        } else {
            console.log(" Error:", error);
        }
    }
}

main("Write a query to get all the data from the database");