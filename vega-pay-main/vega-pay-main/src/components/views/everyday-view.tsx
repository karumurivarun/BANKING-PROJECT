const EVERYDAYVIEW_MARKUP = "<div class=\"view\" id=\"view-everyday\">\n      <div class=\"view-head\"><button class=\"back-btn\" onclick=\"everydayBack()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 18l-6-6 6-6\"/></svg></button><h2 id=\"everydayTitle\">Recharges</h2></div>\n      <p style=\"font-size:13.5px; color:var(--ink-600); margin:-10px 0 18px;\" id=\"everydayPrompt\"></p>\n      <div class=\"pick-list\" id=\"everydayList\"></div>\n      <p class=\"pick-note\">You'll be taken to the provider's official website in a new tab to complete the payment there.</p>\n    </div>";

export function EverydayView() {
  return (
    <div
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: EVERYDAYVIEW_MARKUP }}
    />
  );
}
