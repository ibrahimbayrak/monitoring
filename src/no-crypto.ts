// The mockup passes its own ID functions to server/api/autoSync.ts, so the
// one node:crypto function that file imports is never called here.
export const createHmac = () => {
  throw new Error('not in the browser');
};
