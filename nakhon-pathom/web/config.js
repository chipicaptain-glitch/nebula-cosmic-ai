// Fill this in to run the game on your own website with real accounts; steps in nakhon-pathom/README.md.
// The Firebase values are meant to be public: what protects the data is firebase/database.rules.json.
export default {
  firebase: {
    apiKey: "AIzaSyB-wqjlUo8a55_-wSF9vgjkqM4r0vSyswM",
    authDomain: "nakhon-game.firebaseapp.com",
    databaseURL: "https://nakhon-game-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "nakhon-game",
    storageBucket: "nakhon-game.firebasestorage.app",
    messagingSenderId: "1014258277221",
    appId: "1:1014258277221:web:dd2a06244fe5269bec1f8c"
  },
  home: null,                // the race page's public address, for the room link; leave null and the page uses its own
  providers: ['google', 'email'],     // also: facebook, apple, microsoft, x, github, yahoo, line; phone needs the paid Blaze plan
};
