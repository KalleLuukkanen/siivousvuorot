import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { resetDemoData } from "../api/demo";
import { reloadPage } from "../utils/reloadPage";

// "Palauta demodata" in the manager's menu: lets a reviewer start the demo over at any time
export default function DemoResetButton() {
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClick = async () => {
    // Wipes everyone's changes, so ask first
    if (!window.confirm("Palautetaanko demodata? Kaikki kohteisiin, vuoroihin ja poissaoloihin tehdyt muutokset poistuvat.")) {
      return;
    }
    setIsResetting(true);
    setError(null);
    try {
      await resetDemoData();
      reloadPage();
    } catch {
      setError("Palautus epäonnistui.");
      setIsResetting(false);
    }
  };

  return (
    <div className="border-t border-line pt-1">
      <button
        onClick={handleClick}
        disabled={isResetting}
        className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-muted hover:bg-page disabled:opacity-60"
      >
        <RotateCcw size={16} aria-hidden="true" />
        {isResetting ? "Palautetaan…" : "Palauta demodata"}
      </button>
      {error && (
        <p role="alert" className="px-4 pb-2 text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}
