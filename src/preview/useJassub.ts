import { useEffect, useRef } from "preact/hooks";

const DM_SANS_URL =
  "https://fonts.gstatic.com/s/dmsans/v15/rP2tp2ywxg089UriI5-g4vlH9VoD8CmcqZG40F9JadbnoEwAop1hTKE.ttf";

type JassubInstance = { destroy: () => Promise<void> };

async function loadFontBytes(): Promise<Uint8Array> {
  const res = await fetch(DM_SANS_URL);
  return new Uint8Array(await res.arrayBuffer());
}

export function useJassub(
  videoRef: HTMLVideoElement | null,
  assContent: string | null,
  enabled: boolean,
): void {
  const instanceRef = useRef<JassubInstance | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function mount() {
      if (instanceRef.current) {
        await instanceRef.current.destroy();
        instanceRef.current = null;
      }

      if (!enabled || !videoRef || !assContent?.trim()) return;

      const video = videoRef;

      await new Promise<void>((resolve) => {
        if (video.readyState >= 1) resolve();
        else video.addEventListener("loadedmetadata", () => resolve(), { once: true });
      });

      if (cancelled) return;

      const [JASSUB, fontBytes] = await Promise.all([
        import("jassub").then((m) => m.default),
        loadFontBytes(),
      ]);

      if (cancelled) return;

      const instance = new JASSUB({
        video,
        subContent: assContent,
        fonts: [fontBytes],
        defaultFont: "DM Sans",
        availableFonts: {
          "DM Sans": fontBytes,
          "dm sans": fontBytes,
        },
      });

      instanceRef.current = instance;
      await instance.ready;
      await instance.resize(true);
    }

    void mount();

    return () => {
      cancelled = true;
      void instanceRef.current?.destroy();
      instanceRef.current = null;
    };
  }, [videoRef, assContent, enabled]);
}
