import { PROVIDERS, generateSPF } from "./spf.js";

const form = document.querySelector("#generator");
const providerList = document.querySelector("#providers");
const output = document.querySelector("#record");
const messages = document.querySelector("#messages");
const copy = document.querySelector("#copy");

for (const provider of PROVIDERS) {
  const label = document.createElement("label");
  label.className = "provider";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.name = "provider";
  checkbox.value = provider.id;
  const name = document.createElement("span");
  name.textContent = provider.name;
  label.append(checkbox, name);
  providerList.append(label);
}

function render() {
  const data = new FormData(form);
  const result = generateSPF({
    providers: data.getAll("provider"),
    includes: String(data.get("includes") || ""),
    ipv4: String(data.get("ipv4") || ""),
    ipv6: String(data.get("ipv6") || ""),
    policy: String(data.get("policy") || "~all"),
    domain: String(data.get("domain") || "")
  });
  output.textContent = result.record || "Correct the input above to generate a record.";
  output.classList.toggle("invalid", Boolean(result.errors.length));
  copy.disabled = Boolean(result.errors.length);
  messages.replaceChildren();
  for (const [items, type] of [[result.errors, "error"], [result.warnings, "warning"]]) {
    for (const message of items) {
      const p = document.createElement("p");
      p.className = type;
      p.textContent = message;
      messages.append(p);
    }
  }
  const host = String(data.get("domain") || "").trim();
  document.querySelector("#host").textContent = host || "@ (your chosen hostname)";
}

form.addEventListener("input", render);
form.addEventListener("change", render);
copy.addEventListener("click", async () => {
  await navigator.clipboard.writeText(output.textContent);
  copy.textContent = "Copied";
  setTimeout(() => { copy.textContent = "Copy record"; }, 1800);
});
render();
