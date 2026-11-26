// The catalog as platform-api answers GET /me/flows/catalog?apps=1 (its own test is
// test/flow-connected-apps.test.js there): IDA's groups, then QuickBooks Online, Gusto and Xero.
// Shared by test/flow-connected-apps.test.mjs (the rules) and test/flow-connected-apps-render.test.mjs
// (the screen, drawn and clicked).
const F = (v) => JSON.stringify(v);

export function serverCatalog({ qb = { state: "connected", account_name: "Smith Plumbing LLC" } } = {}) {
  return { data: [
    { connector_key: "oliver", product_key: "oliver", display_name: "OLIVER", sort: 20, steps: [
      { step_key: "oliver.start_customer_added", kind: "start", display_name: "A customer is added", description: "Starts when a customer is added.", category: "trigger", form_json: "[]",
        outputs: [{ key: "customer_name", label: "Customer name", type: "text" }, { key: "email", label: "Email", type: "text" }] },
      { step_key: "oliver.send_message", kind: "action", display_name: "Send the customer a message", description: "Sends it.", category: "message", form_json: "[]" },
    ] },
    { connector_key: "global", display_name: "Global", sort: 60, steps: [
      { step_key: "global.wait", kind: "wait", display_name: "Wait", description: "Waits.", category: "timing", form_json: "[]" },
      { step_key: "global.end", kind: "end", display_name: "End", form_json: "[]" },
    ] },
    { connector_key: "custom", display_name: "Custom", sort: 70, steps: [
      { step_key: "custom.call_webhook", kind: "action", display_name: "Call a webhook", description: "Calls an address.", category: "control", form_json: "[]" },
    ] },
    { connector_key: "quickbooks", product_key: "argus", display_name: "QuickBooks Online", sort: 110,
      app: { key: "quickbooks", short_name: "QuickBooks", status: "live", status_words: null, reason: null, connection_required: true, connection: qb },
      steps: [
        { step_key: "quickbooks.start_invoice_paid", kind: "start", display_name: "An invoice is paid in QuickBooks", description: "Starts when an invoice is paid.", category: "trigger", form_json: "[]", available: false, unavailable_reason: "Not set up yet: IDA can't hear about changes in QuickBooks yet." },
        { step_key: "quickbooks.start_customer_added", kind: "start", display_name: "A customer is added in QuickBooks", description: "Starts when a customer is added.", category: "trigger", form_json: "[]", available: false, unavailable_reason: "Not set up yet: IDA can't hear about changes in QuickBooks yet." },
        { step_key: "quickbooks.create_or_find_customer", kind: "action", display_name: "Create or find a customer in QuickBooks", description: "Looks for a customer with this name and adds one when there is none.", category: "people", available: true, unavailable_reason: null,
          form_json: F([{ key: "display_name", label: "Display name", type: "text", required: true }, { key: "email", label: "Email", type: "text" }, { key: "memo", label: "Memo", type: "text" }]),
          outputs: [{ key: "qbo_customer_id", label: "QuickBooks customer ID", type: "text" }, { key: "found_or_created", label: "Found or created", type: "choice", choices: [{ value: "found", label: "Found" }, { value: "created", label: "Created" }] }] },
        { step_key: "quickbooks.send_invoice", kind: "action", display_name: "Send an invoice to QuickBooks", description: "Sends the invoice.", category: "people", form_json: "[]", available: true, unavailable_reason: null },
        { step_key: "quickbooks.read_report", kind: "action", display_name: "Read a report from QuickBooks", description: "Reads one report.", category: "people", form_json: "[]", available: false, unavailable_reason: "Not set up yet: IDA can't read QuickBooks reports yet." },
      ] },
    { connector_key: "gusto", product_key: "argus", display_name: "Gusto", sort: 120,
      app: { key: "gusto", short_name: "Gusto", status: "not_set_up", status_words: "Not set up yet", reason: "IDA is waiting on Gusto's approval, so Gusto can't be connected yet.", connection_required: true, connection: { state: "not_set_up", account_name: null } },
      steps: [
        { step_key: "gusto.start_payroll_processed", kind: "start", display_name: "A payroll run is processed", description: "Starts when payroll is processed.", category: "trigger", form_json: "[]", available: false, unavailable_reason: "Not set up yet: IDA is waiting on Gusto's approval." },
      ] },
    { connector_key: "xero", product_key: "argus", display_name: "Xero", sort: 130,
      app: { key: "xero", short_name: "Xero", status: "coming", status_words: "Coming Q2 2027", reason: "Xero is planned for Q2 2027.", connection_required: true, connection: { state: "coming", account_name: null } },
      steps: [] },
  ] };
}
