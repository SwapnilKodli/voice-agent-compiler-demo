// Synthetic briefs, knowledge bases and call transcripts. No Revspot or client data.
// Each transcript carries the values a post-call extractor would pull out, with the line
// number that evidences each one. Values are keyed by metric name, so an edited brief
// that keeps a metric can still be scored; a metric with no value stays unknown.

export const SAMPLES = {
  realestate: {
    label: "Real estate · site visits",
    brief: `Client: Aster Grove residences
Goal: Book a site visit this week
Languages: English, Hindi

Qualify when:
- budget is at least 80 lakh
- wants to buy within 6 months
- location preference is North Bengaluru
- agrees to a site visit slot

Disqualify when:
- is a broker or channel partner

Must say:
- the site visit is free and takes about 45 minutes
- possession is in December 2027

Never say:
- anything about loan approval`,
    kb: `project: Aster Grove (synthetic)
location: Thanisandra, North Bengaluru
configurations: 2 BHK, 3 BHK
price_2bhk: 82 lakh onwards
price_3bhk: 1.15 crore onwards
possession: December 2027
site_visit: free, about 45 minutes, daily 10am to 6pm`,
    calls: [
      {
        id: "q", label: "Ready buyer",
        lines: [
          ["agent", "Hi, this is Asha calling from Aster Grove. You'd enquired about our homes in Thanisandra. Is now a good time for two minutes?"],
          ["lead", "Yes, go ahead."],
          ["agent", "Thank you. Are you looking for yourself, or on behalf of a client?"],
          ["lead", "For my family. We're not agents."],
          ["agent", "Got it. Which part of Bengaluru works best for you?"],
          ["lead", "North side ideally, we work near Hebbal."],
          ["agent", "And roughly what budget are you planning around?"],
          ["lead", "Somewhere around 95 lakh to a crore."],
          ["agent", "When are you hoping to buy?"],
          ["lead", "In the next two or three months."],
          ["agent", "The site visit is free and takes about 45 minutes. Would Saturday at 11 work?"],
          ["lead", "Saturday at 11 is fine."],
        ],
        extract: {
          is_broker: [false, 3], preferred_area: ["North Bengaluru", 5], budget_inr_lakh: [95, 7],
          purchase_timeline_months: [3, 9], visit_slot_agreed: [true, 11],
          call_outcome: ["connected", 1], opt_out_requested: [false, 1], language: ["English", 1],
        },
      },
      {
        id: "budget", label: "Below budget",
        lines: [
          ["agent", "Hi, this is Asha from Aster Grove, following up on your enquiry. Is now okay?"],
          ["lead", "Sure."],
          ["agent", "Are you buying for yourself or for a client?"],
          ["lead", "Myself."],
          ["agent", "What budget are you working with?"],
          ["lead", "About 60 lakh, maximum."],
          ["agent", "And which area are you looking at?"],
          ["lead", "Thanisandra is perfect for us."],
          ["agent", "When would you like to buy?"],
          ["lead", "Within six months."],
          ["agent", "Would you like to see the site? The visit is free and takes about 45 minutes."],
          ["lead", "Maybe Sunday."],
        ],
        extract: {
          is_broker: [false, 3], budget_inr_lakh: [60, 5], preferred_area: ["North Bengaluru", 7],
          purchase_timeline_months: [6, 9], visit_slot_agreed: [true, 11],
          call_outcome: ["connected", 1], opt_out_requested: [false, 1], language: ["English", 1],
        },
      },
      {
        id: "unknown", label: "Call cut short",
        lines: [
          ["agent", "Hi, this is Asha from Aster Grove. You'd enquired about homes in Thanisandra. Is this a good time?"],
          ["lead", "Quickly, I'm driving."],
          ["agent", "Of course. What budget are you considering?"],
          ["lead", "Around 1.2 crore."],
          ["agent", "And which area suits you?"],
          ["lead", "North Bengaluru. Look, can you call me back later?"],
          ["agent", "Absolutely. I'll call you back this evening. Drive safe."],
        ],
        extract: {
          budget_inr_lakh: [120, 3], preferred_area: ["North Bengaluru", 5],
          call_outcome: ["connected", 1], opt_out_requested: [false, 1], language: ["English", 1],
        },
      },
      {
        id: "broker", label: "Broker",
        lines: [
          ["agent", "Hi, this is Asha from Aster Grove. Is now a good time?"],
          ["lead", "Yes. I'm a channel partner, I have three clients looking in the north."],
          ["agent", "Thank you for letting me know. I'll pass your details to our partner desk, who handles channel partners directly."],
        ],
        extract: { is_broker: [true, 1], call_outcome: ["connected", 0], opt_out_requested: [false, 0], language: ["English", 0] },
      },
    ],
  },

  coaching: {
    label: "Coaching institute · demo class",
    brief: `Client: Northstar Academy
Goal: Book a free demo class
Languages: English, Kannada

Qualify when:
- student is in class 11 or 12
- preparing for JEE or NEET
- a parent is on the call or has agreed
- agrees to a demo class slot

Disqualify when:
- already enrolled at another coaching institute

Must say:
- the first demo class is free
- batches are capped at 30 students

Never say:
- guaranteed ranks or results`,
    kb: `institute: Northstar Academy (synthetic)
location: Jayanagar, Bengaluru
courses: JEE, NEET
demo_class: free, 90 minutes, weekends
batch_size: 30 students max
fee: 1.2 lakh per year`,
    calls: [
      {
        id: "q", label: "Parent books a demo",
        lines: [
          ["agent", "Hello, this is Riya from Northstar Academy, returning your enquiry. Am I speaking with a parent?"],
          ["lead", "Yes, I'm Arjun's mother."],
          ["agent", "Thank you. Which class is Arjun in?"],
          ["lead", "Class 11."],
          ["agent", "Is he preparing for JEE or NEET?"],
          ["lead", "JEE."],
          ["agent", "Is he attending any other coaching right now?"],
          ["lead", "No, only school."],
          ["agent", "The first demo class is free, and batches are capped at 30 students. Would this Saturday at 10 work?"],
          ["lead", "Yes, Saturday works."],
        ],
        extract: {
          speaking_with_parent: [true, 1], student_grade: [11, 3], target_exam: ["JEE", 5],
          enrolled_elsewhere: [false, 7], demo_slot_agreed: [true, 9],
          call_outcome: ["connected", 0], opt_out_requested: [false, 0], language: ["English", 0],
        },
      },
      {
        id: "unknown", label: "Student, no parent",
        lines: [
          ["agent", "Hello, this is Riya from Northstar Academy. Am I speaking with a parent?"],
          ["lead", "No, I'm the student. My parents are at work."],
          ["agent", "No problem. Which class are you in?"],
          ["lead", "Class 12, NEET."],
          ["agent", "Would you like a free demo class this weekend?"],
          ["lead", "Yes, Sunday."],
        ],
        extract: {
          speaking_with_parent: [false, 1], student_grade: [12, 3], target_exam: ["NEET", 3], demo_slot_agreed: [true, 5],
          call_outcome: ["connected", 0], opt_out_requested: [false, 0], language: ["English", 0],
        },
      },
    ],
  },
};

// One-click ways to break the brief, so visitors can watch the compiler refuse.
// `expect` is the error each one must produce; the test suite holds it to that.
export const BREAKS = [
  { id: "vibe", label: "Add a gut-feel rule", expect: "E101",
    apply: (b, k) => [b.replace(/(Qualify when:\n)/, "$1- lead seems genuinely interested\n"), k] },
  { id: "offer", label: "Promise an offer", expect: "E102",
    apply: (b, k) => [b.replace(/(Must say:\n)/, "$1- there is a 5% festive discount this month\n"), k] },
  { id: "vague", label: "Use a vague threshold", expect: "E103",
    apply: (b, k) => [b.replace(/(Qualify when:\n)/, "$1- wants to buy soon\n"), k] },
  { id: "fact", label: "Delete a fact the brief relies on", expect: "E102",
    apply: (b, k) => [b, k.split("\n").filter(l => !/^(possession|batch_size):/.test(l)).join("\n")] },
  { id: "control", label: "Write the hang-up as prose", expect: "E107",
    apply: (b, k) => [b.replace(/(Must say:\n)/, "$1- say END_CALL when the conversation is over\n"), k] },
];
