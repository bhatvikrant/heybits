import type { Area } from "@shared/model";

/** What a new goal for a part of life says before it is changed. */
export const STARTERS: Partial<Record<Area, { name: string; steps: string[] }>> = {
  career: { name: "Grow in my career", steps: ["Write down the role I want next", "Learn one skill it needs", "Apply or ask for it"] },
  money: { name: "Feel steady about money", steps: ["Know what comes in and goes out", "Save one month of costs", "Save three months of costs"] },
  health: { name: "Feel strong and rested", steps: ["Move three times a week for a month", "Sleep well for two weeks", "Get a check-up"] },
  relationships: { name: "Be closer to my people", steps: ["Call family every week for a month", "Plan a day with friends", "Get back in touch with someone"] },
  personal: { name: "Keep growing", steps: ["Finish one book", "Take one course", "Do something that scares me"] },
  freedom: { name: "Have more say in my days", steps: ["List what ties me down", "Let go of one of them", "Take a full week off"] },
  time: { name: "Own my time", steps: ["Note where a week goes", "Say no to one thing I don’t need", "Keep one evening a week free"] },
};
