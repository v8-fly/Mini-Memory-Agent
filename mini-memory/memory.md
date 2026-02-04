# Project Memory

We are building a mini agentic memory system that supports hybrid retrieval.

## Decisions
- Use SQLite for local-first persistence.
- Use OpenAI embeddings (text-embedding-3-small) by default.
- Include hybrid scoring with vector weight 0.7 and text weight 0.3.

## Retrieval Notes
We merge vector search and keyword search results and rank by weighted score.
