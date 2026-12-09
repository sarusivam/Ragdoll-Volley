import { groups } from "./scenarios.js";

const gallery = document.querySelector("main");
for (const [name, entries] of groups) {
  const section = document.createElement("section");
  const heading = document.createElement("h2");
  heading.textContent = name;
  const list = document.createElement("ul");
  for (const [id, title] of entries) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "../?qa=" + id;
    link.textContent = title;
    item.append(link);
    list.append(item);
  }
  section.append(heading, list);
  gallery.append(section);
}
