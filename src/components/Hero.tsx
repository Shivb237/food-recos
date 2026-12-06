import { useEffect } from "preact/hooks";
import { IconSearch, IconShuffle } from "./Icons";

const greeting = () => {
  const h = new Date().getHours();
  return h < 5 || h >= 22 ? "Late-night cravings?" : h < 11 ? "Good morning" : h < 16 ? "Good afternoon" : "Good evening";
};

/** The hero: drifting colour blobs, greeting, big question in Hinglish with the English underneath. */
export function Hero({ onSearch, onSpin, count }: { onSearch: () => void; onSpin?: () => void; count: number }) {
  useEffect(() => {
    document.documentElement.classList.add("intro");
    const t = setTimeout(() => document.documentElement.classList.remove("intro"), 2200);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <section class="hero">
        <div class="glow" aria-hidden="true"><i /><i /><i /></div>
        <div class="stamp" aria-hidden="true">Manikonda edition</div>
        <span class="hello" style={{ "--d": 0 } as Record<string, number>}>{greeting()}</span>
        <h1 style={{ "--d": 1 } as Record<string, number>}>Aaj kya <span>order karein?</span></h1>
        <p class="hero-sub" style={{ "--d": 2 } as Record<string, number>}>
          Trusted local picks by time of day, budget and mood. {count} places, curated by Shivang.
        </p>
      </section>
      <div class="herorow">
        <button class="searchbtn" type="button" onClick={onSearch}><IconSearch />Search restaurants</button>
        {onSpin && <button class="spinbtn" type="button" onClick={onSpin} title="Can't decide? One random pick from the list"><IconShuffle />Spin</button>}
      </div>
    </>
  );
}

export function PickCard({ onPick, hint = "One random pick from the list" }: { onPick: () => void; hint?: string }) {
  return (
    <button class="surprise" type="button" onClick={onPick}>
      <span class="die" aria-hidden="true"><IconShuffle /></span>
      <span><strong>Can't decide?</strong><small>{hint}</small></span>
    </button>
  );
}
