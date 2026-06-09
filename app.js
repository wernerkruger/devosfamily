(function () {
  "use strict";

  const { rootId, rootIds = [rootId], people } = FAMILY_DATA;
  const rootGeneration = rootIds.map((id) => people[id]).filter(Boolean);
  const initialRoot = rootGeneration[0];
  const expanded = new Set(
    initialRoot && hasParents(initialRoot) ? [parentKey(initialRoot)] : []
  );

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

  function hasParents(person) {
    return Boolean(person.fatherId || person.motherId);
  }

  function parentKey(person) {
    return `p:${person.fatherId || ""}:${person.motherId || ""}`;
  }

  function siblingKey(person) {
    if (!person.fatherId && !person.motherId) {
      return `solo:${person.id}`;
    }
    return `${person.fatherId || ""}|${person.motherId || ""}`;
  }

  function comparePeople(a, b) {
    const aDate = a.birthDate || "9999";
    const bDate = b.birthDate || "9999";
    if (aDate !== bDate) return aDate.localeCompare(bDate);
    return a.name.localeCompare(b.name);
  }

  function getPerson(id) {
    return id ? people[id] || null : null;
  }

  function getSiblings(person, { atRoot = false } = {}) {
    if (atRoot) {
      return [...rootGeneration].sort(comparePeople);
    }

    const key = siblingKey(person);
    if (key.startsWith("solo:")) {
      return [person];
    }

    return Object.values(people)
      .filter((candidate) => siblingKey(candidate) === key)
      .sort(comparePeople);
  }

  function isParentsExpanded(person) {
    return expanded.has(parentKey(person));
  }

  function toggleParents(person) {
    const key = parentKey(person);
    if (expanded.has(key)) {
      expanded.delete(key);
    } else {
      expanded.add(key);
    }
    renderTree();
  }

  function renderPersonCard(person, { isRoot = false, siblings = [person] } = {}) {
    const card = document.createElement("article");
    card.className = `person-card${isRoot ? " is-root" : ""}`;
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
    expandBtn.textContent = isParentsExpanded(person) ? "−" : "+";

    if (hasParents(person)) {
      expandBtn.setAttribute("aria-expanded", String(isParentsExpanded(person)));
      expandBtn.addEventListener("click", (event) => {
        event.stopPropagation();
        toggleParents(person);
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

  function renderSiblingCards(siblings, { isRoot = false } = {}) {
    if (siblings.length === 1) {
      return renderPersonCard(siblings[0], { isRoot });
    }

    const row = document.createElement("div");
    row.className = "siblings-row";
    siblings.forEach((person) => {
      row.appendChild(renderPersonCard(person, { isRoot, siblings }));
    });
    return row;
  }

  function renderBranch(person, { isRoot = false } = {}) {
    const siblings = getSiblings(person, { atRoot: isRoot });
    const branch = document.createElement("div");
    branch.className = "person-branch";
    branch.dataset.branchId = siblings.map((sibling) => sibling.id).join("-");

    if (isParentsExpanded(person) && hasParents(person)) {
      const parentsRow = document.createElement("div");
      parentsRow.className = "parents-row";
      parentsRow.append(
        renderParentSlot(person.fatherId, "Father"),
        renderParentSlot(person.motherId, "Mother")
      );
      branch.appendChild(parentsRow);
    }

    branch.appendChild(renderSiblingCards(siblings, { isRoot }));
    return branch;
  }

  function renderTree() {
    const container = document.getElementById("tree-root");
    container.innerHTML = "";

    const tree = document.createElement("div");
    tree.className = "tree";
    tree.appendChild(renderBranch(rootGeneration[0], { isRoot: true }));
    container.appendChild(tree);
  }

  function expandAll() {
    Object.values(people).forEach((person) => {
      if (hasParents(person)) {
        expanded.add(parentKey(person));
      }
    });
    renderTree();
  }

  function collapseAll() {
    expanded.clear();
    if (initialRoot && hasParents(initialRoot)) {
      expanded.add(parentKey(initialRoot));
    }
    renderTree();
  }

  document.getElementById("expand-all").addEventListener("click", expandAll);
  document.getElementById("collapse-all").addEventListener("click", collapseAll);

  renderTree();
})();
