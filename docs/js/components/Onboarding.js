import { html, useState } from "../html.js";
import Modal from "./Modal.js";

const STEPS = [
  { img: "1-team", title: "Create or join your team", text: "Get an access code, or sign in with the code a teammate shared. Save it: a lost code cannot be recovered." },
  { img: "2-session", title: "Find your event", text: "Tap “New session” and search by city, name or code. Teams and the schedule are added for you." },
  { img: "3-matches", title: "See your next match", text: "Matches shows who you play with, who wins by our estimate, and the schedule." },
  { img: "4-scout", title: "Scout one robot", text: "Tap “Scout this match”, choose a robot and count its tips. Big buttons, no typing needed." },
  { img: "5-teams", title: "Compare teams", text: "Teams sorts everyone by Power. Tap a team to see its matches, problems and notes." },
  { img: "6-alliance", title: "Plan your alliance", text: "Drag teams into order in your pick list. We suggest partners who are strong where you are weaker." },
  { img: "7-offline", title: "Works without Wi-Fi", text: "Open the site once online, then add it to your home screen. Notes are saved on the device and sent later." },
];

export default function Onboarding({ onClose }) {
  const [i, setI] = useState(0);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;
  return html`
    <${Modal} title="How Pony Scouting works" onClose=${onClose}>
      <div className="space-y-3">
        <img src=${`./img/guide/${step.img}.png`} alt=${step.title} className="mx-auto h-72 max-w-full rounded-xl object-contain" />
        <h3 className="f-title text-2xl">${i + 1}. ${step.title}</h3>
        <p>${step.text}</p>
        <div className="flex justify-center gap-1.5">
          ${STEPS.map((_, k) => html`<span key=${k} className="h-2 w-2 rounded-full" style=${{ background: k === i ? "var(--accent)" : "var(--star-off)" }}></span>`)}
        </div>
        <div className="flex items-center justify-between gap-2">
          <button onClick=${() => setI(i - 1)} disabled=${i === 0} className="btn2">Back</button>
          <button onClick=${onClose} className="ghost-btn">Skip</button>
          <button onClick=${() => (last ? onClose() : setI(i + 1))} className="btn btn-sm">${last ? "Got it" : "Next"}</button>
        </div>
      </div>
    <//>`;
}
