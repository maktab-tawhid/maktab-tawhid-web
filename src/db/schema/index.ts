// Domain tables are intentionally deferred until their requirements are approved.
// New schemas should be exported from this barrel so both Drizzle clients share one contract.
export const schema = {}

export type DatabaseSchema = typeof schema
