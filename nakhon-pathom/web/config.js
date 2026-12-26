// Fill this in to run the game on your own website with real accounts; steps in nakhon-pathom/README.md.
// The Firebase values are meant to be public: what protects the data is firebase/database.rules.json.
export default {
  firebase: null,            // { apiKey: '…', authDomain: '…', databaseURL: '…', projectId: '…', appId: '…' }
  home: null,                // the race page's public address, for the room link; leave null and the page uses its own
  providers: ['google', 'facebook', 'apple', 'email', 'phone'],     // also: microsoft, x, github, yahoo, line
};
