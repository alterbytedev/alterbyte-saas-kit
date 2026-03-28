/**
 * Drop-in replacement for deprecated `node-domexception` (npm override).
 * Node 18+ provides DOMException globally; `fetch-blob` only needs the constructor.
 */
export default globalThis.DOMException
