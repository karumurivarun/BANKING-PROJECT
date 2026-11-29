const RECIPIENTPICKERVIEW_MARKUP = "<div class=\"view\" id=\"view-send-pick\">\n      <div class=\"view-head\"><button class=\"back-btn\" onclick=\"goHome()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M15 18l-6-6 6-6\"/></svg></button><h2>Who are you paying?</h2></div>\n      <div class=\"recipient-tabs\">\n        <button class=\"recipient-tab\" id=\"rtabUsername\" onclick=\"switchRecipientTab('username')\">By username</button>\n        <button class=\"recipient-tab\" id=\"rtabQr\" onclick=\"switchRecipientTab('qr')\">By QR</button>\n        <button class=\"recipient-tab\" id=\"rtabVegaid\" onclick=\"switchRecipientTab('vegaid')\">By Vega ID</button>\n      </div>\n      <div class=\"recipient-pane\" id=\"paneUsername\"><div id=\"userPickList\"></div></div>\n      <div class=\"recipient-pane\" id=\"paneQr\"><div class=\"qr-pick-grid\" id=\"qrPickGrid\"></div></div>\n      <div class=\"recipient-pane\" id=\"paneVegaid\">\n        <div class=\"vegaid-lookup\"><input id=\"vegaidLookupInput\" type=\"text\" placeholder=\"e.g. meena@vegapay\"><button class=\"id-mini-btn primary\" onclick=\"lookupVegaId()\">Find</button></div>\n        <div class=\"lookup-result\" id=\"vegaidLookupResult\"></div>\n      </div>\n    </div>";

export function RecipientPickerView() {
  return (
    <div
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: RECIPIENTPICKERVIEW_MARKUP }}
    />
  );
}
