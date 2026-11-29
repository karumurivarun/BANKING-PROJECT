import { HomeView } from "@/components/views/home-view";
import { EverydayView } from "@/components/views/everyday-view";
import { ManualView } from "@/components/views/manual-view";
import { VegaPayView } from "@/components/views/vega-pay-view";
import { RecipientPickerView } from "@/components/views/recipient-picker-view";
import { SendView } from "@/components/views/send-view";
import { BankSendView } from "@/components/views/bank-send-view";
import { WalletLoadView } from "@/components/views/wallet-load-view";
import { HistoryView } from "@/components/views/history-view";

const SIDEBAR_MARKUP = "<aside class=\"sidebar\">\n    <div class=\"side-logo\"><svg viewBox=\"0 0 32 32\" fill=\"none\" xmlns=\"http://www.w3.org/2000/svg\"><path d=\"M5 6L16 27L27 6\" stroke=\"#CBA35C\" stroke-width=\"2\" stroke-linecap=\"square\"/></svg><span>V BANKING</span></div>\n    <nav class=\"side-nav\">\n      <button class=\"side-link active\" data-nav=\"home\" onclick=\"goHome()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 11l9-8 9 8\"/><path d=\"M5 10v10h14V10\"/></svg>Home</button>\n      <button class=\"side-link\" data-nav=\"bills\" onclick=\"openEveryday('bills')\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13 2L4 14h6l-1 8 9-12h-6l1-8z\"/></svg>Recharges &amp; Bills</button>\n      <button class=\"side-link\" data-nav=\"history\" onclick=\"goHistory()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 6h16M4 12h16M4 18h10\"/></svg>Transactions</button>\n      <button class=\"side-link\" onclick=\"toast('This section is coming soon')\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M3 10h18\"/></svg>Cards</button>\n      <button class=\"side-link\" data-nav=\"manual\" onclick=\"openManual()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.5 9.5a2.5 2.5 0 015 0c0 1.5-2.5 2-2.5 3.5M12 17h.01\"/></svg>How VegaPay works</button>\n    </nav>\n  </aside>";
const BOTTOM_TABS_MARKUP = "<nav class=\"bottom-tabs\" id=\"bottomTabsShell\">\n  <div class=\"side-nav\">\n    <button class=\"side-link active\" data-nav=\"home\" onclick=\"goHome()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 11l9-8 9 8\"/><path d=\"M5 10v10h14V10\"/></svg>Home</button>\n    <button class=\"side-link\" data-nav=\"bills\" onclick=\"openEveryday('bills')\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M13 2L4 14h6l-1 8 9-12h-6l1-8z\"/></svg>Bills</button>\n    <button class=\"side-link\" data-nav=\"history\" onclick=\"goHistory()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 6h16M4 12h16M4 18h10\"/></svg>Activity</button>\n    <button class=\"side-link\" onclick=\"toast('This section is coming soon')\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"14\" rx=\"2\"/><path d=\"M3 10h18\"/></svg>Cards</button>\n    <button class=\"side-link\" data-nav=\"manual\" onclick=\"openManual()\"><svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M9.5 9.5a2.5 2.5 0 015 0c0 1.5-2.5 2-2.5 3.5M12 17h.01\"/></svg>Help</button>\n  </div>\n</nav>";
const TOAST_MARKUP = "<div class=\"toast\" id=\"toast\"></div>";

export function DashboardShell() {
  return (
    <>
      <div className="app" id="appShell">
        <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: SIDEBAR_MARKUP }} />
        <main className="main">
          <HomeView />
          <EverydayView />
          <ManualView />
          <VegaPayView />
          <RecipientPickerView />
          <SendView />
          <BankSendView />
          <WalletLoadView />
          <HistoryView />
        </main>
      </div>
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: BOTTOM_TABS_MARKUP }} />
      <div style={{ display: "contents" }} dangerouslySetInnerHTML={{ __html: TOAST_MARKUP }} />
    </>
  );
}
