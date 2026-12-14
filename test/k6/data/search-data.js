import { SharedArray } from 'k6/data';

export const searchTerms = new SharedArray('search terms', () => {
  const terms = JSON.parse(open('./search-terms.json'));
  if (!Array.isArray(terms) || terms.length === 0 || terms.some((term) => typeof term !== 'string' || !term.trim())) {
    throw new Error('test/k6/data/search-terms.json deve conter uma lista de termos não vazia.');
  }
  return terms;
});
