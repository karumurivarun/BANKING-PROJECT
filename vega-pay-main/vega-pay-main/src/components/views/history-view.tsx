const HISTORYVIEW_MARKUP = "<div class=\"view\" id=\"view-history\">\n      <div class=\"view-head\"><button class=\"back-btn\" onclick=\"goHome()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 18l-6-6 6-6\"/></svg></button><h2>Transaction history</h2></div>\n      <div class=\"hist-stats\">\n        <div class=\"hist-stat\"><div class=\"lbl\">Total transactions</div><div class=\"val\" id=\"histCount\">0</div></div>\n        <div class=\"hist-stat\"><div class=\"lbl\">Total amount circulated</div><div class=\"val\" id=\"histCirculated\">₹0.00</div></div>\n        <div class=\"hist-stat\"><div class=\"lbl\">Remaining balance</div><div class=\"val\" id=\"histBalance\">₹0.00</div></div>\n      </div>\n      <div class=\"hist-filters\" id=\"histFilters\"></div>\n      <div class=\"txn-card\"><div id=\"histList\"></div></div>\n    </div>";

export function HistoryView() {
  return (
    <div
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: HISTORYVIEW_MARKUP }}
    />
  );
}
