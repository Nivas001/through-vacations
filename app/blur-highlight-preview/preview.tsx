"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BlurHighlightIntro } from "@/components/home/blur-highlight-intro";
import "./preview.css";

export function BlurHighlightPreview() {
  const [run, setRun] = useState(0);

  return (
    <div className="bh-page">
      <header className="bh-header">
        <Logo />
        <span>Effect preview</span>
      </header>

      <main>
        <BlurHighlightIntro key={run} preview />

        <div className="bh-review">
          <div><strong>Homepage intro</strong><p>This effect now appears on the homepage. Replay it here, or visit the live page.</p></div>
          <div className="bh-review-actions">
            <button type="button" onClick={() => setRun(value => value + 1)}><RotateCcw size={17} /> Replay effect</button>
            <Link href="/"><ArrowLeft size={17} /> Back to site</Link>
          </div>
        </div>
      </main>
    </div>
  );
}
