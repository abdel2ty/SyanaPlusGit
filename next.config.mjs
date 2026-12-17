// Old standalone pages now live in the home tabs.
export default {
  async redirects() {
    return [['queue', 'queue'], ['services', 'faults'], ['works', 'work'], ['contact', 'help']]
      .map(([from, tab]) => ({ source: '/' + from, destination: '/?tab=' + tab, permanent: false }));
  },
};
