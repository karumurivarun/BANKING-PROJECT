const ADMINPANEL_MARKUP = "<div class=\"view-full admin-shell\" id=\"view-admin-panel\">\n  <div class=\"admin-wrap\">\n    <div class=\"admin-top\"><h2>Admin — V Banking Services</h2><button class=\"ghost-btn\" style=\"width:auto; padding:9px 16px; margin-top:0;\" onclick=\"adminLogout()\">Log out</button></div>\n    <div class=\"admin-grid\">\n      <div class=\"admin-card\">\n        <h3>Add user</h3>\n        <form id=\"adminAddForm\" onsubmit=\"handleAdminAddUser(event)\">\n          <div class=\"field-row\"><label for=\"newUserName\">Full name</label><input id=\"newUserName\" type=\"text\" required></div>\n          <div class=\"field-row\"><label for=\"newUserUsername\">Username</label><input id=\"newUserUsername\" type=\"text\" required></div>\n          <div class=\"field-row\"><label for=\"newUserPassword\">Password</label><input id=\"newUserPassword\" type=\"text\" required></div>\n          <div class=\"field-row\"><label for=\"newUserBalance\">Starting balance (₹)</label><input id=\"newUserBalance\" type=\"number\" min=\"0\" step=\"0.01\" value=\"0\"></div>\n          <button class=\"primary-btn\" type=\"submit\" style=\"background:var(--brass-500);\">Add user</button>\n        </form>\n      </div>\n      <div class=\"admin-card\">\n        <h3>All users</h3>\n        <table class=\"admin-table\"><thead><tr><th>Name</th><th>Username</th><th>Balance</th><th></th></tr></thead><tbody id=\"adminUsersBody\"></tbody></table>\n      </div>\n    </div>\n    <div class=\"admin-card\" style=\"margin-top:20px;\"><h3>Activity log</h3><div id=\"adminLog\"></div></div>\n  </div>\n</div>";

export function AdminPanel() {
  return (
    <div
      style={{ display: "contents" }}
      dangerouslySetInnerHTML={{ __html: ADMINPANEL_MARKUP }}
    />
  );
}
