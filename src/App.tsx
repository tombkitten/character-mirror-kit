import { useEffect, useMemo, useState } from "react";

const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\/+/, "")}`;

type Distance = "fiction" | "spark" | "mirror" | "";
type JourneyStyle = "self" | "supported" | "";

type JourneyData = {
  distance: Distance;
  journeyStyle: JourneyStyle;
  characterName: string;
  role: string;
  spark: string;
  strength: string;
  protects: string;
  quest: string;
  scene: string;
  choice: string;
  choiceProtected: string;
  whatHappens: string;
  characterVoice: string;
  mirrorOpen: boolean | null;
  familiar: string;
  carryForward: string;
  resources: string[];
  otherResource: string;
  learned: string;
  nextChapter: string;
  outsideMove: string;
};

const STORAGE_KEY = "character-mirror-kit-v6";

const initialData: JourneyData = {
  distance: "",
  journeyStyle: "",
  characterName: "",
  role: "",
  spark: "",
  strength: "",
  protects: "",
  quest: "",
  scene: "",
  choice: "",
  choiceProtected: "",
  whatHappens: "",
  characterVoice: "",
  mirrorOpen: null,
  familiar: "",
  carryForward: "",
  resources: [],
  otherResource: "",
  learned: "",
  nextChapter: "",
  outsideMove: "",
};

const steps = [
  "Begin with choice",
  "Create a character",
  "Enter an as-if world",
  "Let the character answer",
  "The mirror moment",
  "Pack & evolution",
  "Close the journey",
];

const scenes = [
  {
    title: "The Lantern at the Crossroads",
    body: "A familiar road, an uncertain road, and a road that requires company.",
  },
  {
    title: "The Closed Gate",
    body: "A blocked route, an overgrown path, a bell, and open ground for something new.",
  },
  {
    title: "The Unexpected Ally",
    body: "Help arrives, but accepting it means naming what the character needs.",
  },
];

const roles = ["Seeker", "Guardian", "Maker", "Bridge-Builder", "Wanderer", "Other"];
const sparks = ["Courage", "Curiosity", "Care", "Freedom", "Belonging", "Honesty", "Play", "Other"];
const resourceOptions = [
  "A trusted person",
  "A welcoming place",
  "A grounding practice",
  "A meaningful object",
  "A small joy",
  "A creative tool",
  "Rest or unhurried time",
  "Knowledge or preparation",
  "Community",
];

function ChoiceCard({
  selected,
  title,
  body,
  onClick,
  tone = "teal",
}: {
  selected: boolean;
  title: string;
  body: string;
  onClick: () => void;
  tone?: "teal" | "gold" | "plum";
}) {
  return (
    <button
      type="button"
      className={`choice-card tone-${tone} ${selected ? "selected" : ""}`}
      onClick={onClick}
      aria-pressed={selected}
    >
      <span className="choice-title">{title}</span>
      <span>{body}</span>
      <span className="choice-check" aria-hidden="true">{selected ? "✓" : ""}</span>
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  multiline?: boolean;
  hint?: string;
}) {
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <label className="field" htmlFor={id}>
      <span className="field-label">{label}</span>
      {hint && <span className="field-hint">{hint}</span>}
      {multiline ? (
        <textarea id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input id={id} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

export default function Home() {
  const [step, setStep] = useState(0);
  const [data, setData] = useState<JourneyData>(initialData);
  const [hydrated, setHydrated] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<Event | null>(null);
  const [showInstallHelp, setShowInstallHelp] = useState(false);

  useEffect(() => {
    const restore = window.setTimeout(() => {
      try {
        const savedJourney = localStorage.getItem(STORAGE_KEY);
        if (savedJourney) {
          const parsed = JSON.parse(savedJourney);
          setData({ ...initialData, ...(parsed.data ?? {}) });
          setStep(Math.min(parsed.step ?? 0, steps.length - 1));
        }
      } catch {
        // A corrupt local draft should never block a new journey.
      }
      setHydrated(true);
    }, 0);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register(asset("sw.js")).catch(() => undefined);
    }

    const handleInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", handleInstall);
    return () => {
      window.clearTimeout(restore);
      window.removeEventListener("beforeinstallprompt", handleInstall);
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ data, step }));
  }, [data, step, hydrated]);

  const update = <K extends keyof JourneyData>(key: K, value: JourneyData[K]) => {
    setData((current) => ({ ...current, [key]: value }));
  };

  const progress = ((step + 1) / steps.length) * 100;
  const distanceName = useMemo(
    () => ({ fiction: "Full fiction", spark: "Borrowed spark", mirror: "Closer mirror", "": "Not chosen" })[data.distance],
    [data.distance],
  );

  const toggleResource = (resource: string) => {
    update(
      "resources",
      data.resources.includes(resource)
        ? data.resources.filter((item) => item !== resource)
        : [...data.resources, resource],
    );
  };

  const resetJourney = () => {
    if (!window.confirm("Start a new journey? This clears the responses saved on this device.")) return;
    setData(initialData);
    setStep(0);
    localStorage.removeItem(STORAGE_KEY);
  };

  const exportJourney = () => {
    const lines = [
      "THE CHARACTER MIRROR KIT — PROTOTYPE 6",
      "A private export created on this device",
      "",
      `Distance: ${distanceName}`,
      `Journey style: ${data.journeyStyle || "Not chosen"}`,
      "",
      "CHARACTER",
      `Name or title: ${data.characterName}`,
      `Role: ${data.role}`,
      `Guiding spark: ${data.spark}`,
      `Strength: ${data.strength}`,
      `Something they protect: ${data.protects}`,
      `Current quest: ${data.quest}`,
      "",
      "STORY & CHOICE",
      `Scene: ${data.scene}`,
      `Choice: ${data.choice}`,
      `What the choice protected or made possible: ${data.choiceProtected}`,
      `What happens next: ${data.whatHappens}`,
      "",
      "CHARACTER VOICE",
      data.characterVoice,
      "",
      "OPTIONAL MIRROR",
      `Mirror opened: ${data.mirrorOpen === true ? "Yes" : data.mirrorOpen === false ? "Not today" : "Not answered"}`,
      `What felt familiar: ${data.familiar}`,
      `What to carry forward: ${data.carryForward}`,
      "",
      "PACK & EVOLUTION",
      `Resources: ${[...data.resources, data.otherResource].filter(Boolean).join(", ")}`,
      `The character learned: ${data.learned}`,
      `Their next chapter: ${data.nextChapter}`,
      `Optional move outside the story: ${data.outsideMove}`,
      "",
      "Reflective and educational use; not diagnosis or treatment.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "character-mirror-journey.txt";
    link.click();
    URL.revokeObjectURL(url);
  };

  const requestInstall = async () => {
    if (!installPrompt) {
      setShowInstallHelp(true);
      return;
    }
    const prompt = installPrompt as Event & { prompt?: () => Promise<void> };
    await prompt.prompt?.();
    setInstallPrompt(null);
  };

  const next = () => setStep((current) => Math.min(current + 1, steps.length - 1));
  const back = () => setStep((current) => Math.max(current - 1, 0));

  return (
    <main>
      <header className="site-header">
        <a href="#journey" className="brand" aria-label="Character Mirror Kit home">
          <span className="brand-mark" aria-hidden="true">✦</span>
          <span><strong>The Character Mirror Kit</strong><small>Prototype 6 · The Journey Edition</small></span>
        </a>
        <nav aria-label="Utility navigation">
          <span className="privacy-pill"><span aria-hidden="true">◉</span> This device only</span>
          <button type="button" className="text-button" onClick={requestInstall}>Install offline</button>
          <a className="text-button" href={asset("character-mirror-kit-field-guide.pdf")} download>Field guide</a>
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Begin with choice</p>
          <h1>Meet yourself<br /><em>through a story.</em></h1>
          <p className="hero-lede">
            Create a character, enter one meaningful choice, and decide whether the story connects to you.
            The character may be a mirror, a contrast, an aspiration—or simply a character.
          </p>
          <div className="hero-actions">
            <a href="#journey" className="primary-button">Begin the journey <span aria-hidden="true">→</span></a>
            <button type="button" className="secondary-button" onClick={requestInstall}>Use it offline</button>
          </div>
          <p className="microcopy">No account · No score · No responses sent anywhere</p>
        </div>
        <div className="hero-art" aria-label="An open fantasy storybook with a glowing twenty-sided die">
          <div className="orbit orbit-one" aria-hidden="true" />
          <div className="orbit orbit-two" aria-hidden="true" />
          <img src={asset("storybook-d20.webp")} width={1254} height={1254} loading="eager" alt="An ornate twenty-sided die rising from an open fantasy storybook" />
        </div>
      </section>

      <section className="boundary-banner" aria-label="Participant rights">
        <strong>Your story belongs to you.</strong>
        <span>Skip, revise, pause, keep an answer private, or remain completely inside the fiction. A blank answer is a valid choice.</span>
      </section>

      <section id="journey" className="journey-shell">
        <aside className="journey-map" aria-label="Journey progress">
          <div className="map-heading">
            <span className="eyebrow">Your journey</span>
            <strong>{step + 1} of {steps.length}</strong>
          </div>
          <div className="progress-track" aria-hidden="true"><span style={{ width: `${progress}%` }} /></div>
          <ol>
            {steps.map((label, index) => (
              <li key={label} className={index === step ? "active" : index < step ? "complete" : ""}>
                <button type="button" onClick={() => setStep(index)} aria-current={index === step ? "step" : undefined}>
                  <span>{index < step ? "✓" : index + 1}</span>{label}
                </button>
              </li>
            ))}
          </ol>
          <div className="save-status" aria-live="polite">{hydrated ? "Saved on this device" : "Preparing private draft"}</div>
          <button type="button" className="reset-button" onClick={resetJourney}>Start over</button>
        </aside>

        <article className="journey-card">
          {step === 0 && (
            <section>
              <p className="eyebrow">Begin with choice</p>
              <h2>How close should the story feel?</h2>
              <p className="section-lede">Choose a starting distance. You may change it at any point.</p>
              <div className="choice-grid three">
                <ChoiceCard selected={data.distance === "fiction"} title="Full fiction" body="Invent someone unlike you. Keep every answer in their world." tone="teal" onClick={() => update("distance", "fiction")} />
                <ChoiceCard selected={data.distance === "spark"} title="Borrowed spark" body="Let the character borrow one value, hope, or question." tone="gold" onClick={() => update("distance", "spark")} />
                <ChoiceCard selected={data.distance === "mirror"} title="Closer mirror" body="Create someone more like you, only if that feels useful." tone="plum" onClick={() => update("distance", "mirror")} />
              </div>
              <h3>Journey style</h3>
              <div className="choice-grid two compact">
                <ChoiceCard selected={data.journeyStyle === "self"} title="Self-guided" body="Move through the journey privately and at your own pace." onClick={() => update("journeyStyle", "self")} />
                <ChoiceCard selected={data.journeyStyle === "supported"} title="With a guide" body="Invite someone to read only what you choose to share." tone="plum" onClick={() => update("journeyStyle", "supported")} />
              </div>
              <div className="notice"><strong>Before continuing</strong><p>This toolkit does not diagnose or interpret you. If a prompt feels uncomfortable or unhelpful, skip it or close the journey.</p></div>
            </section>
          )}

          {step === 1 && (
            <section>
              <p className="eyebrow">1 · Character</p>
              <h2>Create someone possible.</h2>
              <p className="section-lede">A person, possibility, or experiment. The character does not need to represent you.</p>
              <Field label="Character name or title" value={data.characterName} onChange={(v) => update("characterName", v)} placeholder="A name, title, or symbol" />
              <div className="option-group"><h3>Role in the story</h3><div className="chip-grid">{roles.map((role) => <button type="button" key={role} className={data.role === role ? "chip selected" : "chip"} onClick={() => update("role", role)}>{role}</button>)}</div></div>
              <div className="option-group"><h3>Guiding spark</h3><div className="chip-grid">{sparks.map((spark) => <button type="button" key={spark} className={data.spark === spark ? "chip selected" : "chip"} onClick={() => update("spark", spark)}>{spark}</button>)}</div></div>
              <div className="field-grid two"><Field label="A strength they can call on" value={data.strength} onChange={(v) => update("strength", v)} /><Field label="Something they protect" value={data.protects} onChange={(v) => update("protects", v)} /></div>
              <Field label="Their current quest" hint="Small quests count." value={data.quest} onChange={(v) => update("quest", v)} multiline />
              <p className="soft-note">Fictional distance is adjustable: the character may resemble you, differ from you, or change over time.</p>
            </section>
          )}

          {step === 2 && (
            <section>
              <p className="eyebrow">2 · Story & choice</p>
              <h2>Enter an as-if world.</h2>
              <p className="section-lede">Choose one scene. There is no best answer; the choice gives the character something to respond to.</p>
              <div className="scene-list">{scenes.map((scene) => <ChoiceCard key={scene.title} selected={data.scene === scene.title} title={scene.title} body={scene.body} tone={scene.title === scenes[1].title ? "gold" : scene.title === scenes[2].title ? "plum" : "teal"} onClick={() => update("scene", scene.title)} />)}</div>
              <Field label="The character's choice" value={data.choice} onChange={(v) => update("choice", v)} placeholder="What do they decide to do?" multiline />
              <div className="field-grid two"><Field label="What did the choice protect or make possible?" value={data.choiceProtected} onChange={(v) => update("choiceProtected", v)} multiline /><Field label="What happens next?" value={data.whatHappens} onChange={(v) => update("whatHappens", v)} multiline /></div>
            </section>
          )}

          {step === 3 && (
            <section>
              <p className="eyebrow">3 · Character voice</p>
              <h2>Let the character answer first.</h2>
              <p className="section-lede">Reflection begins inside the story. Stay entirely in fiction for as long as you want.</p>
              <blockquote>“I chose… because… What I noticed was… What surprised me was… In the next chapter, I hope…”</blockquote>
              <Field label="Write in the character's voice" value={data.characterVoice} onChange={(v) => update("characterVoice", v)} placeholder="I chose…" multiline />
              <div className="notice teal"><strong>Guide cue</strong><p>Invite the participant to read only what they want to share. Ask what they want you to notice. Do not interpret the character.</p></div>
            </section>
          )}

          {step === 4 && (
            <section>
              <p className="eyebrow">4 · Optional reflection</p>
              <h2>Keep the story, or open the mirror.</h2>
              <p className="section-lede">A fictional answer is a complete answer. You decide whether to connect the scene to yourself.</p>
              <div className="mirror-layout">
                <div className="mirror-panel story-side"><span>Stay in character</span><h3>What does the character understand now?</h3><p>{data.characterVoice || "Your character's answer can remain the whole journey."}</p></div>
                <div className="mirror-symbol" aria-hidden="true">↔</div>
                <div className={`mirror-panel self-side ${data.mirrorOpen ? "open" : ""}`}><span>Optional self-response</span><h3>Would you like to connect it?</h3><div className="mirror-actions"><button type="button" className={data.mirrorOpen === false ? "selected" : ""} onClick={() => update("mirrorOpen", false)}>Not today</button><button type="button" className={data.mirrorOpen === true ? "selected" : ""} onClick={() => update("mirrorOpen", true)}>Open the mirror</button></div></div>
              </div>
              {data.mirrorOpen && <div className="mirror-fields"><Field label="What feels familiar, if anything?" value={data.familiar} onChange={(v) => update("familiar", v)} multiline /><Field label="What, if anything, would you like to carry forward?" hint="An idea, question, permission—or nothing at all." value={data.carryForward} onChange={(v) => update("carryForward", v)} multiline /></div>}
              {data.mirrorOpen === false && <p className="closed-message">The mirror stays closed. The journey is still complete.</p>}
              <p className="soft-note plum">Reflection is invited, never extracted.</p>
            </section>
          )}

          {step === 5 && (
            <section>
              <p className="eyebrow">5 · Resources and possibility</p>
              <h2>Pack what travels with you.</h2>
              <p className="section-lede">Resources may belong to the character, the participant, or both. Select only what feels useful.</p>
              <div className="resource-grid">{resourceOptions.map((resource) => <button type="button" key={resource} className={data.resources.includes(resource) ? "resource selected" : "resource"} onClick={() => toggleResource(resource)}><span aria-hidden="true">{data.resources.includes(resource) ? "✓" : "+"}</span>{resource}</button>)}</div>
              <Field label="Add something not listed" value={data.otherResource} onChange={(v) => update("otherResource", v)} />
              <div className="field-grid two"><Field label="The character learned…" value={data.learned} onChange={(v) => update("learned", v)} multiline /><Field label="Their next chapter could begin with…" value={data.nextChapter} onChange={(v) => update("nextChapter", v)} multiline /></div>
              <Field label="Optional: one small move outside the story" hint="Leave blank to keep the journey fictional." value={data.outsideMove} onChange={(v) => update("outsideMove", v)} />
            </section>
          )}

          {step === 6 && (
            <section className="closing-section">
              <p className="eyebrow">Close the journey</p>
              <h2>Choose what remains.</h2>
              <p className="section-lede">Keep, share, revise, export—or leave the entire journey in the fiction.</p>
              <div className="summary-card">
                <div><span>Character</span><strong>{data.characterName || "Unnamed character"}</strong></div>
                <div><span>Distance</span><strong>{distanceName}</strong></div>
                <div><span>Story</span><strong>{data.scene || "Open world"}</strong></div>
                <div><span>Mirror</span><strong>{data.mirrorOpen === true ? "Opened by choice" : "Kept closed or unanswered"}</strong></div>
              </div>
              <div className="closing-quote"><span aria-hidden="true">✦</span><p>Reflection should be invited,<br /><strong>never extracted.</strong></p></div>
              <div className="export-actions"><button type="button" className="primary-button" onClick={exportJourney}>Download my journey</button><button type="button" className="secondary-button" onClick={() => window.print()}>Print or save as PDF</button><button type="button" className="secondary-button" onClick={resetJourney}>Begin again</button></div>
              <p className="microcopy centered">Your draft is stored only in this browser. Clearing site data, private browsing, or browser storage settings may remove it. Downloads are created locally on your device.</p>
            </section>
          )}

          <footer className="journey-controls">
            <button type="button" className="back-button" onClick={back} disabled={step === 0}>← Back</button>
            <span>Every field is optional.</span>
            {step < steps.length - 1 ? <button type="button" className="next-button" onClick={next}>Continue <span aria-hidden="true">→</span></button> : <a className="next-button" href="#top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}>Return to top ↑</a>}
          </footer>
        </article>
      </section>

      <section className="research-band">
        <div><p className="eyebrow">Research-informed design</p><h2>Built around distance, agency, and choice.</h2></div>
        <div className="principle-grid"><span>Player control</span><span>Consent & boundaries</span><span>Optional disclosure</span><span>Accessibility</span><span>Supportive facilitation</span><span>Clear nonclinical scope</span></div>
      </section>

      <footer className="site-footer">
        <div><strong>Rolling for Recovery</strong><p>A reflective and educational prototype by Igsia DeJesus.</p></div>
        <p>Not therapy, diagnosis, treatment, or a substitute for professional care. Prototype requires evaluation; it is not validated.</p>
      </footer>

      {showInstallHelp && (
        <div className="modal-backdrop" role="presentation" onClick={() => setShowInstallHelp(false)}>
          <section className="install-modal" role="dialog" aria-modal="true" aria-labelledby="install-title" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" aria-label="Close" onClick={() => setShowInstallHelp(false)}>×</button>
            <p className="eyebrow">Offline access</p>
            <h2 id="install-title">Add the kit to your device.</h2>
            <p><strong>iPhone or iPad:</strong> open this page in Safari, tap Share, then choose “Add to Home Screen.”</p>
            <p><strong>Android:</strong> open the browser menu and choose “Install app” or “Add to Home screen.”</p>
            <p><strong>Computer:</strong> look for the install icon in the browser address bar or use the browser menu.</p>
            <p className="soft-note">Visit once while online. The app and your local draft can then remain available offline on that device.</p>
          </section>
        </div>
      )}
    </main>
  );
}
