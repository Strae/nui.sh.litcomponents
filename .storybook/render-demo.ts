export function renderDemo(
  markup: string,
  mount?: (section: HTMLElement) => void,
): HTMLElement {
  const section = document.createElement("section");
  section.dataset.nlcDemo = "";
  section.innerHTML = markup;
  // HTML inserted through innerHTML is inert. Activate the demo's module
  // scripts after mounting so their selectors can find the story's elements.
  queueMicrotask(() => {
    if (!section.isConnected) return;
    mount?.(section);
    for (const original of section.querySelectorAll("script")) {
      const script = document.createElement("script");
      script.type = "module";
      script.textContent = original.textContent;
      original.replaceWith(script);
    }
  });
  return section;
}
