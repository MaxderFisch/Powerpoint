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
        "A train is going to kill 5 people. If you pull the lever, the train changes tracks and kills 1 person instead.",
      options: [
        { id: "yes", label: "Pull the lever" },
        { id: "no", label: "Do nothing" },
      ],
    },
    bridge: {
      kicker: "Warm-up 2 · The bridge",
      question: "Do you push him?",
      context:
        "The train is going to kill 5 people. You are on a bridge next to a big man. If you push him down, he stops the train. He dies. The 5 people live.",
      options: [
        { id: "yes", label: "Push him" },
        { id: "no", label: "Don't push" },
      ],
    },
    arms: {
      kicker: "Warm-up 3 · The hardest one",
      question: "Do you pull the lever?",
      context:
        "The train is going to 1,000 people. Nobody dies — but all 1,000 lose both arms. If you pull the lever, the train kills 1 person instead.",
      options: [
        { id: "yes", label: "Pull the lever" },
        { id: "no", label: "Do nothing" },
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
        "Maybe there is time to get everyone out of the stadium. Maybe the passengers are breaking into the cockpit. Nobody knows for sure.",
      options: [
        { id: "yes", label: "Yes, shoot" },
        { id: "no", label: "No, don't shoot" },
      ],
    },
    verdict: {
      kicker: "The verdict",
      question: "Is Lars Koch guilty of murder?",
      context: "He killed 164 people. He saved 70,000. You decide.",
      options: [
        { id: "guilty", label: "Guilty" },
        { id: "notguilty", label: "Not guilty" },
      ],
    },
    front: {
      kicker: "Last question",
      question: "Can the state force its citizens to risk their lives at the front to protect others?",
      context: "Soldiers must protect other people — even if they might die.",
      options: [
        { id: "yes", label: "Yes, it can" },
        { id: "no", label: "No, it can't" },
      ],
    },
  },
};
