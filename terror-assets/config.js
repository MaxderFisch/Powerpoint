// Shared settings for terror.html (the slides) and vote.html (the phones).
//
// 1) apiBase: the address of the Cloudflare Worker. After `npx wrangler deploy`
//    it prints something like https://terror-vote.<your-name>.workers.dev  → paste it here.
//    (For a local test you can open terror.html?api=http://localhost:8787 instead.)
// 2) The question texts can be changed here at any time; the worker only checks the ids.

window.TERROR_CONFIG = {
  apiBase: "https://terror-vote.jh9ysc8kmt.workers.dev",

  // where the QR code points. Empty = vote.html next to the slides.
  voteUrl: "",

  // false: a question only goes to the phones when you click "Send question to phones" (or press →) on its slide.
  // true: it goes out as soon as you arrive on the vote slide.
  autoOpenOnSlide: false,

  // true: while people vote, only the number of votes is shown; → reveals the bars.
  // false: the bars move live from the first vote on.
  hideResultsUntilReveal: true,

  polls: {
    trolley: {
      kicker: "Warm-up 1 · The trolley",
      question: "Do you pull the lever?",
      context:
        "A runaway trolley is heading for 5 people. If you pull the lever, it switches to a side track and kills 1 person instead.",
      options: [
        { id: "yes", label: "Pull the lever" },
        { id: "no", label: "Do nothing" },
      ],
    },
    arms: {
      kicker: "Warm-up 2 · The trolley, again",
      question: "Do you pull the lever?",
      context:
        "Now the trolley is heading for 100 people. Nobody will die, but every one of them loses an arm. If you pull the lever, it kills 1 person instead.",
      options: [
        { id: "yes", label: "Pull the lever" },
        { id: "no", label: "Do nothing" },
      ],
    },
    bridge: {
      kicker: "Warm-up 3 · The bridge",
      question: "Do you push him?",
      context:
        "The trolley is heading for 5 people. You stand on a bridge next to a very heavy man. If you push him down, his body stops the trolley. He dies, the 5 live.",
      options: [
        { id: "yes", label: "Push him" },
        { id: "no", label: "Don't push" },
      ],
    },
    shoot1: {
      kicker: "Jury question 1",
      question: "Would you shoot the plane down?",
      context: "164 people on the plane. 70,000 people in the stadium. You are the pilot.",
      options: [
        { id: "yes", label: "Yes, shoot" },
        { id: "no", label: "No, don't shoot" },
      ],
    },
    shoot2: {
      kicker: "Jury question 2",
      question: "Would you still shoot the plane down?",
      context:
        "The stadium was never evacuated. And maybe the passengers were breaking into the cockpit.",
      options: [
        { id: "yes", label: "Yes, shoot" },
        { id: "no", label: "No, don't shoot" },
      ],
    },
    verdict: {
      kicker: "The verdict",
      question: "Is Lars Koch guilty of murder?",
      context: "He killed 164 people. He saved 70,000. You are the court.",
      options: [
        { id: "guilty", label: "Guilty" },
        { id: "notguilty", label: "Not guilty" },
      ],
    },
  },
};
