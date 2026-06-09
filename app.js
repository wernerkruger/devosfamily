(function () {
  "use strict";

  const { rootId, people } = FAMILY_DATA;
  const expanded = new Set([rootId]);

  function formatDate(raw) {
    if (!raw) return "";
    const parts = raw.split("-");
    if (parts.length === 3) {
      const [y, m, d] = parts;
      if (m === "00" && d === "00") return y;
      if (d === "00") return `${y}-${m}`;
    }
    return raw;
  }

  function formatLife(person) {
    const birth = formatDate(person.birthDate);
    const death = formatDate(person.deathDate);
    if (birth && death) return `${birth} – ${death}`;
    if (birth) return `b. ${birth}`;
    if (death) return `d. ${death}`;
    return "";
  }

  function genderClass(gender) {
    if (gender === "Male") return "male";
    if (gender === "Female") return "female";
    return "unknown-gender";
  }

  function hasParents(person) {
    return Boolean(person.fatherId || person.motherId);
  }

  function getPerson(id) {
    return id ? people[id] || null : null;
  }

  function renderPersonCard(person, { isRoot = false } = {}) {
    const card = document.createElement("article");
    card.className = `person-card ${genderClass(person.gender)}${isRoot ? " is-root" : ""}`;
    card.dataset.personId = person.id;

    const header = document.createElement("div");
    header.className = "card-header";

    const name = document.createElement("h2");
    name.className = "card-name";
    name.textContent = person.name;

    const expandBtn = document.createElement("button");
    expandBtn.type = "button";
    expandBtn.className = "expand-btn";
    expandBtn.title = hasParents(person) ? "Toggle parents" : "No parents recorded";
    expandBtn.setAttribute("aria-label", `Toggle parents of ${person.name}`);
    expandBtn.textContent = expanded.has(person.id) ? "−" : "+";

    if (hasParents(person)) {
      expandBtn.setAttribute("aria-expanded", String(expanded.has(person.id)));
      expandBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        togglePerson(person.id);
      });
    } else {
      expandBtn.disabled = true;
      expandBtn.setAttribute("aria-expanded", "false");
    }

    header.append(name, expandBtn);
    card.appendChild(header);

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const dates = formatLife(person);
    if (dates) {
      const datesEl = document.createElement("span");
      datesEl.className = "dates";
      datesEl.textContent = dates;
      meta.appendChild(datesEl);
    }

    const location = person.birthLocation || person.deathLocation;
    if (location) {
      const locEl = document.createElement("span");
      locEl.className = "location";
      locEl.textContent = location;
      meta.appendChild(locEl);
    }

    if (meta.childNodes.length) {
      card.appendChild(meta);
    }

    return card;
  }

  function renderMissing(label) {
    const el = document.createElement("div");
    el.className = "missing-parent";
    el.textContent = label;
    return el;
  }

  function renderParentSlot(personId, label) {
    const slot = document.createElement("div");
    slot.className = "parent-slot";

    const person = getPerson(personId);
    if (person) {
      slot.appendChild(renderBranch(person));
    } else if (personId) {
      slot.appendChild(renderMissing(`${label} (unknown)`));
    } else {
      slot.appendChild(renderMissing(`${label} unknown`));
    }

    return slot;
  }

  function renderBranch(person, { isRoot = false } = {}) {
    const branch = document.createElement("div");
    branch.className = "person-branch";
    branch.dataset.branchId = person.id;

    if (expanded.has(person.id) && hasParents(person)) {
      const parentsRow = document.createElement("div");
      parentsRow.className = "parents-row";
      parentsRow.append(
        renderParentSlot(person.fatherId, "Father"),
        renderParentSlot(person.motherId, "Mother")
      );
      branch.appendChild(parentsRow);
    }

    branch.appendChild(renderPersonCard(person, { isRoot }));
    return branch;
  }

  function renderTree() {
    const root = getPerson(rootId);
    const container = document.getElementById("tree-root");
    container.innerHTML = "";

    const tree = document.createElement("div");
    tree.className = "tree";
    tree.appendChild(renderBranch(root, { isRoot: true }));
    container.appendChild(tree);
  }

  function togglePerson(id) {
    if (expanded.has(id)) {
      expanded.delete(id);
    } else {
      expanded.add(id);
    }
    renderTree();
  }

  function expandAll() {
    Object.keys(people).forEach((id) => {
      if (hasParents(people[id])) {
        expanded.add(id);
      }
    });
    renderTree();
  }

  function collapseAll() {
    expanded.clear();
    expanded.add(rootId);
    renderTree();
  }

  document.getElementById("expand-all").addEventListener("click", expandAll);
  document.getElementById("collapse-all").addEventListener("click", collapseAll);

  renderTree();
})();
