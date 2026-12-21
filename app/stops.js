// Everything event-specific lives here: stalls, questions and map positions.
// Map positions use a 400 x 300 grid (x: left to right, y: top to bottom).

// Stalls in the order they are visited. `answer` is the index in `options`.
// `code` is the secret part of the stall's link: <site address>/s/<code>
// Never change a code after its QR has been printed.
export const STOPS = [
  {
    id: "S1",
    code: "k7m2xq",
    name: "Stall 1",
    x: 65,
    y: 225,
    question: "Which planet is known as the Red Planet?",
    options: ["Venus", "Mars", "Jupiter", "Saturn"],
    answer: 1,
  },
  {
    id: "S2",
    code: "p4w9ht",
    name: "Stall 2",
    x: 155,
    y: 75,
    question: "How many colours are in a rainbow?",
    options: ["Five", "Six", "Seven", "Eight"],
    answer: 2,
  },
  {
    id: "S3",
    code: "r8c3vn",
    name: "Stall 3",
    x: 335,
    y: 75,
    question: "Which animal is the largest on Earth?",
    options: ["Elephant", "Blue whale", "Giraffe", "Shark"],
    answer: 1,
  },
];

// Where gifts are collected.
export const GIFT_BOOTH = { id: "GIFT", name: "Main Booth", x: 245, y: 225 };

// Height of the main aisle on the map. The walking route follows it.
export const AISLE_Y = 150;

// Set to an image in /public (e.g. "/floor-plan.png") when the real plan is ready.
export const FLOOR_PLAN_IMAGE = null;
